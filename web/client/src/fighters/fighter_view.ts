import { Frustum, Group, Matrix4, type PerspectiveCamera, Sphere, Vector3 } from "three";
import type { FighterCard, FighterState } from "@bumstars/shared";
import type { FighterFactory, FighterRig } from "./fighter_factory.ts";

const HEAD_LIFT = 0.65;
/** Bodies this close still throw shadows into the picture. */
const NEAR = 14;
const FLASH_SECONDS = 0.2;

/** The body you see: follows a fighter's state and plays its moves. */
export class FighterView extends Group {
  private readonly rig: FighterRig;
  private readonly ball = new Sphere();
  private flashLeft = 0;
  private spinning?: { turns: number; seconds: number; age: number };
  private alive = true;
  state?: FighterState;

  constructor(readonly card: FighterCard, private readonly factory: FighterFactory) {
    super();
    this.rig = factory.build(card);
    this.add(this.rig.root);
  }

  attack(animation: string, seconds: number, windup: number): void {
    this.rig.bow?.attack(windup);
    this.rig.animator.playAttack(animation, seconds);
  }

  act(animation: string, seconds: number): void { this.rig.animator.playAction(animation, seconds); }
  spin(turns: number, seconds: number): void { this.spinning = { turns, seconds, age: 0 }; }
  flash(): void { this.flashLeft = FLASH_SECONDS; }

  update(state: FighterState, seconds: number, frustum?: Frustum, eye?: Vector3): void {
    this.state = state;
    this.position.set(state.place.x, state.place.y, state.place.z);
    this.rotation.y = state.yaw;
    if (this.alive && state.health <= 0) {
      this.alive = false;
      this.rig.animator.playDeath();
    }
    this.flashLeft = Math.max(0, this.flashLeft - seconds);
    this.rig.skin.flash = (this.flashLeft / FLASH_SECONDS) * 0.55;
    this.whirl(seconds);
    this.ball.set(new Vector3(state.place.x, state.place.y + 1.2 * this.card.scale, state.place.z), 2.4 * this.card.scale);
    this.visible = !frustum || frustum.intersectsSphere(this.ball) || (eye !== undefined && eye.distanceTo(this.position) < NEAR);
    if (!this.visible) return;
    this.rig.animator.update(seconds, state.speed / this.card.scale, state.onFloor);
    this.updateMatrixWorld(true);
    if (this.alive) this.finishPose(state, seconds);
  }

  /** Bows are aimed by code, and chins stay up, because many of the shared moves look at the floor. */
  private finishPose(state: FighterState, seconds: number): void {
    const { pose, bow } = this.rig;
    pose.begin();
    if (bow) {
      bow.pitch = state.pitch;
      bow.update(seconds);
    }
    pose.turn("head", pose.restOf("head"), HEAD_LIFT);
  }

  private whirl(seconds: number): void {
    if (!this.spinning) return;
    const { turns, age, seconds: long } = (this.spinning.age += seconds, this.spinning);
    this.rig.root.rotation.y = age < long ? (age / long) * turns * Math.PI * 2 : 0;
    if (age >= long) this.spinning = undefined;
  }

  leave(): void {
    this.removeFromParent();
    this.factory.recycle(this.rig);
  }
}

export function frustumOf(camera: PerspectiveCamera): Frustum {
  return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}
