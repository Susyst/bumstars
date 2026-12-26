import { Color, Group, Mesh, MeshBasicMaterial, ConeGeometry, Quaternion, Vector3, AdditiveBlending } from "three";
import { CUBES, GearItem, type WorldState } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { materials } from "../render/materials.ts";
import { LightBeam } from "./light_beam.ts";

const FORWARD = new Vector3(0, 0, -1);
const trailShape = new ConeGeometry(0.07, 2.6, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 1.6);
const trails = new Map<string, MeshBasicMaterial>();

function trail(color: string): MeshBasicMaterial {
  if (!trails.has(color)) trails.set(color, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(1.3), transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }));
  return trails.get(color)!;
}

/** Cubes, crates, dropped gear and arrows. Adds and removes models as they come and go. */
export class ThingsView extends Group {
  private readonly shown = new Map<string, Group>();

  constructor(private readonly assets: Assets) {
    super();
  }

  update(state: WorldState, time: number): void {
    const seen = new Set<string>();
    const show = (key: string, make: () => Group): Group => {
      seen.add(key);
      let thing = this.shown.get(key);
      if (!thing) {
        thing = make();
        this.shown.set(key, thing);
        this.add(thing);
      }
      return thing;
    };
    for (const { id, kind, place } of state.cubes) {
      const cube = show(`c${id}`, () => this.model(`props/core_${kind}`, new LightBeam(CUBES[kind].color, 7)));
      cube.position.set(place.x, place.y, place.z);
      cube.children[0].position.y = 1 + Math.sin(time * 2.4 + id) * 0.13;
      cube.children[0].rotation.y = time * 2.5 + id;
    }
    for (const { id, place } of state.crates) show(`b${id}`, () => this.model("props/supply_crate")).position.set(place.x, place.y, place.z);
    for (const { id, place, item } of state.loot) {
      const box = show(`l${id}`, () => this.model("props/loot_box", new LightBeam(GearItem.load(item)!.rarityInfo.color, 10, 1.3)));
      box.position.set(place.x, place.y, place.z);
      box.children[0].rotation.y = time * 1.2;
    }
    for (const { id, model, place, velocity, color } of state.arrows) {
      const arrow = show(`a${id}`, () => this.arrow(model, color));
      arrow.position.set(place.x, place.y, place.z);
      arrow.quaternion.copy(new Quaternion().setFromUnitVectors(FORWARD, new Vector3(velocity.x, velocity.y, velocity.z).normalize()));
    }
    for (const [key, thing] of this.shown) {
      if (seen.has(key)) continue;
      thing.removeFromParent();
      this.shown.delete(key);
    }
  }

  /** The first child is the part that turns. */
  private model(name: string, beam?: LightBeam): Group {
    const thing = new Group(), turning = new Group(), shape = this.assets.geometry(name), body = new Mesh(shape, materials.held);
    body.castShadow = body.receiveShadow = true;
    turning.add(body, new Mesh(shape, materials.outline));
    thing.add(turning);
    if (beam) thing.add(beam);
    return thing;
  }

  private arrow(model: string, color: string): Group {
    const arrow = this.model(`weapons/${model}`);
    arrow.children[0].scale.setScalar(1.25);
    arrow.add(new Mesh(trailShape, trail(color)));
    return arrow;
  }
}
