import type { Client, Room } from "@colyseus/sdk";
import {
  type Command, type CommandCode, crateSolid, decodeMotion, type FighterCard, type FromServer, type HeroAction, type HeroProfile, Level, type MatchEvent, openPlace, performHeroAction, PlayerController, ROOM, type SavedHero, type Solid, type ThingsState, TICK, type WorldState, type WorldUpdate, idle,
} from "@bumstars/shared";
import { Prediction } from "./prediction.ts";
import type { Session } from "./session.ts";
import { Timeline } from "./timeline.ts";

const MOST_STEPS = 6;
const STEPS_PER_MESSAGE = 2;
/** What your own body does is shown at once. The rest waits until the picture has caught up with it. */
const BODY_EVENTS = ["attack", "action", "spin"];

/** Plays in a room on the server. Shows what the server sends and guesses your own movement ahead. */
export class RemoteSession implements Session {
  readonly level: Level;
  readonly cards = new Map<number, FighterCard>();
  lost = false;
  private readonly timeline = new Timeline();
  private readonly prediction: Prediction;
  private readonly controller = new PlayerController();
  private readonly crates = new Map<number, Solid>();
  private things: ThingsState = { cubes: [], crates: [], loot: [] };
  private codes: CommandCode[] = [];
  private events: MatchEvent[] = [];
  private unused = 0;
  private leaving = false;

  private constructor(readonly place: string, readonly hero: HeroProfile, private readonly room: Room) {
    this.level = new Level(openPlace(place).map);
    this.prediction = new Prediction(this.level);
  }

  /** Resolves when the match begins. onWait hears how long that takes. */
  static async open(client: Client, place: string, hero: HeroProfile, onWait: (waiting: FromServer["waiting"]) => void): Promise<RemoteSession> {
    const room: Room = await client.joinOrCreate(ROOM, { place, hero: hero.id });
    room.reconnection.enabled = false;
    const session = new RemoteSession(place, hero, room);
    room.onMessage("waiting", onWait);
    room.onMessage("hero", (saved: SavedHero) => { hero.restore(saved); });
    await new Promise<void>((begin, fail) => {
      room.onMessage("world", (update: WorldUpdate) => { session.receive(update); begin(); });
      room.onLeave(() => { session.lost = !session.leaving; fail(new Error("The server closed the match")); });
      room.onError((_code, message) => console.warn("Problem in the room:", message));
    });
    return session;
  }

  /** The city goes on while a menu is open, so nothing stops here. */
  get paused(): boolean { return false; }
  set paused(_paused: boolean) {}

  private receive({ motion, rest, things, cards, events = [], sequence, body, traits }: WorldUpdate): void {
    for (const card of cards ?? []) this.cards.set(card.id, card);
    if (things) this.take(things);
    const world: WorldState = { ...rest, ...decodeMotion(motion), ...this.things }, me = world.me.fighterId;
    const isOwn = (event: MatchEvent) => BODY_EVENTS.includes(event.type) && "id" in event && event.id === me;
    this.events.push(...events.filter(isOwn));
    this.timeline.add(world, events.filter((event) => !isOwn(event)));
    if (body && traits) this.prediction.correct(body, traits, sequence, this.isAlive(world));
  }

  private isAlive(world: WorldState): boolean {
    return (world.fighters.find(({ id }) => id === world.me.fighterId)?.health ?? 0) > 0;
  }

  /** Crates are in the way until they break, also for the guess. */
  private take(things: ThingsState): void {
    this.things = things;
    const left = new Set(things.crates.map(({ id }) => id));
    for (const [id, solid] of this.crates) {
      if (left.has(id)) continue;
      this.level.remove(solid);
      this.crates.delete(id);
    }
    for (const { id, place } of things.crates) {
      if (this.crates.has(id)) continue;
      const solid = crateSolid(place);
      this.crates.set(id, solid);
      this.level.add(solid);
    }
  }

  advance(seconds: number, order: Command): WorldState {
    this.controller.receive(order);
    this.unused = Math.min(this.unused + seconds, TICK * MOST_STEPS);
    while (this.unused >= TICK) {
      this.unused -= TICK;
      this.step();
    }
    const { world, events } = this.timeline.advance(seconds), newest = this.timeline.newest!;
    this.events.push(...events);
    return this.withOwnBody({ ...world, me: newest.me }, seconds);
  }

  private step(): void {
    const command = idle();
    this.controller.think(undefined as never, command);
    this.codes.push(this.prediction.step(command));
    if (this.codes.length < STEPS_PER_MESSAGE) return;
    if (!this.lost) this.room.send("commands", this.codes);
    this.codes = [];
  }

  private withOwnBody(world: WorldState, seconds: number): WorldState {
    const { body } = this.prediction, place = this.prediction.drawnPlace(this.unused / TICK, seconds);
    return {
      ...world, fighters: world.fighters.map((fighter) => (fighter.id !== world.me.fighterId || fighter.health <= 0 ? fighter
        : { ...fighter, place, yaw: body.yaw, speed: Math.hypot(body.velocity.x, body.velocity.z), onFloor: body.onFloor, dodging: body.dodging })),
    };
  }

  takeEvents(): MatchEvent[] {
    const taken = this.events;
    this.events = [];
    return taken;
  }

  /** Done here at once and also on the server, which answers with the true hero. */
  act(action: HeroAction): void {
    performHeroAction(this.hero, action);
    this.room.send("act", action);
  }

  leave(): void {
    this.leaving = true;
    void this.room.leave();
  }
}
