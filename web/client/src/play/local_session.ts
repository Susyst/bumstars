import {
  blendWorlds, type Command, describeCard, describeWorld, type FighterCard, type HeroAction, type HeroProfile, Hub, type Level, Match, type MatchEvent, openPlace, performHeroAction, PlayerController, Seat, TICK, type WorldState,
} from "@bumstars/shared";
import type { Session } from "./session.ts";

const MOST_TICKS = 6;

/** Runs the whole match in this browser, with bots as rivals. */
export class LocalSession implements Session {
  readonly cards = new Map<number, FighterCard>();
  readonly lost = false;
  paused = false;
  private readonly match: Match;
  private readonly controller = new PlayerController();
  private readonly seat: Seat;
  private before: WorldState;
  private now: WorldState;
  private left = 0;

  constructor(readonly place: string, readonly hero: HeroProfile) {
    this.match = new Match(openPlace(place));
    this.seat = new Seat("me", hero, this.controller);
    this.match.start([this.seat]);
    this.before = this.now = this.describe();
  }

  get level(): Level { return this.match.level; }

  advance(seconds: number, order: Command): WorldState {
    if (this.paused) return this.now;
    this.controller.receive(order);
    this.left = Math.min(this.left + seconds, TICK * MOST_TICKS);
    while (this.left >= TICK) {
      this.left -= TICK;
      this.match.step();
      if (this.left < TICK * 2) {
        this.before = this.now;
        this.now = this.describe();
      }
    }
    return blendWorlds(this.before, this.now, this.left / TICK);
  }

  private describe(): WorldState {
    for (const fighter of this.match.fighters.values()) if (!this.cards.has(fighter.id)) this.cards.set(fighter.id, describeCard(fighter));
    return describeWorld(this.match, this.seat, this.place);
  }

  takeEvents(): MatchEvent[] {
    return this.match.takeEvents().filter((event) => !("to" in event) || event.to === undefined || event.to === this.seat.id);
  }

  act(action: HeroAction): void {
    if (performHeroAction(this.hero, action) && this.match.mode instanceof Hub && this.seat.fighter?.alive) this.match.mode.refresh(this.match, this.seat);
    this.before = this.now = this.describe();
  }

  leave(): void {}
}
