import { join } from "node:path";
import { PORT } from "@bumstars/shared";
import { startServer } from "./game_server.ts";

const port = Number(process.env.PORT ?? PORT);
const { stop } = await startServer({ port, databaseUrl: process.env.DATABASE_URL, dataFolder: join(import.meta.dirname, "../.data") });
console.log(`Bumstars server on http://localhost:${port}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => void stop().then(() => process.exit(0)));
