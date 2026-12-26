import { CUBES, type FighterCard, type Level, type WorldState } from "@bumstars/shared";
import { el } from "./dom.ts";

const SIZE = 180;
const REACH = 42;

/** A round map of what is close by. Up is where you look. */
export class Radar {
  readonly root = el("canvas.radar", { width: SIZE * 2, height: SIZE * 2 });
  private readonly land: HTMLCanvasElement;

  constructor(private readonly level: Level) {
    this.land = this.drawLand();
  }

  /** The whole map from above, drawn once. One pixel is half a metre. */
  private drawLand(): HTMLCanvasElement {
    const { radius, pools, fallHeight } = this.level.spec, wide = radius * 4, canvas = el("canvas", { width: wide, height: wide }), pen = canvas.getContext("2d")!, image = pen.createImageData(wide, wide);
    for (let row = 0; row < wide; row++) for (let column = 0; column < wide; column++) {
      const x = column / 2 - radius, z = row / 2 - radius, top = this.level.surfaceAt(x, z), at = (row * wide + column) * 4;
      if (Math.hypot(x, z) > radius) continue;
      const pool = pools.find((one) => top < one.level && this.level.poolAt({ x, y: top, z }) === one);
      const light = Math.min(Math.max(0.5 + top * 0.07, 0.35), 1.15);
      const color = pool || top <= fallHeight ? (pool?.kind === "lava" ? [255, 110, 40] : [64, 150, 235]) : this.level.terrain ? [90 * light + 40, 190 * light + 30, 110 * light + 50] : [170 * light + 40, 160 * light + 40, 190 * light + 40];
      image.data.set([...color, 255], at);
    }
    pen.putImageData(image, 0, 0);
    return canvas;
  }

  update(state: WorldState, cards: Map<number, FighterCard>, yaw: number): void {
    const me = state.fighters.find((fighter) => fighter.id === state.me.fighterId), pen = this.root.getContext("2d")!, scale = SIZE / REACH;
    if (!me) return;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, SIZE * 2, SIZE * 2);
    pen.save();
    pen.beginPath();
    pen.arc(SIZE, SIZE, SIZE, 0, Math.PI * 2);
    pen.clip();
    pen.fillStyle = "rgba(24, 30, 66, 0.85)";
    pen.fillRect(0, 0, SIZE * 2, SIZE * 2);
    pen.translate(SIZE, SIZE);
    pen.rotate(yaw);
    pen.scale(scale, scale);
    pen.translate(-me.place.x, -me.place.z);
    pen.globalAlpha = 0.85;
    const { radius } = this.level.spec;
    pen.drawImage(this.land, -radius, -radius, radius * 2, radius * 2);
    pen.globalAlpha = 1;
    if (state.stormRadius !== undefined) {
      pen.lineWidth = 1;
      pen.strokeStyle = "#ff4fb0";
      pen.beginPath();
      pen.arc(0, 0, Math.max(state.stormRadius, 0), 0, Math.PI * 2);
      pen.stroke();
    }
    const dot = (x: number, z: number, size: number, color: string) => {
      pen.beginPath();
      pen.arc(x, z, size, 0, Math.PI * 2);
      pen.fillStyle = color;
      pen.fill();
      pen.lineWidth = 0.35;
      pen.strokeStyle = "#171a2e";
      pen.stroke();
    };
    for (const { place } of state.crates) dot(place.x, place.z, 0.75, "#d6a56a");
    for (const { place, kind } of state.cubes) dot(place.x, place.z, 1, CUBES[kind].color);
    for (const { place } of state.loot) dot(place.x, place.z, 1.3, "#ffffff");
    const mine = cards.get(me.id)?.team;
    for (const { id, place, health } of state.fighters) if (health > 0 && id !== me.id && Math.hypot(place.x - me.place.x, place.z - me.place.z) < REACH) dot(place.x, place.z, 1.25, cards.get(id)?.team === mine ? "#45d98a" : "#ff4d55");
    pen.restore();
    pen.beginPath();
    pen.moveTo(SIZE, SIZE - 13);
    pen.lineTo(SIZE + 10, SIZE + 11);
    pen.lineTo(SIZE, SIZE + 5);
    pen.lineTo(SIZE - 10, SIZE + 11);
    pen.fillStyle = "#ffffff";
    pen.fill();
  }
}
