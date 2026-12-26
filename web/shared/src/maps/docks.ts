import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Cargo Docks: five piers over open water, joined by narrow bridges, with containers to climb. Don't fall in. */
export function docks(): MapSpec {
  const map = new MapBuilder("docks", "Cargo Docks", 80, 17, { zenith: "#1f8be0", horizon: "#d8f4ff", fog: "#c6ecff", sun: "#fff4d6" }, -2.6);
  map.pool("water", 0, 0, 400, -2.6);
  const piers: [number, number, number, number, string][] = [[0, 0, 44, 44, "orange"], [51, 0, 34, 56, "teal"], [-51, 0, 34, 56, "blue"], [0, -52, 56, 34, "red"], [0, 52, 56, 34, "yellow"]];
  for (const [x, z, width, deep, trim] of piers) map.deck(x, z, 0, [width, deep], 5, { paint: "concrete", side: "concrete_dark", trim, tile: 3 });
  for (const side of [-1, 1]) for (const shift of [-14, 14]) {
    map.deck(side * 28, shift, 0.1, [13, 4.2], 0.5, { paint: "plank", side: "bark", trim: "white" }).deck(shift, side * 28.5, 0.1, [4.2, 14], 0.5, { paint: "plank", side: "bark", trim: "white" });
  }
  // Container stacks with walkways on top.
  const middle = { x: 0, z: 0, y: 5.2, size: [16, 10] as [number, number] };
  map.deck(0, 0, 5.2, middle.size, 0.6, { paint: "concrete_warm", side: "navy", trim: "orange" });
  for (const x of [-5.2, 0, 5.2]) for (const z of [-3.4, 3.4]) map.prop("container", x, z, 0).prop("container", x, z, 0, { y: 2.6 });
  map.stairsTo(middle, "east", { width: 4, trim: "orange" }).stairsTo(middle, "west", { width: 4, trim: "orange" }).crate(0, 0, 5.2).crate(5, 2.6, 5.2).crate(-5, -2.6, 5.2);
  for (const side of [-1, 1]) {
    const high = { x: side * 56, z: 0, y: 5.2, size: [9, 26] as [number, number] };
    for (const z of [-9, 0, 9]) map.prop("container", side * 56, z, 90).prop("container", side * 56, z, 90, { y: 2.6 });
    map.deck(high.x, high.z, 5.2, high.size, 0.6, { paint: "concrete_warm", side: "navy", trim: "teal" }).stairsTo(high, "north", { width: 4 }).stairsTo(high, "south", { width: 4 });
    map.crate(high.x, 9, 5.2).crate(high.x, -9, 5.2);
    const low = { x: 0, z: side * 57, y: 2.6, size: [26, 8] as [number, number] };
    map.deck(low.x, low.z, 2.6, low.size, 2.6, { paint: "concrete_warm", side: "navy", trim: "red" }).stairsTo(low, "east", { width: 4 }).stairsTo(low, "west", { width: 4 });
    map.crate(6, low.z, 2.6).crate(-6, low.z, 2.6).prop("barrier", 0, low.z - side * 2.4, 0, { y: 2.6 });
    map.add({ type: "prop", model: "dock_crane", x: side * 20, y: 0, z: side * 62, yaw: side > 0 ? 180 : 0, box: [5.2, 10, 5.2] });
    map.prop("boat", side * 27, -24, side * 20, { y: -2.9, scenery: true, size: 1.3 }).prop("boat", side * 29, 25, side * 200, { y: -2.9, scenery: true, size: 1.2 });
  }
  map.ring(4, 23.5, 45, (x, z, yaw) => map.prop("container", x * 0.93, z * 0.93, yaw)).ring(4, 12.5, 45, (x, z) => map.crate(x, z + Math.sign(z) * 3));
  for (const [x, z] of [[42, 18], [42, -18], [-42, 18], [-42, -18], [18, 44], [-18, 44], [18, -44], [-18, -44]]) map.prop("container", x, z, x * 3).crate(x * 1.06 + 2, z * 1.06 + 3);
  for (const [x, z] of [[58, 24], [58, -24], [-58, 24], [-58, -24], [64, 6], [-64, -6], [24, 64], [-24, -64], [24, 40], [-24, -40], [-20, 48], [20, -48]]) map.point("spawn", x, z, 0);
  map.ring(8, 34, 22, (x, z) => map.prop("lamp", x > 0 ? 36 : -36, z, x > 0 ? 90 : -90, { scenery: true }));
  map.prop("palm", 66, 20, 0).prop("palm", 66, -20, 90).prop("palm", -66, 20, 180).prop("palm", -66, -20, 30).prop("water_tank", 24, 46, 0).prop("water_tank", -24, -46, 0);
  return map.skyline(150, 330, 80, 40, 130, -8).build();
}
