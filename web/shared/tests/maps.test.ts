import { describe, expect, it } from "vitest";
import { distance, type Fighter, flatDistance, Hub, IdleController, idle, MAPS, vec, type Vec3, Walker } from "../src/index.ts";
import { open, run } from "./helpers.ts";

/** Really walks there, on the route that bots would take. */
function walk(fighter: Fighter, goal: Vec3, seconds: number): number {
  const walker = new Walker(fighter.match.navigation);
  fighter.controller = { think: (_f, command, step) => {
    const way = walker.directionTo(goal, fighter.place, step);
    Object.assign(command, idle(), flatDistance(fighter.place, goal) > 0.7 ? { moveX: way.x, moveZ: way.z, jump: walker.isStuck } : {});
  } };
  run(fighter.match, seconds, () => distance(fighter.place, goal) < 0.8);
  return distance(fighter.place, goal);
}

describe.each(Object.keys(MAPS))("map %s", (id) => {
  it("has a safe way from every start to the middle", async () => {
    const match = await open(id);
    const player = [...match.seats.values()][0].fighter!;
    for (const other of match.fighters.values()) if (other !== player) match.remove(other);
    match.storm = undefined;
    match.mode.fighterDied = () => {};
    for (const start of [...match.mode.map.points.spawn, ...(match.mode.map.points.robots ?? [])]) {
      const path = match.navigation.path(start, vec(3, match.level.surfaceAt(3, 2), 2));
      expect(flatDistance(path[path.length - 1], vec(3, 0, 2)), `path from ${start.x.toFixed()},${start.z.toFixed()}`).toBeLessThan(2.5);
    }
  });
});

describe("hub", () => {
  it("lets you walk up to every gate and station", async () => {
    const match = await open("hub");
    const seat = match.seats.get("me")!, mode = match.mode as Hub;
    for (const robot of match.living(100)) robot.controller = new IdleController();
    for (const piece of mode.map.pieces) {
      if (piece.type !== "gate" && piece.type !== "station") continue;
      seat.fighter!.body.place = { ...mode.map.points.spawn[0] };
      const yaw = ((piece.yaw ?? 0) * Math.PI) / 180, front = piece.type === "gate" ? 0 : 2;
      const left = walk(seat.fighter!, vec(piece.x + Math.sin(yaw) * front, piece.y, piece.z + Math.cos(yaw) * front), 25);
      expect(left, piece.type === "gate" ? piece.to : piece.tab).toBeLessThan(2);
      if (piece.type === "gate") expect(mode.gateAt(seat.fighter!.place)).toBe(piece.to);
      else expect(mode.stationAt(seat.fighter!.place)?.tab).toBe(piece.tab);
    }
  });
});
