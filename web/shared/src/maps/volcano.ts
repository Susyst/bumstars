import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Magma Crown: a rock in a lake of lava, with three rivers running out between black cliffs. */
export function volcano(): MapSpec {
  const map = new MapBuilder("volcano", "Magma Crown", 80, 33, { zenith: "#5b3fb0", horizon: "#ffb36b", fog: "#ff9e6e", fogNear: 60, fogFar: 330, sun: "#ffd9a0", shade: "#c08ae8", sunAngle: [34, -40], sparks: "#ffb13d" });
  const way = (degrees: number, far: number) => ({ x: Math.cos((degrees * Math.PI) / 180) * far, z: Math.sin((degrees * Math.PI) / 180) * far });
  const rivers = [30, 150, 270], cliffs = [90, 210, 330];
  map.land("basalt_light", "basalt", 0.8, 30, [
    { x: 0, z: 0, radius: 46, blend: 8, height: 0.6 },
    { x: 0, z: 0, radius: 26, blend: 5, height: -2.2 },
    ...rivers.map((a) => ({ ...way(a, 28), radius: 4.5, blend: 3.5, height: -2.2, to: way(a, 92) })),
    { x: 0, z: 0, radius: 10.5, blend: 4, height: 4.2 },
    ...cliffs.map((a) => ({ ...way(a, 57), radius: 11, blend: 5, height: 8.5 })),
    ...cliffs.map((a) => ({ ...way(a, 34), radius: 3, blend: 2.5, height: 0.6, to: { ...way(a, 50), height: 8.5 }, path: true })),
    ...cliffs.flatMap((a) => [-34, 34].map((d) => ({ ...way(a + d, 55), radius: 7, blend: 4, height: 3.2 }))),
  ], "rock");
  map.pool("lava", 0, 0, 31, -0.7);
  for (const a of rivers) map.pool("lava", way(a, 28).x, way(a, 28).z, 8, -0.7, way(a, 100));

  // Three bridges to the crown.
  cliffs.forEach((a, i) => {
    const middle = way(a, 17.7), yaw = 90 - a;
    map.add({ type: "stairs", ...way(a, 31.2), y: 0.6, yaw, width: 4.4, height: 3.6, length: 6, paint: "basalt_light", trim: "gold" });
    map.deck(middle.x, middle.z, 4.2, [4.4, 15], 0.7, { yaw, paint: "rock", side: "basalt", trim: "gold", tile: 2 });
    const top = way(a, 57), height = map.height(top.x, top.z);
    map.ring(6, 7.5, i * 20, (x, z) => map.prop("basalt_columns", top.x + x, top.z + z, x * 9)).crate(top.x, top.z, height).crate(top.x + 3, top.z + 2, height);
  });
  // Bridges over the rivers.
  for (const a of rivers) for (const far of [44, 66]) {
    const at = way(a, far);
    map.deck(at.x, at.z, 1.1, [4.6, 23], 0.6, { yaw: -a, paint: "rock", side: "basalt", trim: "orange", tile: 2 });
  }
  map.deck(0, 0, 4.7, 5, 1.2, { paint: "rock_light", side: "basalt_light", trim: "gold" }).crate(0, 0, 4.7).ring(6, 8, 0, (x, z) => map.prop("broken_pillar", x, z));
  map.ring(12, 70, 15, (x, z) => map.point("spawn", x, z)).ring(9, 42, 10, (x, z) => map.crate(x, z)).ring(9, 62, 6, (x, z) => map.crate(x, z));
  map.scatter(["charred_tree"], 46, 36, 78, 5, [0.9, 1.4]).scatter(["lava_rocks"], 30, 36, 78, 5.5, [0.8, 1.6]).scatter(["basalt_columns"], 16, 38, 78, 7, [0.8, 1.2]);
  return map.scatter(["basalt_columns", "charred_tree", "lava_rocks"], 90, 82, 125, 6, [1.6, 3.4], true).build();
}
