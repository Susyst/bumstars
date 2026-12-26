import { type BufferGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { materials } from "../render/materials.ts";

const ARROW_REACH = 0.42;
const UP = new Vector3(0, 1, 0);
const line = new CylinderGeometry(0.007, 0.007, 1, 5);
const lineLook = new MeshBasicMaterial({ color: "#e8f4ff" });

/** The string of a bow and the arrow on it. Lives in the hand that holds the bow, where x points along the shot. */
export class BowString extends Group {
  private readonly halves = [new Mesh(line, lineLook), new Mesh(line, lineLook)];
  private readonly arrow: Mesh;
  private readonly tip: Vector3;

  constructor(bow: BufferGeometry, arrow: BufferGeometry) {
    super();
    bow.computeBoundingBox();
    const box = bow.boundingBox!;
    this.tip = new Vector3(box.min.x + 0.03, box.max.y - 0.03, 0);
    this.arrow = new Mesh(arrow, materials.held);
    this.arrow.rotation.y = -Math.PI / 2;
    this.add(...this.halves, this.arrow);
    this.show(0, false);
  }

  /** Where the fingers hold the string. */
  nock(pulled: number): Vector3 {
    return new Vector3(this.tip.x - pulled, 0, 0);
  }

  show(pulled: number, hasArrow: boolean): void {
    this.halves.forEach((half, i) => {
      const end = new Vector3(this.tip.x, i ? -this.tip.y : this.tip.y, 0), way = this.nock(pulled).sub(end), long = way.length();
      half.position.copy(end).addScaledVector(way, 0.5);
      half.scale.set(1, long, 1);
      half.quaternion.copy(new Quaternion().setFromUnitVectors(UP, way.normalize()));
    });
    this.arrow.visible = hasArrow;
    this.arrow.position.copy(this.nock(pulled)).x += ARROW_REACH;
  }
}
