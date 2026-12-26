import { type Bone, Matrix4, type Object3D, Quaternion, Vector3 } from "three";

/** Places bones by code, on top of what the animation does. Everything is in the space of the model: y up, looking along +z. */
export class SkeletonPose {
  private readonly bones = new Map<string, Bone>();
  private readonly rests = new Map<string, Quaternion>();
  private readonly inverse = new Matrix4();
  private readonly spare = new Matrix4();
  private readonly turnSpare = new Quaternion();
  private readonly away = new Vector3();
  private readonly size = new Vector3();

  constructor(private readonly root: Object3D) {
    root.updateMatrixWorld(true);
    this.begin();
    root.traverse((node) => { if ((node as Bone).isBone) this.bones.set(node.name, node as Bone); });
    for (const name of this.bones.keys()) this.rests.set(name, this.turnOf(name));
  }

  /** Call once in each frame, when the animation is done. */
  begin(): void {
    this.inverse.copy(this.root.matrixWorld).invert();
  }

  bone(name: string): Bone { return this.bones.get(name)!; }
  /** How a bone is turned when nothing moves it. */
  restOf(name: string): Quaternion { return this.rests.get(name)!; }
  matrixOf(name: string): Matrix4 { return new Matrix4().multiplyMatrices(this.inverse, this.bone(name).matrixWorld); }
  placeOf(name: string): Vector3 { return new Vector3().setFromMatrixPosition(this.matrixOf(name)); }

  turnOf(name: string): Quaternion {
    const turn = new Quaternion();
    this.spare.multiplyMatrices(this.inverse, this.bone(name).matrixWorld).decompose(this.away, turn, this.size);
    return turn;
  }

  turn(name: string, wanted: Quaternion, weight: number): void {
    const bone = this.bone(name), now = this.turnOf(name).slerp(wanted, weight);
    this.spare.multiplyMatrices(this.inverse, bone.parent!.matrixWorld).decompose(this.away, this.turnSpare, this.size);
    bone.quaternion.copy(this.turnSpare.invert().multiply(now));
    bone.updateMatrixWorld(true);
  }

  /** Bends an arm so that its hand reaches a place. The elbow points towards pole. */
  reach(side: "l" | "r", target: Vector3, pole: Vector3, handTurn: Quaternion, weight: number): void {
    const shoulder = this.placeOf(`upperarm_${side}`), elbow = this.placeOf(`lowerarm_${side}`), wrist = this.placeOf(`hand_${side}`);
    const upper = shoulder.distanceTo(elbow), lower = elbow.distanceTo(wrist), line = target.clone().sub(shoulder);
    const far = Math.min(Math.max(line.length(), 0.05), (upper + lower) * 0.995), along = line.normalize();
    const bend = pole.clone().addScaledVector(along, -pole.dot(along)).normalize();
    const forward = (upper * upper - lower * lower + far * far) / (2 * far), out = Math.sqrt(Math.max(upper * upper - forward * forward, 0));
    this.swing(`upperarm_${side}`, elbow.clone().sub(shoulder), along.clone().multiplyScalar(forward).addScaledVector(bend, out), weight);
    const bent = this.placeOf(`lowerarm_${side}`), end = this.placeOf(`hand_${side}`);
    this.swing(`lowerarm_${side}`, end.sub(bent), shoulder.addScaledVector(along, far).sub(bent), weight);
    this.turn(`hand_${side}`, handTurn, weight);
  }

  private swing(name: string, from: Vector3, to: Vector3, weight: number): void {
    this.turn(name, new Quaternion().setFromUnitVectors(from.normalize(), to.normalize()).multiply(this.turnOf(name)), weight);
  }
}
