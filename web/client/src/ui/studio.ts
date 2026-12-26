import { DirectionalLight, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import { DAY, type FighterCard, type FighterState, type Look, vec } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import type { FighterFactory } from "../fighters/fighter_factory.ts";
import { FighterView } from "../fighters/fighter_view.ts";
import { materials, shared } from "../render/materials.ts";
import { MeshBuilder } from "../render/mesh_builder.ts";
import type { Renderer } from "../render/renderer.ts";
import { City } from "../world/city.ts";
import { Sky } from "../world/sky.ts";

/** The rooftop where a character stands while you choose looks and gear. Drag to turn them around. */
export class Studio {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 1500);
  private view?: FighterView;
  private yaw = 0.25;
  private wanted = 0.25;
  private shown = "";
  /** Where the character stands on the screen: 0 is the middle, positive is to the right. */
  shift = 0;
  /** 1 shows the whole body, more moves closer to the face. */
  zoom = 1;

  constructor(assets: Assets, private readonly factory: FighterFactory, private readonly renderer: Renderer) {
    const way = new Vector3(0.55, 0.62, 0.65).normalize(), sun = new DirectionalLight("#fff2d8", 0.78);
    sun.position.copy(way).multiplyScalar(20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 50 });
    const pad = new Mesh(assets.geometry("props/hero_pad"), materials.prop);
    pad.position.y = -0.42;
    const floor = new Mesh(new MeshBuilder().paint("concrete_warm").ring(-0.45, 0, 13, 72).paint("orange").ring(-0.44, 11.6, 12.2, 72).paint("teal").ring(-0.44, 4.6, 4.9, 72).build(), materials.prop);
    pad.receiveShadow = floor.receiveShadow = pad.castShadow = true;
    const city = new City([{ type: "skyline", near: 60, far: 190, count: 70, low: 20, high: 70, base: -45 }], 8).build()!;
    this.scene.add(new Sky(DAY, way), sun, pad, floor, city);
    this.listen(renderer.gl.domElement);
  }

  private listen(canvas: HTMLCanvasElement): void {
    let dragging = false;
    canvas.addEventListener("pointerdown", () => { dragging = true; });
    addEventListener("pointerup", () => { dragging = false; });
    addEventListener("pointermove", (event) => { if (dragging) this.wanted += event.movementX * 0.012; });
  }

  show(look: Look, weapon: string): void {
    const key = JSON.stringify([look, weapon]);
    if (key === this.shown) return;
    this.shown = key;
    this.view?.leave();
    const card: FighterCard = { id: 0, name: "", level: 1, team: 0, color: "#ffffff", weapon, scale: 1, look };
    this.view = new FighterView(card, this.factory);
    this.scene.add(this.view);
  }

  /** A little move, for showing off a new weapon or outfit. */
  perform(animation: string, seconds: number): void {
    this.view?.act(animation, seconds);
  }

  draw(seconds: number): void {
    shared.time.value += seconds;
    shared.shadeTint.value.set("#8b86d8").multiplyScalar(0.78);
    shared.skyLight.value.set("#9fc4ff").multiplyScalar(0.27);
    this.yaw += (this.wanted - this.yaw) * (1 - Math.exp(-10 * seconds));
    const still: FighterState = { id: 0, place: vec(), yaw: this.yaw, speed: 0, pitch: 0, onFloor: true, dodging: false, health: 1, maxHealth: 1, cubes: {} };
    this.view?.update(still, seconds);
    const far = 6.6 / this.zoom, high = 1.08 + (this.zoom - 1) * 0.62;
    this.camera.position.set(0, high + 0.25, far);
    this.camera.lookAt(0, high, 0);
    this.camera.updateMatrixWorld();
    const wide = innerWidth, tall = innerHeight;
    this.camera.setViewOffset(wide, tall, -this.shift * wide * 0.5, 0, wide, tall);
    this.renderer.draw(this.scene, this.camera);
  }
}
