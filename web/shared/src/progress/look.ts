import type { Random } from "../math.ts";
import { LOOKS } from "../tables.ts";

/** What a character looks like. shared/data/looks.json lists the choices. */
export interface Look { outfit: string; body: string; face: string; hair: string; skin: string; hairColor: string; main: string; second: string }

export const LOOK_CHOICES: Record<keyof Look, string[]> = {
  outfit: LOOKS.outfits, body: Object.keys(LOOKS.bodies), face: LOOKS.faces, hair: LOOKS.hair,
  skin: LOOKS.skins, hairColor: LOOKS.hair_colors, main: LOOKS.colors, second: LOOKS.colors,
};

export const LOOK_PARTS = Object.keys(LOOK_CHOICES) as (keyof Look)[];

export function randomLook(random: Random): Look {
  return Object.fromEntries(LOOK_PARTS.map((part) => [part, random.pick(LOOK_CHOICES[part])])) as unknown as Look;
}

/** Anything unknown in a save becomes the first choice. */
export function cleanLook(saved: Partial<Look> | undefined): Look {
  return Object.fromEntries(LOOK_PARTS.map((part) => {
    const value = saved?.[part];
    return [part, value && LOOK_CHOICES[part].includes(value) ? value : LOOK_CHOICES[part][0]];
  })) as unknown as Look;
}

/** How much wider and taller than normal a body is. */
export function proportions(look: Look): { width: number; height: number } {
  const [width, height] = (LOOKS.bodies as unknown as Record<string, number[]>)[look.body];
  return { width, height };
}
