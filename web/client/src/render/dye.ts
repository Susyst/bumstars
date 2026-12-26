import { BufferAttribute, type BufferGeometry, Color } from "three";
import { LOOKS, type Look, PAINTS, SURFACES } from "@bumstars/shared";
import { surfaceOf } from "./materials.ts";

const BROW_SHADE = 0.72;
type Bytes = [number, number, number];

const bytesOf = (hex: string, shade = 1): Bytes => {
  const { r, g, b } = new Color().setStyle(hex, "");
  return [r, g, b].map((part) => Math.round(part * 255 * shade)) as Bytes;
};

/** Makes recoloured copies of models. Colours live in the corners of a mesh, so all copies share one material. */
export class Dye {
  /** A copy of a prop with some paints swapped for others. */
  repaint(name: string, shape: BufferGeometry, swaps: Record<string, string>): BufferGeometry {
    const key = name + JSON.stringify(swaps);
    if (!this.finished.has(key)) this.finished.set(key, this.recoloured(shape, new Map(Object.entries(swaps).map(([from, to]) => [this.numberOf(bytesOf(PAINTS[from].color), surfaceOf(from)), bytesOf(PAINTS[to].color)])), new Map()));
    return this.finished.get(key)!;
  }

  private readonly finished = new Map<string, BufferGeometry>();

  /** An outfit follows the two chosen colours; skin and hair are recognised by what they are made of. */
  apply(name: string, shape: BufferGeometry, look: Look): BufferGeometry {
    const outfit = name.startsWith("outfit_") ? look.outfit : "";
    const key = [name, look.skin, look.hairColor, outfit && look.main, outfit && look.second].join("|");
    let made = this.finished.get(key);
    if (!made) {
      made = this.recoloured(shape, this.byPaint(outfit, look), this.bySurface(look));
      this.finished.set(key, made);
    }
    return made;
  }

  private bySurface(look: Look): Map<number, Bytes> {
    return new Map([["skin", bytesOf(look.skin)], ["hair", bytesOf(look.hairColor)], ["brow", bytesOf(look.hairColor, BROW_SHADE)]].map(([name, color]) => [SURFACES.indexOf(name as string), color as Bytes]));
  }

  private byPaint(outfit: string, look: Look): Map<number, Bytes> {
    const swaps = new Map<number, Bytes>(), dyes = (LOOKS.dyes as Record<string, { main: string[]; second: string[] }>)[outfit];
    if (!dyes) return swaps;
    for (const name of dyes.main) swaps.set(this.numberOf(bytesOf(PAINTS[name].color), surfaceOf(name)), bytesOf(look.main));
    for (const name of dyes.second) swaps.set(this.numberOf(bytesOf(PAINTS[name].color), surfaceOf(name)), bytesOf(look.second));
    return swaps;
  }

  private numberOf([r, g, b]: Bytes, surface: number): number {
    return ((r << 24) | (g << 16) | (b << 8) | surface) >>> 0;
  }

  private recoloured(shape: BufferGeometry, byPaint: Map<number, Bytes>, bySurface: Map<number, Bytes>): BufferGeometry {
    const copy = shape.clone(), before = shape.getAttribute("color"), colors = new Uint8Array(before.count * 4);
    for (let i = 0; i < before.count; i++) {
      const [r, g, b, surface] = [before.getX(i), before.getY(i), before.getZ(i), before.getW(i)].map((part) => Math.round(part * 255));
      const color = byPaint.get(this.numberOf([r, g, b], surface)) ?? bySurface.get(surface) ?? [r, g, b];
      colors.set([...color, surface], i * 4);
    }
    copy.setAttribute("color", new BufferAttribute(colors, 4, true));
    return copy;
  }
}
