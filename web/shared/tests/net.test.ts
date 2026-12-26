import { expect, it } from "vitest";
import { decodeCommand, decodeMotion, describeWorld, encodeCommand, encodeMotion, idle } from "../src/index.ts";
import { open, run } from "./helpers.ts";

it("sends a world as whole numbers and gets the same world back", async () => {
  const match = await open("lake"), seat = match.seats.get("me")!;
  run(match, 12);
  const world = describeWorld(match, seat, "lake"), code = encodeMotion(world), back = decodeMotion(code);
  expect(code.fighters.every(Number.isInteger)).toBe(true);
  world.fighters.forEach((fighter, i) => {
    expect(back.fighters[i].place.x).toBeCloseTo(fighter.place.x, 1);
    expect(back.fighters[i]).toMatchObject({ id: fighter.id, onFloor: fighter.onFloor, dodging: fighter.dodging, cubes: fighter.cubes });
    expect(back.fighters[i].health > 0).toBe(fighter.health > 0);
  });
});

it("refuses broken commands and limits big ones", () => {
  expect(decodeCommand([1, 2, 3])).toBeUndefined();
  expect(decodeCommand([1, 0, 0, 0, 0, Infinity, 0])).toBeUndefined();
  expect(decodeCommand([1, 9999, 0, 0, 0, 0, 5])?.command).toMatchObject({ moveX: 1, attack: true, dodge: true, jump: false });
  expect(decodeCommand(encodeCommand(7, { ...idle(), moveX: NaN, super: true }))).toMatchObject({ sequence: 7, command: { moveX: 0, super: true } });
});
