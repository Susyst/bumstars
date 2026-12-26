import type { Command } from "../fight/command.ts";
import { clamp, vec } from "../math.ts";

const FAR = 500;
const FINE = 100;

/** A command as plain whole numbers: its number, two for moving, three for aiming, and one for the buttons. */
export type CommandCode = [number, number, number, number, number, number, number];

export function encodeCommand(sequence: number, { moveX, moveZ, aim, attack, super: useSuper, dodge, jump }: Command): CommandCode {
  const whole = (value: number, most: number) => Math.round(clamp(Number.isFinite(value) ? value : 0, -most, most) * FINE);
  return [sequence, whole(moveX, 1), whole(moveZ, 1), whole(aim.x, FAR), whole(aim.y, FAR), whole(aim.z, FAR), (attack ? 1 : 0) + (useSuper ? 2 : 0) + (dodge ? 4 : 0) + (jump ? 8 : 0)];
}

/** Checks everything, because it may come from someone who cheats. */
export function decodeCommand(code: unknown): { sequence: number; command: Command } | undefined {
  if (!Array.isArray(code) || code.length !== 7 || !code.every(Number.isSafeInteger)) return undefined;
  const [sequence, moveX, moveZ, aimX, aimY, aimZ, buttons] = code as CommandCode;
  const part = (value: number, most: number) => clamp(value / FINE, -most, most);
  return { sequence, command: { moveX: part(moveX, 1), moveZ: part(moveZ, 1), aim: vec(part(aimX, FAR), part(aimY, FAR), part(aimZ, FAR)), attack: (buttons & 1) > 0, super: (buttons & 2) > 0, dodge: (buttons & 4) > 0, jump: (buttons & 8) > 0 } };
}
