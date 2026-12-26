import { MAPS } from "../maps/index.ts";
import { PLACES } from "../tables.ts";
import { FreeForAll } from "./free_for_all.ts";
import { Hub } from "./hub.ts";
import type { Mode } from "./mode.ts";
import { Raid } from "./raid.ts";

const MODES = { pvp: FreeForAll, raid: Raid };

/** Turns the name of a place from shared/data/places.json into its rules, ready to play. "hub" is the city. */
export function openPlace(id: string): Mode {
  if (id === "hub") return new Hub(MAPS.hub());
  const place = PLACES[id];
  if (!place) throw new Error(`No such place: ${id}`);
  return new MODES[place.mode](MAPS[place.map](), place);
}
