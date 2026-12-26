import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Mirror Lake: an island shrine in a lake you can wade through, with forest, hills and ruins around it. */
export function lake(): MapSpec {
  const map = new MapBuilder("lake", "Mirror Lake", 90, 21, { zenith: "#2a86e0", horizon: "#d6f3ff", sun: "#fff0c8", fog: "#cdeefc", shade: "#7f8fd0" });
  const hills: [number, number, number, number][] = [[56, -34, 13, 8], [-52, -46, 12, 10], [-60, 28, 15, 6], [44, 52, 13, 9], [2, -68, 11, 5]];
  map.land("green", "rock", 0.9, 22, [
    { x: 0, z: 0, radius: 32, blend: 11, height: -1.7 },
    { x: 0, z: 0, radius: 41, blend: 3, height: 0.25, path: true },
    { x: 0, z: 0, radius: 32, blend: 8, height: -1.7 },
    { x: 0, z: 0, radius: 10, blend: 6, height: 1.6 },
    ...hills.map(([x, z, radius, height]) => ({ x, z, radius, blend: 7, height })),
    // Paths up to the hills.
    { x: 34, z: -20, radius: 2.6, blend: 2.5, height: 0.3, to: { x: 52, z: -31, height: 8 }, path: true },
    { x: -30, z: -27, radius: 2.6, blend: 2.5, height: 0.3, to: { x: -48, z: -42, height: 10 }, path: true },
    { x: -36, z: 17, radius: 2.8, blend: 2.5, height: 0.3, to: { x: -54, z: 25, height: 6 }, path: true },
    { x: 26, z: 31, radius: 2.6, blend: 2.5, height: 0.3, to: { x: 41, z: 48, height: 9 }, path: true },
    { x: 0, z: -40, radius: 3, blend: 2.5, height: 0.3, to: { x: 2, z: -62, height: 5 }, path: true },
  ], "sand");
  map.pool("water", 0, 0, 41, -0.35);

  // The island and its two bridges.
  map.prop("shrine_roof", 0, 0, 0, { y: 1.55 }).crate(0, 0);
  for (const x of [-3, 3]) for (const z of [-3, 3]) map.add({ type: "prop", model: "stone_lantern", x: x * 2.2, y: map.height(x * 2.2, z * 2.2), z: z * 2.2, round: [0.42, 2.3] });
  for (const side of [-1, 1]) {
    map.deck(0, side * 24.5, 1.7, [4.4, 27], 0.5, { paint: "plank", side: "bark", trim: "red" });
    map.rail([[-2.2, side * 13], [-2.2, side * 37]], 1.7, "red").rail([[2.2, side * 13], [2.2, side * 37]], 1.7, "red");
    map.add({ type: "stairs", x: 0, y: 0, z: side * 41, yaw: side > 0 ? 0 : 180, width: 4.4, height: 1.7, length: 3.1, paint: "plank", trim: "red" });
  }
  // Ruins on the hills, and a lookout joining two of them.
  hills.forEach(([x, z, radius], i) => {
    if (i === 0 || i === 3) map.prop("ruin_arch", x, z, i * 40, {}).add({ type: "deck", x, y: map.height(x, z) + 0.1, z, radius: 5.4, height: 1, paint: "rock_light", side: "rock", trim: "rock_light" });
    else map.ring(5, radius * 0.6, i * 30, (px, pz, yaw, k) => map.prop(k % 2 ? "broken_pillar" : "ruin_pillar", x + px, z + pz, yaw));
    map.crate(x + 3, z - 4).crate(x - 4, z + 3);
  });
  for (const [x, z, y] of [[-20, 60, 4.2], [66, 12, 4.6], [-62, -8, 4.6]] as const) {
    const base = map.height(x, z), deck = { x, z, y: base + y, size: [9, 9] as [number, number] };
    map.deck(x, z, deck.y, deck.size, y + 1, { paint: "plank", side: "bark", trim: "teal" }).stairsTo(deck, "south", { from: base, width: 4, paint: "plank", trim: "teal" }).stairsTo(deck, "north", { from: base, width: 4, paint: "plank", trim: "teal" });
    map.crate(x, z, deck.y).prop("barrier", x + 3.6, z, 90, { y: deck.y }).prop("barrier", x - 3.6, z, 90, { y: deck.y });
  }
  map.ring(14, 78, 8, (x, z) => map.point("spawn", x, z)).ring(10, 45, 18, (x, z) => map.crate(x, z)).ring(8, 66, 10, (x, z) => map.crate(x, z));
  map.scatter(["oak", "oak", "blossom_tree", "pine", "autumn_tree"], 120, 44, 88, 5.2, [0.9, 1.5]).scatter(["rocks"], 24, 42, 86, 6, [0.8, 1.5]).scatter(["bush"], 50, 42, 86, 3);
  return map.scatter(["pine", "oak"], 150, 92, 135, 5, [1.3, 2.1], true).build();
}
