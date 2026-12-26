import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { loadNavigation, ROOM } from "@bumstars/shared";
import express from "express";
import { Accounts } from "./accounts.ts";
import { api } from "./api.ts";
import { AreaRoom } from "./area_room.ts";
import { openDatabase } from "./database.ts";
import { Heroes } from "./heroes.ts";

const PAGE = join(import.meta.dirname, "../../client/dist");

export interface ServerSettings { port: number; databaseUrl?: string; dataFolder?: string }

/** The API, the rooms and the built game, all on one port. Returns a way to stop it. */
export async function startServer({ port, databaseUrl, dataFolder }: ServerSettings): Promise<{ stop: () => Promise<void> }> {
  await loadNavigation();
  const database = await openDatabase({ url: databaseUrl, folder: dataFolder });
  const accounts = new Accounts(database), heroes = new Heroes(database), app = express();
  AreaRoom.services = { accounts, heroes };
  app.disable("x-powered-by");
  app.use("/api", api(accounts, heroes));
  if (existsSync(PAGE)) app.use(express.static(PAGE));
  const server = new Server({ transport: new WebSocketTransport({ server: createServer(app) }), greet: false, gracefullyShutdown: false });
  server.define(ROOM, AreaRoom).filterBy(["place"]);
  await server.listen(port);
  return {
    async stop() {
      await server.gracefullyShutdown(false);
      await heroes.saveAll();
      await database.close();
    },
  };
}
