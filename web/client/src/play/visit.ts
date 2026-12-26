import type { MatchEvent, WorldState } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import type { FighterFactory } from "../fighters/fighter_factory.ts";
import type { GameAudio } from "../fx/audio.ts";
import type { Renderer } from "../render/renderer.ts";
import { Hud } from "../ui/hud.ts";
import { AreaView } from "./area_view.ts";
import type { Controls } from "./controls.ts";
import type { FollowCamera } from "./follow_camera.ts";
import type { Session } from "./session.ts";

export interface Workshop { assets: Assets; factory: FighterFactory; audio: GameAudio; renderer: Renderer; camera: FollowCamera; controls: Controls }

/** One stay in an area, from arriving to leaving: lets time pass, then draws the world and the display over it. */
export class Visit {
  readonly hud: Hud;
  private readonly view: AreaView;
  private state: WorldState;
  onEvent: (event: MatchEvent) => void = () => {};

  constructor(readonly session: Session, private readonly tools: Workshop) {
    const { camera, renderer } = tools;
    this.view = new AreaView(session, tools.assets, tools.factory, tools.audio, camera);
    this.hud = new Hud(session.level, session.cards);
    this.state = session.advance(0, tools.controls.read(0, () => ({ x: 0, y: 0, z: 0 })));
    const me = this.me;
    if (me) camera.yaw = me.yaw + Math.PI;
    camera.pitch = -0.16;
    this.follow(0.1);
    this.view.rehearse(this.state, renderer);
  }

  get now(): WorldState { return this.state; }
  private get me() { return this.state.fighters.find((fighter) => fighter.id === this.state.me.fighterId); }

  update(seconds: number): void {
    const { controls, camera } = this.tools, { cards } = this.session;
    const targets = this.state.fighters.filter((fighter) => fighter.id !== this.state.me.fighterId && fighter.health > 0).map((fighter) => ({ place: fighter.place, scale: cards.get(fighter.id)?.scale ?? 1 }));
    this.state = this.session.advance(seconds, controls.read(seconds, () => camera.aimPoint(this.session.level, targets)));
    const events = this.session.takeEvents(), passed = this.session.paused ? 0 : seconds;
    this.follow(passed);
    this.view.update(this.state, events, passed);
    this.hud.update(this.state, events, camera, camera.yaw, passed);
    for (const event of events) this.onEvent(event);
  }

  private follow(seconds: number): void {
    const { camera, audio } = this.tools, me = this.me;
    if (me) camera.follow(me.place, this.session.level, seconds);
    audio.listen(camera.position, { x: -Math.sin(camera.yaw), y: 0, z: -Math.cos(camera.yaw) });
  }

  draw(): void {
    this.tools.renderer.draw(this.view.scene, this.tools.camera);
  }

  leave(): void {
    this.session.leave();
    this.view.dispose();
  }
}
