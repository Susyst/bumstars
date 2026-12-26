import type { Client } from "@colyseus/core";
import { describeCard, describeWorld, encodeMotion, type FromServer, type HeroProfile, type Match, type MatchEvent, Seat, type WorldUpdate } from "@bumstars/shared";
import { NetworkController } from "./network_controller.ts";

/** One connected player: their seat in the match, and what their browser already knows. */
export class Visitor {
  readonly controller = new NetworkController();
  readonly seat: Seat;
  heroChanged = true;
  private readonly knownCards = new Set<number>();
  private knownThings = "";

  constructor(private readonly client: Client, readonly hero: HeroProfile, readonly giveBack: () => Promise<void>) {
    this.seat = new Seat(client.sessionId, hero, this.controller);
  }

  tell<Name extends keyof FromServer>(name: Name, message: FromServer[Name]): void {
    this.client.send(name, message);
  }

  /** Sends the match as it is now, without what this player already has. */
  update(match: Match, place: string, events: MatchEvent[]): void {
    if (this.heroChanged) this.tell("hero", this.hero.toJSON());
    this.heroChanged = false;
    const { fighters, arrows, cubes, crates, loot, ...rest } = describeWorld(match, this.seat, place), { fighter } = this.seat;
    const update: WorldUpdate = { motion: encodeMotion({ fighters, arrows }), rest, sequence: this.controller.sequence };
    const things = [cubes, crates, loot].map((list) => list.map(({ id }) => id).join()).join(";");
    if (things !== this.knownThings) update.things = { cubes, crates, loot };
    this.knownThings = things;
    const cards = [...match.fighters.values()].filter(({ id }) => !this.knownCards.has(id));
    if (cards.length > 0) update.cards = cards.map(describeCard);
    for (const { id } of cards) this.knownCards.add(id);
    const mine = events.filter((event) => !("to" in event) || event.to === undefined || event.to === this.seat.id);
    if (mine.length > 0) update.events = mine;
    if (fighter) {
      update.body = { ...fighter.body };
      update.traits = fighter.traits();
    }
    this.tell("world", update);
  }
}
