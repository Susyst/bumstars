import { blendWorlds, type MatchEvent, type WorldState } from "@bumstars/shared";

/** The picture runs this far behind the server, so that there is nearly always a next state to move towards. */
const DELAY = 0.1;
const CATCH_UP = 2;
const TOO_FAR = 0.5;

interface Moment { world: WorldState; events: MatchEvent[] }

/** Plays back the states that the server sent, evenly, even when they arrive unevenly. */
export class Timeline {
  private readonly moments: Moment[] = [];
  private from?: WorldState;
  private time = 0;

  get newest(): WorldState | undefined { return this.moments.at(-1)?.world ?? this.from; }

  add(world: WorldState, events: MatchEvent[]): void {
    if (!this.from) {
      this.from = world;
      this.time = world.time - DELAY;
    }
    this.moments.push({ world, events });
  }

  /** Lets time pass. Returns the state to draw and what happened up to now. */
  advance(seconds: number): { world: WorldState; events: MatchEvent[] } {
    const wanted = this.newest!.time - DELAY, behind = wanted - this.time, events: MatchEvent[] = [];
    this.time = Math.abs(behind) > TOO_FAR ? wanted : this.time + seconds + behind * Math.min(CATCH_UP * seconds, 1);
    while (this.moments.length > 0 && this.moments[0].world.time <= this.time) {
      const passed = this.moments.shift()!;
      this.from = passed.world;
      events.push(...passed.events);
    }
    const from = this.from!, to = this.moments[0]?.world;
    if (!to || to === from) return { world: from, events };
    const share = Math.min(Math.max((this.time - from.time) / (to.time - from.time || 1), 0), 1);
    return { world: blendWorlds(from, to, share), events };
  }
}
