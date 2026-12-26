import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Frost Station: a base around a frozen lake, high in the mountains. */
export function frost(): MapSpec {
  const map = new MapBuilder("frost", "Frost Station", 62, 41, { zenith: "#3f8fe8", horizon: "#e6f4ff", fog: "#e2f1ff", fogNear: 45, fogFar: 260, sun: "#fff6e6", shade: "#8fa0e8", sunAngle: [38, 20], sparks: "#ffffff" });
  map.land("snow", "rock", 0.7, 34, [
    { x: 0, z: 0, radius: 20, blend: 6, height: -0.7 },
    { x: 0, z: 40, radius: 9, blend: 6, height: 0.4 },
    { x: 38, z: -26, radius: 11, blend: 5, height: 7 }, { x: -40, z: -22, radius: 10, blend: 5, height: 6 },
    { x: 20, z: -8, radius: 2.8, blend: 2, height: 0, to: { x: 33, z: -21, height: 7 }, path: true }, { x: -20, z: -4, radius: 2.8, blend: 2, height: 0, to: { x: -35, z: -18, height: 6 }, path: true },
  ], "snow_shade");
  map.deck(0, 0, -0.5, 19, 1, { paint: "ice", side: "ice", trim: "snow", tile: 7 });
  const base = { x: 0, z: -34, y: 4, size: [30, 14] as [number, number] };
  map.deck(base.x, base.z, base.y, base.size, 6, { paint: "concrete", side: "navy", trim: "orange" }).stairsTo(base, "south", { width: 7, shift: 8 }).stairsTo(base, "south", { width: 5, shift: -9 }).stairsTo(base, "west", { width: 5 });
  map.prop("container", -8, -37, 0, { y: 4 }).prop("container", 8, -37, 0, { y: 4 }).prop("container", 8, -37, 0, { y: 6.6 }).prop("water_tank", 0, -38, 0, { y: 4 }).crate(0, -33, 4).crate(-12, -31, 4);
  map.rail([[-14.8, -27.2], [-12, -27.2]], 4).rail([[-6, -27.2], [4, -27.2]], 4).rail([[12, -27.2], [15, -27.2]], 4);
  for (const side of [-1, 1]) {
    const post = { x: side * 34, z: 16, y: map.height(side * 34, 16) + 3.6, size: [9, 9] as [number, number] }, from = map.height(side * 34, 23);
    map.deck(post.x, post.z, post.y, post.size, 5, { paint: "concrete", side: "white", trim: "teal" }).stairsTo(post, "south", { width: 4, from, trim: "teal" }).crate(post.x, post.z, post.y).prop("floodlight", post.x + side * 3, post.z - 3, side * -120, { y: post.y, scenery: true, size: 0.6 });
  }
  map.point("spawn", 0, 41).point("spawn", -4, 43).point("spawn", 4, 43);
  for (const [x, z] of [[-46, 2], [46, 2], [-24, -44], [24, -44], [38, -26], [-40, -22]]) map.point("robots", x, z);
  map.ring(7, 23, 10, (x, z, yaw, i) => i % 2 ? map.prop("crystals", x, z, yaw, { size: 1.2 }) : map.crate(x, z)).ring(5, 9, 0, (x, z, yaw, i) => i % 2 ? map.prop("barrier", x, z, yaw, { y: -0.5 }) : map.prop("crystals", x, z, yaw, { y: -0.6, size: 0.8 }));
  map.crate(38, -30).crate(-42, -24).prop("container", 20, 30, 40).prop("container", -22, 32, 110);
  map.scatter(["snow_pine"], 70, 25, 60, 5, [0.9, 1.5]).scatter(["snow_rocks"], 18, 24, 60, 6, [0.8, 1.5]).scatter(["crystals"], 8, 26, 58, 7, [0.9, 1.6]);
  return map.scatter(["snow_pine", "snow_pine", "snow_rocks"], 120, 64, 108, 5, [1.4, 2.4], true).build();
}
