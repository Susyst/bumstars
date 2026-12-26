import { Group } from "three";
import { CUBES, type Level, type MatchEvent, vec, type Vec3 } from "@bumstars/shared";
import type { FollowCamera } from "../play/follow_camera.ts";
import type { GameAudio } from "./audio.ts";
import { Flashes } from "./flashes.ts";
import { Particles } from "./particles.ts";
import { Shards } from "./shards.ts";

const DUST = "#e9e2d6";
const HIT = "#ffd98a";

/** Turns what happens in a match into light, dust, chips and sound. Only for show. */
export class Effects extends Group {
  private readonly particles = new Particles();
  private readonly flashes = new Flashes();
  private readonly shards: Shards;

  constructor(level: Level, private readonly audio: GameAudio, private readonly camera: FollowCamera) {
    super();
    this.shards = new Shards(level);
    this.add(this.particles, this.flashes, this.shards);
  }

  update(seconds: number): void {
    this.particles.update(seconds);
    this.flashes.update(seconds);
    this.shards.update(seconds);
  }

  /** mine is the id of the fighter that this player controls. */
  handle(event: MatchEvent, mine: number): void {
    switch (event.type) {
      case "hurt": return this.hurt(event, mine);
      case "strike": return this.strike(event);
      case "explosion": return this.explosion(event);
      case "arrowHit":
        this.particles.burst(event.at, { count: event.soft ? 7 : 5, speed: 4, size: 0.12, seconds: 0.3, color: event.soft ? HIT : DUST, glow: event.soft ? 1.5 : 1 });
        return this.audio.play("dig", event.at, 0.5);
      case "warning": return this.flashes.show("warning", vec(event.at.x, event.at.y + 0.14, event.at.z), { color: event.color, seconds: event.seconds, from: event.radius });
      case "cube": return this.cube(event.at, event.kind);
      case "crate": return this.crate(event.at, event.broken);
      case "dust": return this.dust(event.at, event.size);
      case "sound": return this.audio.play(event.name, event.at, event.name === "swing" ? 0.7 : 1);
      case "levelUp": return this.audio.play("win");
      case "found": return this.audio.play("pickup");
      case "finished": return this.audio.play(event.won ? "win" : "lose");
    }
  }

  /** Silently shows one of each kind. */
  rehearse(at: Vec3): void {
    for (const kind of ["slash", "ring", "warning", "ball", "column"] as const) this.flashes.show(kind, at, { color: "#ffffff", seconds: 1, from: 1 });
    this.particles.burst(at, { count: 3, speed: 1, size: 0.2, seconds: 1, color: DUST });
    this.shards.burst(at, ["#ffffff"], 2, 1);
  }

  dispose(): void {
    this.shards.dispose();
    this.shards.geometry.dispose();
    this.particles.geometry.dispose();
  }

  dust(at: Vec3, size: number): void {
    this.particles.burst(vec(at.x, at.y + 0.1, at.z), { count: Math.round(6 + size * 6), speed: 2.6 * size + 0.8, size: 0.34 * size + 0.12, seconds: 0.55, color: "#ffffff", to: DUST, up: 0.6, spread: 0.35 * size });
  }

  /** A trail of light at a level-up. */
  celebrate(at: Vec3): void {
    this.flashes.show("column", at, { color: "#ffd23f", seconds: 1.1, from: 1.3, to: 1.7, tall: 9 });
    this.flashes.show("ring", vec(at.x, at.y + 0.1, at.z), { color: "#ffd23f", seconds: 0.8, from: 0.5, to: 5 });
    this.particles.burst(vec(at.x, at.y + 1, at.z), { count: 40, speed: 7, size: 0.16, seconds: 1.1, color: "#ffe27a", to: "#ff8a2b", up: 4, gravity: 7, glow: 1.6 });
  }

  private hurt({ at, id, by, crit, amount }: Extract<MatchEvent, { type: "hurt" }>, mine: number): void {
    this.particles.burst(at, { count: crit ? 14 : 8, speed: crit ? 8 : 5.5, size: 0.14, seconds: 0.32, color: "#ffffff", to: "#ff8a2b", glow: 1.6 });
    this.flashes.show("ball", at, { color: "#ffb13d", seconds: 0.14, from: 0.15, to: crit ? 0.95 : 0.6 });
    this.audio.play("hit", at);
    if (id === mine) this.camera.shake(Math.min(0.2 + amount / 90, 0.5));
    else if (by === mine) this.camera.shake(crit ? 0.3 : 0.16);
  }

  private strike({ at, yaw, reach, landed, color }: Extract<MatchEvent, { type: "strike" }>): void {
    this.flashes.show("slash", at, { color, seconds: 0.24, from: reach * 0.92, to: reach, yaw, tilt: (Math.random() - 0.5) * 0.7 });
    this.audio.play("swing", at, landed ? 0.5 : 0.8);
  }

  private explosion({ at, radius, kind }: Extract<MatchEvent, { type: "explosion" }>): void {
    const color = kind === "beam" ? "#59d4ff" : kind === "slam" ? "#ffd95a" : "#ff8a2b", ground = vec(at.x, at.y + 0.12, at.z);
    this.flashes.show("ring", ground, { color, seconds: 0.45, from: radius * 0.3, to: radius * 1.12 });
    if (kind !== "slam") this.flashes.show("ball", at, { color, seconds: 0.32, from: radius * 0.25, to: radius * 0.85 });
    if (kind === "beam") this.flashes.show("column", at, { color, seconds: 0.7, from: radius * 0.42, to: radius * 0.6, tall: 46 });
    this.particles.burst(at, { count: Math.round(12 + radius * 4), speed: radius * 3.2, size: 0.2 + radius * 0.05, seconds: 0.5, color: "#fff2c4", to: color, up: 2, glow: 1.5 });
    this.particles.burst(ground, { count: Math.round(8 + radius * 3), speed: radius * 2.4, size: 0.35 + radius * 0.09, seconds: 0.8, color: DUST, up: 1.2, spread: radius * 0.4 });
    if (kind !== "blast") this.shards.burst(at, ["#d8cbb4", "#b8aab8"], 10, 6);
    this.audio.play("boom", at, kind === "blast" ? 0.55 : 1);
    this.camera.shakeFrom(at, 0.3 + radius * 0.05);
  }

  private cube(at: Vec3, kind: string): void {
    const { color } = CUBES[kind];
    this.particles.burst(vec(at.x, at.y + 1, at.z), { count: 18, speed: 5, size: 0.16, seconds: 0.5, color: "#ffffff", to: color, up: 2, glow: 1.6 });
    this.flashes.show("ring", vec(at.x, at.y + 0.15, at.z), { color, seconds: 0.4, from: 0.4, to: 2.6 });
    this.audio.play("cube", at);
  }

  private crate(at: Vec3, broken: boolean): void {
    this.shards.burst(at, ["#ff8a2b", "#f1f4f8", "#2c3a66"], broken ? 16 : 4, broken ? 6 : 3.5);
    this.dust(at, broken ? 1.3 : 0.3);
    this.audio.play(broken ? "chop" : "dig", at);
  }
}
