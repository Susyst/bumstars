import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Sector 7: a city crossing with a walkway over the road. */
export function street(): MapSpec {
  const map = new MapBuilder("street", "Sector 7", 56, 23);
  map.land("concrete_warm", "rock", 0, 0, [{ x: 0, z: 0, radius: 150, blend: 5, height: 0 }]);
  map.deck(0, 0, 0.06, [22, 230], 0.6, { paint: "asphalt", side: "asphalt", trim: "asphalt_dark", tile: 6 }).deck(0, 0, 0.05, [230, 22], 0.6, { paint: "asphalt", side: "asphalt", trim: "asphalt_dark", tile: 6 });
  for (let i = 0; i < 9; i++) for (const side of [-1, 1]) {
    const far = side * (18 + i * 5);
    map.add({ type: "stripe", x: 0, y: 0.09, z: far, size: [0.35, 2.6], paint: "white" }, { type: "stripe", x: far, y: 0.09, z: 0, size: [2.6, 0.35], paint: "white" });
    map.add({ type: "stripe", x: -10 + i * 2.5, y: 0.09, z: side * 14.5, size: [1.2, 3.4], paint: "white" });
  }
  // The walkway, with stairs on all four corners of the crossing.
  const high = 5;
  map.deck(0, -20, high, [34, 5], 0.6, { paint: "concrete_warm", side: "navy", trim: "orange" }).rail([[-17, -22.4], [17, -22.4]], high).rail([[-11, -17.6], [11, -17.6]], high);
  for (const side of [-1, 1]) {
    const tower = { x: side * 20, z: -20, y: high, size: [8, 8] as [number, number] };
    map.deck(tower.x, tower.z, high, tower.size, high, { paint: "concrete_warm", side: "white", trim: "orange" }).stairsTo(tower, "south", { width: 4.4 }).stairsTo(tower, side > 0 ? "east" : "west", { width: 4.4 });
    map.crate(tower.x, tower.z - 2.5, high);
    const roof = { x: side * 24, z: 26, y: 3.2, size: [16, 14] as [number, number] };
    map.deck(roof.x, roof.z, roof.y, roof.size, 3.2, { paint: "concrete_warm", side: "sky", trim: "teal" }).stairsTo(roof, "north", { width: 5, trim: "teal" }).crate(roof.x, roof.z, 3.2);
    map.prop("planter_tree", roof.x + 4, roof.z + 3, 0, { y: 3.2 }).prop("air_unit", roof.x - 4, roof.z + 3, 0, { y: 3.2 });
  }
  map.point("spawn", 0, 26, 0).point("spawn", -5, 28, 0).point("spawn", 5, 28, 0);
  for (const [x, z] of [[0, -44], [-6, -46], [6, -46], [44, 0], [-44, 0], [42, 5], [-42, -5]]) map.point("robots", x, z, 0);
  map.prop("wrecked_car", -8, -6, 35).prop("wrecked_car", 9, 7, 110).prop("wrecked_car", 3, -33, 70).prop("hover_car_red", -34, 6, 80).prop("hover_car_yellow", 33, -7, 100);
  map.prop("container", -14, 14, 70).prop("barrier", 6, 14, -20).prop("barrier", -5, 12, 15).prop("barrier", 14, -9, 80).prop("barrier", -15, -4, 95);
  for (const [x, z] of [[-3.8, 14], [3, 16.5], [10, -14], [-14, 5]]) map.prop("cone", x, z);
  for (const [x, z] of [[13, 13], [-13, -13], [13, 38], [-13, -38], [38, 13], [-38, -13], [38, -13], [-38, 13]]) map.prop("lamp", x, z, x * z);
  for (const side of [-1, 1]) for (const far of [24, 32, 48]) map.prop("planter_tree", side * 13.6, -far, 0).prop("planter", -side * far, side * 13.4, 0).prop("planter", side * far, side * 13.4, 0);
  for (const side of [-1, 1]) map.add({ type: "stripe", x: side * 11.2, y: 0.06, z: 33, size: [0.5, 44], paint: "yellow" }, { type: "stripe", x: side * 11.2, y: 0.06, z: -33, size: [0.5, 44], paint: "yellow" }, { type: "stripe", x: 33, y: 0.06, z: side * 11.2, size: [44, 0.5], paint: "yellow" }, { type: "stripe", x: -33, y: 0.06, z: side * 11.2, size: [44, 0.5], paint: "yellow" });
  map.crate(12, 20).crate(-12, -12).crate(30, 12).crate(-30, -12).crate(-28, 12).crate(28, -12).prop("vending_machine", 12.5, 17, -90).prop("hydrant", -12.5, 18).prop("bench", 34, 13, 0).prop("food_stall", -32, 15, 0);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const paints = ["white", "sky", "concrete_warm", "light_grey"], trims = ["orange", "teal", "pink", "blue"], k = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
    map.add({ type: "building", x: x * 47, y: 0, z: z * 47, yaw: x * z > 0 ? 45 : -45, size: [30, 34 + k * 7, 16], paint: paints[k], trim: trims[k], windows: ["bands", "windows", "glass", "bands"][k], sign: ["ROBO REPAIR", "ARCADE", "BOLT BURGER", "SLAM FM"][k], signPaint: ["teal", "purple", "red", "pink"][k] });
  }
  return map.city(84, 12, 15).skyline(115, 280, 80, 30, 100).build();
}
