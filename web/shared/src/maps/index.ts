import type { MapSpec } from "../level/map_spec.ts";
import { arena } from "./arena.ts";
import { docks } from "./docks.ts";
import { frost } from "./frost.ts";
import { hub } from "./hub.ts";
import { lake } from "./lake.ts";
import { street } from "./street.ts";
import { volcano } from "./volcano.ts";

const makers: Record<string, () => MapSpec> = { hub, arena, lake, volcano, docks, street, frost };
const finished = new Map<string, MapSpec>();

/** Every map by name. Laying one out takes a moment, so each is only made once. */
export const MAPS = Object.fromEntries(Object.entries(makers).map(([id, make]) => [id, () => {
  if (!finished.has(id)) finished.set(id, make());
  return finished.get(id)!;
}])) as Record<keyof typeof makers, () => MapSpec>;
