import type { MapSpec } from "../level/map_spec.ts";
import { MapBuilder } from "./map_builder.ts";

/** Nexus City: a plaza with stairs up to three terraces, and a training yard behind you. */
export function hub(): MapSpec {
  const map = new MapBuilder("hub", "Nexus City", 66, 4);
  map.land("green", "rock", 0, 5, [{ x: 0, z: 0, radius: 66, blend: 20, height: 0 }, { x: 0, z: 26, radius: 4, blend: 2, height: 0, to: { x: 0, z: 34 }, path: true }], "sand");
  map.deck(0, 0, 0.3, 23, 1, { paint: "concrete", trim: "orange", tile: 2.5 });
  map.add({ type: "stripe", x: 0, y: 0.32, z: 0, radius: 10, width: 0.5, paint: "teal" }, { type: "stripe", x: 0, y: 0.32, z: 0, radius: 9, width: 0.25, paint: "white" });

  // North: up to the PvP gates.
  const north = { x: 0, z: -40, y: 5, size: [54, 20] as [number, number] };
  map.deck(north.x, north.z, north.y, north.size, 6, { paint: "concrete_warm", side: "white", trim: "blue" }).stairsTo(north, "south", { width: 16, trim: "blue" });
  const pvp: [string, string, string][] = [["arena", "SKYLINE ARENA", "blue"], ["lake", "MIRROR LAKE", "green"], ["volcano", "MAGMA CROWN", "red"], ["docks", "CARGO DOCKS", "orange"]];
  pvp.forEach(([to, title, paint], i) => map.add({ type: "gate", to, title, paint, x: -19.5 + i * 13, y: 5, z: -44 }));
  map.rail([[-27, -30], [-8.4, -30]], 5, "blue").rail([[8.4, -30], [27, -30]], 5, "blue").rail([[-27, -30], [-27, -50]], 5, "blue").rail([[27, -30], [27, -50]], 5, "blue");
  map.add({ type: "sign", text: "PVP ARENAS", x: 0, y: 17.6, z: -49, size: [22, 4], paint: "blue" });

  // East: up to the raids.
  const east = { x: 43, z: 0, y: 4, size: [18, 34] as [number, number] };
  map.deck(east.x, east.z, east.y, east.size, 5, { paint: "concrete_warm", side: "white", trim: "red" }).stairsTo(east, "west", { width: 12, trim: "red" });
  map.add({ type: "gate", to: "street", title: "SECTOR 7", paint: "red", x: 47, y: 4, z: -7, yaw: -90 }, { type: "gate", to: "frost", title: "FROST STATION", paint: "sky", x: 47, y: 4, z: 7, yaw: -90 });
  map.rail([[34, -17], [34, -6.4]], 4, "red").rail([[34, 6.4], [34, 17]], 4, "red").rail([[34, -17], [52, -17]], 4, "red").rail([[34, 17], [52, 17]], 4, "red");
  map.add({ type: "sign", text: "BOSS RAIDS", x: 51.6, y: 16, z: 0, yaw: -90, size: [16, 3], paint: "red" });

  // West: up to the workshop.
  const west = { x: -43, z: 0, y: 3.4, size: [18, 34] as [number, number] };
  map.deck(west.x, west.z, west.y, west.size, 5, { paint: "concrete_warm", side: "white", trim: "purple" }).stairsTo(west, "east", { width: 12, trim: "purple" });
  map.add(
    { type: "station", tab: "gear", model: "workbench", prompt: "Gear and upgrades", x: -47, y: 3.4, z: -10, yaw: 90 },
    { type: "station", tab: "skills", model: "skill_console", prompt: "Skill tree", x: -47, y: 3.4, z: 0, yaw: 90 },
    { type: "station", tab: "look", model: "hero_pad", prompt: "Change your look", x: -47, y: 3.4, z: 10, yaw: 90 },
    { type: "sign", text: "WORKSHOP", x: -51.8, y: 9, z: 0, yaw: 90, size: [16, 3], paint: "purple" },
  );
  map.rail([[-34, -17], [-34, -6.4]], 3.4, "purple").rail([[-34, 6.4], [-34, 17]], 3.4, "purple").rail([[-34, -17], [-52, -17]], 3.4, "purple").rail([[-34, 17], [-52, 17]], 3.4, "purple");

  // South: the training yard.
  map.deck(0, 45, 0.12, 17.4, 1, { paint: "sand", trim: "yellow", tile: 4 });
  map.ring(26, 17.2, 0, (x, z, _yaw, i) => {
    const next = (((i + 1) * 360) / 26) * (Math.PI / 180);
    if (i !== 19 && i !== 18 && i !== 20) map.rail([[x, z + 45], [Math.cos(next) * 17.2, Math.sin(next) * 17.2 + 45]], 0.1, "yellow", 1.5);
  });
  map.add({ type: "sign", text: "TRAINING YARD", x: 0, y: 5.6, z: 27.4, yaw: 180, size: [9, 1.8], paint: "yellow" });
  map.prop("lamp", -5.2, 27.4, 90).prop("lamp", 5.2, 27.4, -90);
  map.point("yard", 0, 45, 0.1).ring(6, 10, 0, (x, z) => map.point("robots", x, z + 45, 0.1));
  map.prop("barrier", -5, 41, 30, { y: 0.12 }).prop("barrier", 6, 49, -20, { y: 0.12 }).prop("container", 7, 37, 60, { y: 0.12 }).prop("container", -8, 52, 20, { y: 0.12 });

  for (const [x, z] of [[0, 12], [3, 13], [-3, 13]]) map.point("spawn", x, z, 0.3);
  map.ring(8, 19.5, 22.5, (x, z, yaw, i) => i % 2 ? map.prop("planter_tree", x, z, yaw, { y: 0.3 }) : map.prop("lamp", x, z, yaw, { y: 0.3 }));
  map.prop("food_stall", 15, -14, -45, { y: 0.3 }).prop("vending_machine", -16, -13, 45, { y: 0.3 }).prop("bench", -13.5, 9, 125, { y: 0.3 }).prop("bench", 13.5, 9, -125, { y: 0.3 });
  map.prop("hover_car_yellow", -27, 24, 35).prop("hover_car_blue", 27, 25, -30).prop("hover_car_red", 30, -24, 60);
  map.prop("drone", -6, 4, 0, { y: 7, scenery: true }).prop("drone", 8, -6, 40, { y: 8, scenery: true });
  map.scatter(["blossom_tree", "oak", "oak"], 34, 24, 64, 5.5).scatter(["bush"], 26, 24, 64, 3);
  return map.city(92, 14, 6).skyline(125, 300, 90, 30, 110).build();
}
