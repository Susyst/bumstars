import { Scene, Vector3 } from "three";
import { CUBES, type Level, type MatchEvent, vec, type WorldState } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import type { FighterFactory } from "../fighters/fighter_factory.ts";
import { FighterView, frustumOf } from "../fighters/fighter_view.ts";
import type { GameAudio } from "../fx/audio.ts";
import { Effects } from "../fx/effects.ts";
import { shared } from "../render/materials.ts";
import type { Renderer } from "../render/renderer.ts";
import { StormView } from "../world/storm_view.ts";
import { ThingsView } from "../world/things_view.ts";
import { WorldView } from "../world/world_view.ts";
import type { FollowCamera } from "./follow_camera.ts";
import type { Session } from "./session.ts";

/** Draws one visit to an area: the world, everybody in it, and what happens. */
export class AreaView {
  readonly scene = new Scene();
  readonly fighters = new Map<number, FighterView>();
  private readonly world: WorldView;
  private readonly things: ThingsView;
  private readonly storm = new StormView();
  private readonly effects: Effects;

  constructor(private readonly session: Session, assets: Assets, private readonly factory: FighterFactory, audio: GameAudio, private readonly camera: FollowCamera) {
    this.world = new WorldView(session.level, assets, this.scene);
    this.things = new ThingsView(assets);
    this.effects = new Effects(session.level, audio, camera);
    this.scene.add(this.world, this.things, this.storm, this.effects);
  }

  get level(): Level { return this.session.level; }

  update(state: WorldState, events: MatchEvent[], seconds: number): void {
    shared.time.value += seconds;
    const me = state.me.fighterId, eye = this.camera.position, frustum = frustumOf(this.camera);
    const present = new Set(state.fighters.map((fighter) => fighter.id));
    for (const [id, view] of this.fighters) if (!present.has(id)) this.remove(id, view);
    for (const fighter of state.fighters) {
      const card = this.session.cards.get(fighter.id);
      if (card) this.viewOf(fighter.id).update(fighter, seconds, frustum, eye);
    }
    for (const event of events) this.handle(event, me);
    this.things.update(state, shared.time.value);
    this.storm.update(state.stormRadius, this.level.spec.radius);
    this.effects.update(seconds);
    const focus = this.fighters.get(me)?.position ?? eye;
    this.world.update(shared.time.value, focus, eye);
  }

  private viewOf(id: number): FighterView {
    let view = this.fighters.get(id);
    if (!view) {
      view = new FighterView(this.session.cards.get(id)!, this.factory);
      this.fighters.set(id, view);
      this.scene.add(view);
    }
    return view;
  }

  private handle(event: MatchEvent, me: number): void {
    if (event.type === "attack") this.fighters.get(event.id)?.attack(event.animation, event.seconds, event.windup);
    else if (event.type === "action") this.fighters.get(event.id)?.act(event.animation, event.seconds);
    else if (event.type === "spin") this.fighters.get(event.id)?.spin(event.turns, event.seconds);
    else if (event.type === "hurt") this.fighters.get(event.id)?.flash();
    else if (event.type === "levelUp") this.effects.celebrate(this.fighters.get(me)?.position ?? new Vector3());
    this.effects.handle(event, me);
  }

  private remove(id: number, view: FighterView): void {
    view.leave();
    this.fighters.delete(id);
  }

  /** Shows one of everything while the loading screen is up. Otherwise the first explosion would freeze the game while its shaders are prepared. */
  rehearse(state: WorldState, renderer: Renderer): void {
    const forward = this.camera.getWorldDirection(new Vector3()), at = vec(this.camera.position.x + forward.x * 9, this.camera.position.y + forward.y * 9, this.camera.position.z + forward.z * 9);
    const kinds = Object.keys(CUBES), show = { ...state, stormRadius: 30, cubes: kinds.map((kind, i) => ({ id: -i - 1, kind, place: at })), crates: [{ id: -9, place: at }], loot: [{ id: -1, place: at, item: { kind: "jacket", rarity: 2, level: 1, upgrades: 0, extras: {} } }], arrows: ["arrow", "heavy_arrow", "blast_arrow", "robot_arrow"].map((model, i) => ({ id: -i - 1, model, place: at, velocity: vec(0, 0, 1), color: "#ffffff" })) };
    this.effects.rehearse(at);
    this.update(show, [], 0.02);
    for (const view of this.fighters.values()) view.visible = true;
    renderer.draw(this.scene, this.camera);
    this.effects.update(10);
    this.update(state, [], 0);
  }

  dispose(): void {
    for (const [id, view] of this.fighters) this.remove(id, view);
    this.effects.dispose();
    this.world.dispose();
  }
}
