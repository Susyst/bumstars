import { Matrix4, Quaternion, Vector3 } from "three";
import { smoothstep } from "@bumstars/shared";
import type { BowString } from "./bow_string.ts";
import type { SkeletonPose } from "./skeleton_pose.ts";

const RAISE_SPEED = 9;
const LOWER_SPEED = 3;
const STAY_UP_SECONDS = 1.6;
const TWIST = 0.75;
const DRAW_LENGTH = 0.5;
/** The part of the time before the shot that goes into drawing. The rest is holding it. */
const DRAW_SHARE = 0.8;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
/** Held things have x along the shot and y up. */
const GRIP = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, 1), Y, new Vector3(-1, 0, 0)));

/** Raises a bow, draws the string back to the cheek and lets go. The bow hangs low again after a quiet moment. */
export class BowPose {
  /** How far up or down the bow points, in radians. */
  pitch = 0;
  private raised = 0;
  private sinceAttack = 100;
  private windup = 0.2;
  private readonly inHand: Record<"l" | "r", Quaternion>;

  constructor(private readonly pose: SkeletonPose, private readonly string: BowString) {
    this.inHand = { l: pose.bone("grip_l").quaternion.clone().invert(), r: pose.bone("grip_r").quaternion.clone().invert() };
  }

  attack(windup: number): void {
    this.sinceAttack = 0;
    this.windup = windup;
  }

  private get draw(): number {
    return this.sinceAttack < this.windup ? smoothstep(0, this.windup * DRAW_SHARE, this.sinceAttack) * DRAW_LENGTH : 0;
  }

  update(seconds: number): void {
    this.sinceAttack += seconds;
    const up = this.sinceAttack < STAY_UP_SECONDS;
    this.raised = Math.min(Math.max(this.raised + seconds * (up ? RAISE_SPEED : -LOWER_SPEED), 0), 1);
    this.string.show(this.draw, this.sinceAttack < this.windup);
    if (this.raised <= 0) return;
    this.twistChest();
    const aim = new Quaternion().setFromAxisAngle(X, -this.pitch), grip = aim.clone().multiply(GRIP);
    const shoulder = this.pose.placeOf("upperarm_l");
    this.pose.reach("l", shoulder.add(new Vector3(-0.1, 0.02, 0.54).applyQuaternion(aim)), new Vector3(0.6, -1, 0), grip.clone().multiply(this.inHand.l), this.raised);
    const nock = this.string.nock(this.draw).applyMatrix4(this.pose.matrixOf("grip_l")), fingers = new Vector3(0, 0, 0.12).applyQuaternion(aim);
    this.pose.reach("r", nock.sub(fingers), new Vector3(-1, 0.25, -0.3), grip.multiply(this.inHand.r), this.raised);
  }

  /** Archers stand sideways: the chest turns away while the head keeps looking ahead. */
  private twistChest(): void {
    const looking = this.pose.turnOf("neck_01");
    this.pose.turn("spine_03", new Quaternion().setFromAxisAngle(Y, -TWIST).multiply(this.pose.turnOf("spine_03")), this.raised);
    this.pose.turn("neck_01", looking, 1);
  }
}
