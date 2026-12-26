import { Client, type Room } from "@colyseus/sdk";
import { decodeMotion, encodeCommand, type FromServer, idle, randomLook, Random, ROOM, type SavedHero, type WorldUpdate } from "@bumstars/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AreaRoom } from "../src/area_room.ts";
import { startServer } from "../src/game_server.ts";

const PORT = 25670, URL = `http://localhost:${PORT}`;
let stop: () => Promise<void>;

beforeAll(async () => {
  AreaRoom.waitSeconds = 2;
  ({ stop } = await startServer({ port: PORT }));
});
afterAll(() => stop());

const wait = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

/** A player without a screen. */
class Player {
  updates: WorldUpdate[] = [];
  hero!: SavedHero;
  room!: Room;
  private sequence = 0;
  private constructor(readonly token: string) {}

  static async make(name: string, weapon = "energy_sword"): Promise<Player> {
    const { token } = await (await fetch(`${URL}/api/accounts`, { method: "POST" })).json() as { token: string }, player = new Player(token);
    player.hero = await (await player.ask("POST", "/heroes", { name, weapon, look: randomLook(new Random(3)) })).json() as SavedHero;
    return player;
  }

  ask(method: string, path: string, body?: unknown): Promise<Response> {
    return fetch(`${URL}/api${path}`, { method, headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  }

  async join(place: string): Promise<this> {
    const client = new Client(URL);
    client.auth.token = this.token;
    this.updates = [];
    this.sequence = 0;
    this.room = await client.joinOrCreate(ROOM, { place, hero: this.hero.id });
    this.room.reconnection.enabled = false;
    this.room.onMessage("waiting", () => {});
    this.room.onMessage("hero", (hero: SavedHero) => { this.hero = hero; });
    this.room.onMessage("world", (update: FromServer["world"]) => { this.updates.push(update); });
    return this;
  }

  async until(ready: () => boolean): Promise<void> {
    for (let i = 0; i < 100 && !ready(); i++) await wait(0.05);
    expect(ready()).toBe(true);
  }

  get last(): WorldUpdate { return this.updates.at(-1)!; }
  get cards() { return this.updates.flatMap((update) => update.cards ?? []); }
  get me() { return decodeMotion(this.last.motion).fighters.find(({ id }) => id === this.last.rest.me.fighterId)!; }

  walk(steps: number, moveX: number, moveZ: number): void {
    this.room.send("commands", Array.from({ length: steps }, () => encodeCommand(++this.sequence, { ...idle(), moveX, moveZ })));
  }
}

describe("the API", () => {
  it("keeps strangers out and characters apart", async () => {
    const [ann, bob] = [await Player.make("Ann"), await Player.make("Bob")];
    expect((await fetch(`${URL}/api/heroes`)).status).toBe(401);
    expect(((await (await ann.ask("GET", "/heroes")).json()) as SavedHero[]).map(({ name }) => name)).toEqual(["Ann"]);
    expect((await bob.ask("DELETE", `/heroes/${ann.hero.id}`)).status).toBe(404);
    expect((await ann.ask("POST", "/heroes", { name: "X", weapon: "robot_bow" })).status).toBe(400);
    for (let i = 0; i < 3; i++) expect((await ann.ask("POST", "/heroes", { name: `A${i}`, weapon: "long_bow" })).status).toBe(201);
    expect((await ann.ask("POST", "/heroes", { name: "One too many", weapon: "long_bow" })).status).toBe(409);
    expect((await ann.ask("DELETE", `/heroes/${ann.hero.id}`)).status).toBe(204);
  });
});

describe("rooms", () => {
  it("shows two players to each other in the city and moves them", async () => {
    const [ann, bob] = [await Player.make("Ann"), await Player.make("Bob")];
    await ann.join("hub");
    await bob.join("hub");
    await ann.until(() => ann.cards.some(({ name }) => name === "Bob"));
    await bob.until(() => bob.cards.some(({ name }) => name === "Ann"));
    const before = ann.me.place, { time } = ann.last.rest;
    await wait(1);
    expect(ann.last.rest.time - time).toBeGreaterThan(0.8);
    for (let i = 0; i < 10; i++) { ann.walk(6, 1, 0); await wait(0.1); }
    await ann.until(() => ann.last.sequence === 60);
    expect(ann.me.place.x - before.x).toBeGreaterThan(3);
    // Sending far too many commands at once is no faster.
    const start = ann.me.place;
    for (let i = 0; i < 40; i++) ann.walk(12, -1, 0);
    await wait(0.5);
    expect(start.x - ann.me.place.x).toBeLessThan(6);
    await bob.room.leave();
    await ann.until(() => decodeMotion(ann.last.motion).fighters.every(({ id }) => id !== bob.last.rest.me.fighterId));
    await ann.room.leave();
  });

  it("ignores nonsense and saves true changes", async () => {
    const ann = await (await Player.make("Ann")).join("hub");
    await ann.until(() => ann.updates.length > 0);
    for (const bad of [null, 5, { type: "learn", skill: "constructor" }, { type: "learn", skill: "sharp" }, { type: "wear", index: "length" }, { type: "upgradeWorn", slot: "__proto__" }]) ann.room.send("act", bad);
    for (const bad of [null, [[1, 2]], [[1, NaN, 0, 0, 0, 0, 0]], "x"]) ann.room.send("commands", bad);
    ann.room.send("act", { type: "look", look: { ...ann.hero.look, hair: "spiky" } });
    await ann.until(() => ann.hero.look.hair === "spiky");
    expect(ann.hero.skills).toEqual({});
    await ann.room.leave();
    await wait(0.3);
    expect((await (await ann.ask("GET", "/heroes")).json() as SavedHero[])[0].look.hair).toBe("spiky");
  });

  it("puts two players in the same fight and keeps latecomers out of it", async () => {
    const [ann, bob, cem] = [await Player.make("Ann"), await Player.make("Bob"), await Player.make("Cem")];
    await ann.join("arena");
    await bob.join("arena");
    expect(bob.room.roomId).toBe(ann.room.roomId);
    await ann.until(() => ann.updates.length > 0);
    await bob.until(() => bob.updates.length > 0);
    expect(ann.cards.length).toBe(12);
    expect(ann.cards.filter(({ owner }) => owner).map(({ name }) => name).sort()).toEqual(["Ann", "Bob"]);
    await cem.join("arena");
    expect(cem.room.roomId).not.toBe(ann.room.roomId);
    await Promise.all([ann, bob, cem].map((player) => player.room.leave()));
  });

  it("refuses somebody else's character", async () => {
    const [ann, bob] = [await Player.make("Ann"), await Player.make("Bob")];
    bob.hero = ann.hero;
    await expect(bob.join("hub")).rejects.toThrow();
  });
});
