import { Body, type BodyState, type Command, type CommandCode, decodeCommand, encodeCommand, idle, lerp, type Level, TICK, type Traits, type Vec3, vec } from "@bumstars/shared";

const SMOOTHING = 12;
/** A bigger mistake than this is a jump, not a slip. */
const FURTHEST_SLIP = 3;

/** Moves your own body right away, before the server answers, with the same steps as the server. Its answer then corrects the guess. */
export class Prediction {
  readonly body = new Body();
  private traits?: Traits;
  private sequence = 0;
  private pending: { sequence: number; command: Command }[] = [];
  private before: Vec3 = vec();
  /** How far the picture still is from the corrected place. */
  private slip: Vec3 = vec();

  constructor(private readonly level: Level) {}

  /** One step. Returns what to send. */
  step(order: Command): CommandCode {
    const code = encodeCommand(++this.sequence, order), { command } = decodeCommand(code)!;
    this.before = this.body.place;
    this.pending.push({ sequence: this.sequence, command });
    this.move(command);
    return code;
  }

  private move(command: Command): void {
    if (this.traits) this.body.step(command, this.traits, this.level, TICK);
  }

  /** Goes back to what the server knows, and repeats every command that it hasn't seen yet. */
  correct(state: BodyState, traits: Traits, sequence: number, alive: boolean): void {
    const guess = this.body.place, isFirst = !this.traits;
    this.traits = traits;
    this.pending = this.pending.filter((one) => one.sequence > sequence);
    this.body.copyFrom(state as Body);
    for (const { command } of this.pending) this.move(alive ? command : idle());
    const { place } = this.body, slip = vec(guess.x - place.x, guess.y - place.y, guess.z - place.z);
    const isJump = isFirst || Math.hypot(slip.x + this.slip.x, slip.y + this.slip.y, slip.z + this.slip.z) > FURTHEST_SLIP;
    this.slip = isJump ? vec() : vec(this.slip.x + slip.x, this.slip.y + slip.y, this.slip.z + slip.z);
    this.before = isJump ? place : vec(this.before.x - slip.x, this.before.y - slip.y, this.before.z - slip.z);
  }

  /** Where to draw the body. share is how much of the next step has passed. */
  drawnPlace(share: number, seconds: number): Vec3 {
    const left = Math.exp(-SMOOTHING * seconds), { place } = this.body, { before, slip } = this;
    this.slip = vec(slip.x * left, slip.y * left, slip.z * left);
    return vec(lerp(before.x, place.x, share) + this.slip.x, lerp(before.y, place.y, share) + this.slip.y, lerp(before.z, place.z, share) + this.slip.z);
  }
}
