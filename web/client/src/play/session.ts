import type { Command, FighterCard, HeroAction, HeroProfile, Level, MatchEvent, WorldState } from "@bumstars/shared";

/** One visit to an area. The match itself runs in this browser or on a server; the rest of the client can't tell. */
export interface Session {
  readonly place: string;
  readonly level: Level;
  readonly cards: Map<number, FighterCard>;
  readonly hero: HeroProfile;
  /** The connection broke. */
  readonly lost: boolean;
  /** Stops time where that's possible. */
  paused: boolean;
  /** Lets time pass with these orders and returns what to draw. */
  advance(seconds: number, order: Command): WorldState;
  takeEvents(): MatchEvent[];
  /** Changes the hero in the menus. */
  act(action: HeroAction): void;
  leave(): void;
}
