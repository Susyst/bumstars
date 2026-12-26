import { type AnimationAction, AnimationClip, AnimationMixer, LoopOnce, type Object3D, VectorKeyframeTrack } from "three";

const UPPER_BODY = /^(spine|neck|head|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|grip)/;
/** Speeds at which each way of walking looks right. */
const GAITS: [string, number][] = [["walk", 1.6], ["jog", 3.8], ["sprint", 6.8]];
const LIBRARY_PELVIS_HEIGHT = 0.9167;
const FADE_IN = 0.06;
const FADE_OUT = 0.16;

interface Halves { lower: AnimationClip; upper: AnimationClip }

/** All moves that fighters share, cut in two at the waist, so that arms can fight while legs run. */
export class MoveLibrary {
  private readonly fitted = new Map<string, Halves>();

  constructor(private readonly clips: AnimationClip[]) {}

  /** The library was made for one body height. This fits hip movement to longer or shorter legs. */
  halves(name: string, pelvisHeight: number): Halves {
    const ratio = Math.round((pelvisHeight / LIBRARY_PELVIS_HEIGHT) * 100) / 100, key = `${name}@${ratio}`;
    let made = this.fitted.get(key);
    if (!made) {
      const clip = this.clips.find((one) => one.name === name);
      if (!clip) throw new Error(`No such animation: ${name}`);
      const tracks = clip.tracks.filter((track) => !track.name.endsWith(".scale")).map((track) => (track.name === "pelvis.position" ? new VectorKeyframeTrack(track.name, track.times, track.values.map((value) => value * ratio)) : track));
      const isUpper = (track: { name: string }) => UPPER_BODY.test(track.name);
      made = { upper: new AnimationClip(`${key}^`, clip.duration, tracks.filter(isUpper)), lower: new AnimationClip(`${key}_`, clip.duration, tracks.filter((track) => !isUpper(track))) };
      this.fitted.set(key, made);
    }
    return made;
  }
}

/** One move being played on both halves of the body. */
class Move {
  readonly upper: AnimationAction;
  readonly lower: AnimationAction;
  constructor(mixer: AnimationMixer, readonly halves: Halves) {
    this.upper = mixer.clipAction(halves.upper);
    this.lower = mixer.clipAction(halves.lower);
  }
  get duration(): number { return this.halves.upper.duration; }
  play(): this { this.upper.play(); this.lower.play(); return this; }
  stop(): void { this.upper.stop(); this.lower.stop(); }
  weigh(upper: number, lower: number): void { this.upper.setEffectiveWeight(upper); this.lower.setEffectiveWeight(lower); }
  set time(time: number) { this.upper.time = this.lower.time = time; }
}

/** A move that plays once over the others, such as a sword swing. */
interface Shot { move: Move; age: number; seconds: number }

/** Blends standing, running, falling and fighting into one motion. */
export class Animator {
  private readonly mixer: AnimationMixer;
  private readonly standing: Move;
  private readonly gaits: { move: Move; speed: number }[];
  private readonly falling: Move;
  private attack?: Shot;
  private action?: Shot;
  private stride = 0;
  private air = 0;
  private dead = false;

  constructor(body: Object3D, private readonly library: MoveLibrary, private readonly pelvisHeight: number, stance: string, run?: string) {
    this.mixer = new AnimationMixer(body);
    this.standing = this.move(stance).play();
    // Two-handed weapons have their own run, so that both hands stay on them.
    this.gaits = run ? [{ move: this.move(run).play(), speed: 3.8 }] : GAITS.map(([name, speed]) => ({ move: this.move(name).play(), speed }));
    this.falling = this.move("jump_air").play();
  }

  private move(name: string): Move {
    return new Move(this.mixer, this.library.halves(name, this.pelvisHeight));
  }

  playAttack(name: string, seconds: number): void { this.attack = this.shot(name, seconds, this.attack); }
  /** Takes over the whole body. */
  playAction(name: string, seconds: number): void { this.action = this.shot(name, seconds, this.action); }

  private shot(name: string, seconds: number, before?: Shot): Shot | undefined {
    if (this.dead) return undefined;
    before?.move.stop();
    const move = this.move(name).play();
    move.weigh(0, 0);
    return { move, age: 0, seconds };
  }

  playDeath(): void {
    this.dead = true;
    this.mixer.stopAllAction();
    const move = this.move(Math.random() < 0.5 ? "death_b" : "death_c");
    for (const half of [move.upper, move.lower]) {
      half.setLoop(LoopOnce, 1);
      half.clampWhenFinished = true;
      half.setEffectiveWeight(1).setEffectiveTimeScale(1.4).play();
    }
  }

  update(seconds: number, speed: number, onFloor: boolean): void {
    if (this.dead) {
      this.mixer.update(seconds);
      return;
    }
    const attack = this.advance(this.attack, seconds), action = this.advance(this.action, seconds);
    if (attack === 0 && this.attack && this.attack.age >= this.attack.seconds) this.attack = this.finish(this.attack);
    if (action === 0 && this.action && this.action.age >= this.action.seconds) this.action = this.finish(this.action);
    this.attack?.move.weigh(attack * (1 - action), 0);
    this.action?.move.weigh(action, action);
    this.locomotion(seconds, speed, onFloor, (1 - attack) * (1 - action), 1 - action);
    this.mixer.update(seconds);
  }

  private advance(shot: Shot | undefined, seconds: number): number {
    if (!shot) return 0;
    shot.age += seconds;
    shot.move.time = Math.min(shot.age / shot.seconds, 0.999) * shot.move.duration;
    return Math.max(0, Math.min(1, shot.age / FADE_IN, (shot.seconds - shot.age) / FADE_OUT));
  }

  private finish(shot: Shot): undefined {
    shot.move.stop();
    return undefined;
  }

  private locomotion(seconds: number, speed: number, onFloor: boolean, upper: number, lower: number): void {
    this.air = Math.min(Math.max(this.air + seconds * (onFloor ? -7 : 7), 0), 1);
    const ground = 1 - this.air, shares = this.gaitShares(speed);
    this.falling.weigh(this.air * upper, this.air * lower);
    this.standing.weigh(shares[0] * ground * upper, shares[0] * ground * lower);
    // All gaits keep the same foot in front, and feet move as fast as the ground.
    let pace = 0;
    this.gaits.forEach(({ move, speed: natural }, i) => { pace += (shares[i + 1] * Math.max(speed / natural, 0.6)) / move.duration; });
    this.stride = (this.stride + (pace / Math.max(1 - shares[0], 0.001)) * seconds) % 1;
    this.gaits.forEach(({ move }, i) => {
      move.weigh(shares[i + 1] * ground * upper, shares[i + 1] * ground * lower);
      move.time = this.stride * move.duration;
    });
  }

  /** How much standing and each gait count at this speed. Together 1. */
  private gaitShares(speed: number): number[] {
    const speeds = [0, ...this.gaits.map((gait) => gait.speed)], shares = speeds.map(() => 0), last = speeds.length - 1;
    if (speed >= speeds[last]) shares[last] = 1;
    else {
      const next = speeds.findIndex((one) => one > speed), share = (speed - speeds[next - 1]) / (speeds[next] - speeds[next - 1]);
      shares[next] = share;
      shares[next - 1] = 1 - share;
    }
    return shares;
  }
}
