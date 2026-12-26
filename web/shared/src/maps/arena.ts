import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Skyline Arena: a rooftop stadium. A two-storey tower in the middle, joined by bridges to four towers around it. */
export function arena(): MapSpec {
  const map = new MapBuilder("arena", "Skyline Arena", 64, 11);
  map.deck(0, 0, 0, 65.5, 2, { paint: "concrete", trim: "orange", tile: 3 }).add({ type: "stadium", radius: 64 });
  for (const [radius, paint] of [[62, "orange"], [44, "teal"], [24, "blue"]] as const) map.add({ type: "stripe", x: 0, y: 0.02, z: 0, radius, width: 0.5, paint });

  const middle = { x: 0, z: 0, y: 3.4, size: [22, 22] as [number, number] }, top = { x: 0, z: 0, y: 6.6, size: [9, 9] as [number, number] };
  map.deck(0, 0, middle.y, middle.size, 3.4, { side: "white", trim: "blue", paint: "concrete_warm" }).deck(0, 0, top.y, top.size, 3.2, { side: "sky", trim: "yellow" });
  map.stairsTo(top, "north", { from: 3.4, width: 4, trim: "yellow" }).stairsTo(top, "south", { from: 3.4, width: 4, trim: "yellow" }).crate(0, 0, 6.6);
  for (const side of ["north", "south", "east", "west"] as const) map.stairsTo(middle, side, { width: 5, shift: side === "north" || side === "east" ? 7.5 : -7.5, trim: "blue" });

  const paints = ["red", "teal", "purple", "orange"];
  ([["east", 1, 0], ["south", 0, 1], ["west", -1, 0], ["north", 0, -1]] as const).forEach(([side, x, z], i) => {
    const tower = { x: x * 40, z: z * 40, y: 3.4, size: [14, 14] as [number, number] };
    map.deck(tower.x, tower.z, 3.4, tower.size, 3.4, { side: "white", trim: paints[i], paint: "concrete_warm" });
    map.deck(x * 22, z * 22, 3.4, x ? [22, 4] : [4, 22], 0.5, { trim: paints[i], paint: "plank", side: "navy" });
    map.stairsTo(tower, side, { width: 6, trim: paints[i] });
    map.stairsTo(tower, x ? "south" : "east", { width: 5, trim: paints[i] });
    map.crate(tower.x + z * 4.5, tower.z + x * 4.5, 3.4).prop("barrier", tower.x - z * 3.5, tower.z - x * 3.5, x ? 90 : 0, { y: 3.4 });
  });
  map.ring(12, 56, 15, (x, z) => map.point("spawn", x, z, 0));
  map.ring(4, 34, 45, (x, z, yaw, i) => map.prop("container", x, z, yaw).prop("container", x * 1.02, z * 1.02, yaw + 8, { y: i % 2 ? 2.6 : 0 }).crate(x * 0.88, z * 0.88));
  map.ring(8, 24, 22.5, (x, z, yaw) => map.prop("planter", x, z, yaw)).ring(8, 47, 0, (x, z, yaw, i) => i % 2 ? map.prop("planter_tree", x, z, yaw) : map.crate(x * 1.18, z * 1.18));
  map.ring(12, 51, 0, (x, z, yaw, i) => i % 3 ? map.prop("barrier", x, z, yaw + 20) : undefined).ring(4, 17.5, 45, (x, z) => map.crate(x, z)).ring(8, 40, 22.5, (x, z) => map.crate(x, z));
  map.prop("drone", -14, 9, 0, { y: 13, scenery: true }).prop("drone", 18, -11, 40, { y: 14, scenery: true });
  return map.skyline(120, 330, 100, 60, 150, -70).build();
}
