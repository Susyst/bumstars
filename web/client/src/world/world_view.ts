import { Color, DirectionalLight, Fog, Group, InstancedMesh, Mesh, type Object3D, type Scene, Vector3 } from "three";
import { type Level, type Mood, radians } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { materials, shared } from "../render/materials.ts";
import { City } from "./city.ts";
import { GateView } from "./gate_view.ts";
import { Grass } from "./grass.ts";
import { LightBeam } from "./light_beam.ts";
import { PoolView } from "./pool_view.ts";
import { PropsView } from "./props_view.ts";
import { Sign } from "./sign.ts";
import { Sky } from "./sky.ts";
import { Slabs } from "./slabs.ts";
import { Sparks } from "./sparks.ts";
import { Stadium } from "./stadium.ts";
import { TerrainView } from "./terrain_view.ts";

const SHADOW_REACH = 38;
const GRASS_COUNT = 9000;

/** Draws a whole map: land, water, buildings, props, sky and light. */
export class WorldView extends Group {
  private readonly sun = new DirectionalLight();
  private readonly sunWay: Vector3;
  private readonly props: PropsView;
  private readonly stadium?: Stadium;
  private readonly sparks?: Sparks;

  constructor(readonly level: Level, assets: Assets, scene: Scene) {
    super();
    const { spec } = level, { mood } = spec;
    const [height, turn] = mood.sunAngle.map(radians);
    this.sunWay = new Vector3(Math.cos(height) * Math.sin(turn), Math.sin(height), Math.cos(height) * Math.cos(turn));
    this.setMood(mood, scene);
    this.add(new Sky(mood, this.sunWay));
    if (level.terrain) {
      this.add(new TerrainView(level.terrain, spec.ground!));
      if (spec.ground!.paint === "green") this.add(new Grass(level, GRASS_COUNT, spec.radius));
    }
    for (const pool of spec.pools) this.add(new PoolView(pool, level));
    this.add(...new Slabs(spec.pieces).meshes);
    this.props = new PropsView(spec.pieces, assets);
    this.add(this.props);
    const city = new City(spec.pieces, spec.seed).build();
    if (city) this.add(city);
    if (mood.sparks) this.add((this.sparks = new Sparks(mood.sparks)));
    for (const piece of spec.pieces) {
      if (piece.type === "gate") this.add(new GateView(piece, assets));
      else if (piece.type === "stadium") this.add((this.stadium = new Stadium(piece.radius, assets)));
      else if (piece.type === "sign") this.addAt(new Sign(piece.text, piece.size[0], piece.size[1], piece.paint), piece);
      else if (piece.type === "building" && piece.sign) this.addSignOn(piece);
      else if (piece.type === "station") this.addStation(piece, assets);
    }
    this.traverse((node) => { node.matrixAutoUpdate = false; node.updateMatrix(); });
    this.add(this.sun, this.sun.target);
  }

  private setMood(mood: Mood, scene: Scene): void {
    scene.fog = new Fog(new Color(mood.fog), mood.fogNear, mood.fogFar);
    shared.shadeTint.value.set(mood.shade).multiplyScalar(0.78);
    shared.skyLight.value.set(mood.zenith).lerp(new Color("#dfeaff"), 0.45).multiplyScalar(0.27);
    this.sun.color.set(mood.sun).multiplyScalar(0.76);
    this.sun.intensity = mood.sunPower;
    this.sun.castShadow = true;
    const { shadow } = this.sun, { camera } = shadow;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.05;
    Object.assign(camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 1, far: 220 });
  }

  private addAt(thing: Object3D, at: { x: number; y: number; z: number; yaw?: number }): void {
    thing.position.set(at.x, at.y, at.z);
    thing.rotation.y = radians(at.yaw ?? 0);
    this.add(thing);
  }

  private addSignOn({ x, y, z, yaw = 0, size, sign, signPaint }: { x: number; y: number; z: number; yaw?: number; size: [number, number, number]; sign?: string; signPaint?: string }): void {
    const turn = radians(yaw), out = size[2] / 2 + 0.4;
    this.addAt(new Sign(sign!, Math.min(size[0] * 0.8, 13), 2.4, signPaint!), { x: x + Math.sin(turn) * out, y: y + 6.6, z: z + Math.cos(turn) * out, yaw });
  }

  private addStation(piece: { model: string; x: number; y: number; z: number; yaw?: number }, assets: Assets): void {
    const shape = assets.geometry(`props/${piece.model}`), station = new Group(), body = new Mesh(shape, materials.prop);
    body.castShadow = body.receiveShadow = true;
    station.add(body, new Mesh(shape, materials.outline), new LightBeam("#ffd23f", 12, 2.2));
    this.addAt(station, piece);
  }

  /** Keeps the shadows and the snow around the place that people look at. */
  update(time: number, focus: Vector3, camera: Vector3): void {
    this.props.update(time);
    this.stadium?.update(time);
    this.sparks?.follow(camera);
    // Moving in whole steps keeps the edges of shadows from crawling.
    const step = (SHADOW_REACH * 2) / 2048 * 16;
    this.sun.target.position.set(Math.round(focus.x / step) * step, Math.round(focus.y / step) * step, Math.round(focus.z / step) * step);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunWay, 110);
  }

  dispose(): void {
    this.sun.shadow.map?.dispose();
    this.traverse((node) => {
      // Shapes that other maps use too are simply sent to the graphics card again.
      if (node instanceof Mesh) node.geometry.dispose();
      if (node instanceof InstancedMesh) node.dispose();
      if (node instanceof Sign) node.material.map?.dispose();
    });
    this.removeFromParent();
  }
}
