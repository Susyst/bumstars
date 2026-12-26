import { type BufferGeometry, Group, Mesh, type Object3D, SkinnedMesh } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { type FighterCard, type Look, proportions, WEAPONS } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { materials, ToonMaterial } from "../render/materials.ts";
import { Animator, MoveLibrary } from "./animator.ts";
import { BowPose } from "./bow_pose.ts";
import { BowString } from "./bow_string.ts";
import { Dye } from "../render/dye.ts";
import { SkeletonPose } from "./skeleton_pose.ts";

/** The finished parts of one body, ready for a FighterView to move. */
export interface FighterRig { root: Group; skin: ToonMaterial; pose: SkeletonPose; animator: Animator; bow?: BowPose }

/** Puts bodies together: an outfit with a face and hair in the colours of a look, or a robot, with weapons in hand. */
export class FighterFactory {
  private readonly dye = new Dye();
  private readonly moves: MoveLibrary;
  /** Bodies that left the game, so that their materials can be used again. */
  private readonly skins: ToonMaterial[] = [];

  constructor(private readonly assets: Assets) {
    this.moves = new MoveLibrary(assets.clips("fighters/animations"));
  }

  build(card: Pick<FighterCard, "weapon" | "scale" | "look" | "model">): FighterRig {
    const info = WEAPONS[card.weapon], skin = this.skins.pop() ?? new ToonMaterial({ rim: 1 }), root = new Group();
    skin.flash = 0;
    const body = this.body(card.look ? `outfit_${card.look.outfit}` : card.model!, skin, card.look);
    root.add(body);
    if (card.look) {
      const { width, height } = proportions(card.look);
      root.scale.set(width, height, width);
    }
    root.scale.multiplyScalar(card.scale);
    const pose = new SkeletonPose(body);
    if (card.look) for (const part of [`face_${card.look.face}`, `hair_${card.look.hair}`]) this.attach(pose.bone("head"), this.dye.apply(part, this.assets.geometry(`fighters/${part}`), card.look), skin);
    const bow = this.arm(card.weapon, pose, skin);
    const animator = new Animator(body, this.moves, pose.placeOf("pelvis").y, info.stance, info.run);
    return { root, skin, pose, animator, bow };
  }

  recycle(rig: FighterRig): void {
    this.skins.push(rig.skin);
  }

  private body(name: string, skin: ToonMaterial, look?: Look): Object3D {
    const body = clone(this.assets.model(`fighters/${name}`)), meshes: SkinnedMesh[] = [];
    body.traverse((node) => { if ((node as SkinnedMesh).isSkinnedMesh) meshes.push(node as SkinnedMesh); });
    for (const mesh of meshes) {
      if (look) mesh.geometry = this.dye.apply(name, mesh.geometry, look);
      mesh.material = skin;
      mesh.castShadow = mesh.receiveShadow = true;
      const ink = new SkinnedMesh(mesh.geometry, materials.outline);
      ink.bind(mesh.skeleton, mesh.bindMatrix);
      mesh.parent!.add(ink);
      // The view hides whole bodies that are out of sight.
      mesh.frustumCulled = ink.frustumCulled = false;
    }
    return body;
  }

  private attach(bone: Object3D, shape: BufferGeometry, material: ToonMaterial): Mesh {
    const mesh = new Mesh(shape, material), ink = new Mesh(shape, materials.outline);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = ink.frustumCulled = false;
    bone.add(mesh, ink);
    return mesh;
  }

  private arm(weapon: string, pose: SkeletonPose, skin: ToonMaterial): BowPose | undefined {
    const info = WEAPONS[weapon], shape = this.assets.geometry(`weapons/${info.prop}`), hand = pose.bone(`grip_${info.hand ?? "r"}`);
    this.attach(hand, shape, skin);
    if (info.offHandProp) this.attach(pose.bone("grip_l"), this.assets.geometry(`weapons/${info.offHandProp}`), skin);
    if (info.behaviour !== "bow") return undefined;
    const string = new BowString(shape, this.assets.geometry(`weapons/${info.projectile}`));
    hand.add(string);
    return new BowPose(pose, string);
  }
}
