import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { type Piece, radians } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { Dye } from "../render/dye.ts";
import { materials } from "../render/materials.ts";

const UP = new Vector3(0, 1, 0);
const PLANTS = /tree|oak|pine|palm|bush/;
/** Props that come in several colours, so that a pile of them looks lively. */
const COLORS: Record<string, { paint: string; choices: string[] }> = { container: { paint: "teal", choices: ["teal", "orange", "blue", "yellow", "red"] } };
const dye = new Dye();
/** Props that hang in the air and bob. */
const FLOATING = new Set(["drone"]);

/** All props of a map. Copies of one model are drawn together. */
export class PropsView extends Group {
  private readonly floating: { mesh: InstancedMesh; places: Matrix4[] }[] = [];

  constructor(pieces: Piece[], assets: Assets) {
    super();
    const byModel = new Map<string, Matrix4[]>();
    for (const piece of pieces) {
      if (piece.type !== "prop") continue;
      const size = piece.size ?? 1;
      const place = new Matrix4().compose(new Vector3(piece.x, piece.y, piece.z), new Quaternion().setFromAxisAngle(UP, radians(piece.yaw ?? 0)), new Vector3(size, size, size));
      // Far scenery goes into its own batch without shadows or ink.
      const colors = COLORS[piece.model]?.choices, color = colors ? colors[Math.abs(Math.round(piece.x * 3 + piece.z * 7 + piece.y)) % colors.length] : "";
      const key = `${piece.model}|${color}` + (piece.scenery && !FLOATING.has(piece.model) ? "|far" : "");
      byModel.set(key, [...(byModel.get(key) ?? []), place]);
    }
    for (const [key, places] of byModel) this.addCopies(key, places, assets);
  }

  private addCopies(key: string, places: Matrix4[], assets: Assets): void {
    const [model, color, far] = key.split("|"), shape = assets.geometry(`props/${model}`), geometry = color ? dye.repaint(model, shape, { [COLORS[model].paint]: color }) : shape;
    const make = (material: InstancedMesh["material"]) => {
      const mesh = new InstancedMesh(geometry, material, places.length);
      places.forEach((place, i) => mesh.setMatrixAt(i, place));
      this.add(mesh);
      return mesh;
    };
    const body = make(PLANTS.test(model) ? materials.plant : materials.prop);
    body.receiveShadow = true;
    body.castShadow = !far;
    if (FLOATING.has(model)) this.floating.push({ mesh: body, places });
    else if (!far) make(materials.outline);
  }

  update(time: number): void {
    const lifted = new Matrix4();
    for (const { mesh, places } of this.floating) {
      places.forEach((place, i) => {
        lifted.copy(place).elements[13] += Math.sin(time * 1.4 + i * 2) * 0.4;
        mesh.setMatrixAt(i, lifted);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
