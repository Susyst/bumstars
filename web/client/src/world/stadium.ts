import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import type { Assets } from "../core/assets.ts";
import { MeshBuilder } from "../render/mesh_builder.ts";
import { materials } from "../render/materials.ts";
import { Sign } from "./sign.ts";

const ROWS = 7;
const UP = new Vector3(0, 1, 0);
const SEAT_PAINTS = ["blue", "teal", "blue", "teal", "blue", "teal", "blue"];

/** The stands around an arena, full of cheering people. */
export class Stadium extends Group {
  private readonly crowd: { mesh: InstancedMesh; places: { at: Vector3; yaw: number; beat: number }[] }[] = [];

  constructor(radius: number, assets: Assets) {
    super();
    const body = new MeshBuilder().paint("white").wall(0, 2.6, radius + 0.6, radius + 0.6, 96, true).paint("orange").wall(2.6, 3.1, radius + 0.45, radius + 0.45, 96, true).ring(3.1, radius + 0.45, radius + 2, 96);
    for (let row = 0; row < ROWS; row++) {
      const near = radius + 2 + row * 1.9, y = 3.1 + row * 1.15;
      body.paint(SEAT_PAINTS[row]).wall(y - 1.15, y, near, near, 96, true).paint("concrete_warm").ring(y, near, near + 1.9, 96);
    }
    const out = radius + 2 + ROWS * 1.9, top = 3.1 + ROWS * 1.15;
    body.paint("white").wall(top - 1.15, top + 2.5, out, out, 96, true).wall(-30, top + 2.5, out + 1.2, out + 1.2, 96).ring(top + 2.5, out, out + 1.2, 96).paint("orange").wall(top + 2.5, top + 3.3, out + 0.4, out + 0.4, 96).wall(top + 2.5, top + 3.3, out + 0.3, out + 0.3, 96, true);
    const stands = new Mesh(body.build(), materials.prop);
    stands.receiveShadow = true;
    this.add(stands);
    this.fill(radius, assets);
    this.decorate(out, top, assets);
  }

  private fill(radius: number, assets: Assets): void {
    for (const [k, model] of ["spectator_calm", "spectator_cheering"].entries()) {
      const places: { at: Vector3; yaw: number; beat: number }[] = [];
      for (let row = 0; row < ROWS; row++) {
        const far = radius + 3 + row * 1.9, seats = Math.floor((far * Math.PI * 2) / 2.3);
        for (let i = 0; i < seats; i++) {
          const luck = Math.abs(Math.sin(i * 127.1 + row * 311.7) * 43758.5) % 1;
          if (luck < 0.25 || luck > 0.625 === (k === 0)) continue;
          const angle = ((i + luck * 0.5) / seats) * Math.PI * 2;
          places.push({ at: new Vector3(Math.sin(angle) * far, 3.1 + row * 1.15, Math.cos(angle) * far), yaw: angle + Math.PI, beat: luck * 40 });
        }
      }
      const mesh = new InstancedMesh(assets.geometry(`props/${model}`), materials.prop, places.length);
      mesh.frustumCulled = false;
      this.crowd.push({ mesh, places });
      this.add(mesh);
    }
    this.update(0);
  }

  private decorate(out: number, top: number, assets: Assets): void {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2, x = Math.sin(angle), z = Math.cos(angle);
      if (i % 2) {
        const lamp = new Mesh(assets.geometry("props/floodlight"), materials.prop);
        lamp.position.set(x * (out + 0.5), top + 2.5, z * (out + 0.5));
        lamp.rotation.y = angle + Math.PI;
        this.add(lamp);
      } else {
        const sign = new Sign(["BUMSTARS", "SMASH IT", "BUMSTARS", "LAST ONE WINS"][i / 2], 20, 4, ["pink", "blue", "orange", "purple"][i / 2]);
        sign.position.set(x * (out - 0.4), top + 5.6, z * (out - 0.4));
        sign.rotation.y = angle + Math.PI;
        this.add(sign);
      }
    }
  }

  private frame = 0;

  /** The crowd hops. Half of it moves in each frame. */
  update(time: number): void {
    const place = new Matrix4(), turn = new Quaternion(), size = new Vector3(1.35, 1.35, 1.35), at = new Vector3();
    const { mesh, places } = this.crowd[++this.frame % 2] ?? this.crowd[0];
    places.forEach((person, i) => {
      at.copy(person.at).y += Math.max(0, Math.sin(time * 5 + person.beat)) * 0.28;
      mesh.setMatrixAt(i, place.compose(at, turn.setFromAxisAngle(UP, person.yaw), size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
