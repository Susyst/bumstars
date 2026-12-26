import { BotController } from "../fight/controllers.ts";
import type { Fighter } from "../fight/fighter.ts";
import { rivalData } from "../fight/fighter_data.ts";
import type { Match, Seat } from "../fight/match.ts";
import { Storm } from "../fight/things.ts";
import type { MapSpec } from "../level/map_spec.ts";
import { vec } from "../math.ts";
import { HERO_WEAPONS, LOOKS, type Place, type Twist, TWISTS } from "../tables.ts";
import { formatTime, Mode } from "./mode.ts";

/** Points of [seconds, share of the map's radius]. */
const STORM_SCHEDULE: [number, number][] = [[0, 1.05], [55, 1.05], [115, 0.5], [165, 0.22], [205, 0.02]];
const KNOCKOUT_XP = 25;
/** For taking part, and for every rival you outlast. */
const BASE_XP = 10;
const PLACE_XP = 14;
const WIN_XP = 80;
const COLORS = ["#e8862e", "#4c8fd6", "#d64c4c", "#a06ad6", "#3aa89a", "#d6b23a", "#c45a8a", "#7f8c2f", "#a0522d", "#2f8f9e", "#9b4fc0", "#5f7fd0", "#c46a3a"];

/** Everyone against everyone. The last one standing wins. A random twist changes the rules of each match. */
export class FreeForAll extends Mode {
  readonly title: string;
  twist: Twist = TWISTS[0];

  constructor(readonly map: MapSpec, private readonly place: Place) {
    super();
    this.title = place.title;
  }

  begin(match: Match): void {
    this.twist = match.random.pick(TWISTS);
    match.gravity = this.twist.gravity ?? 1;
    match.cubesPerCrate = this.twist.cubes ?? 1;
    match.sharedBonuses = this.twist.stats ?? {};
    match.storm = new Storm(STORM_SCHEDULE.map(([time, share]) => [time, share * this.map.radius]));
    const spawns = match.random.shuffled(this.map.points.spawn);
    const seats = [...match.seats.values()];
    seats.forEach((seat, i) => match.spawnSeat(seat, i, spawns[i]));
    const level = Math.round(seats.reduce((sum, seat) => sum + seat.hero.level, 0) / Math.max(seats.length, 1)) || 1;
    const names = match.random.shuffled(LOOKS.names.filter((name) => !seats.some((seat) => seat.hero.name === name)));
    const weapons = this.mixedWeapons(match, seats);
    for (let i = seats.length; i < this.place.fighters!; i++) {
      const data = { ...rivalData(weapons[i - seats.length], level, match.random), name: names[i % names.length] };
      match.spawn(data, i, spawns[i % spawns.length], COLORS[i % COLORS.length], new BotController());
    }
    match.announce(this.twist === TWISTS[0] ? "FIGHT!" : `${this.twist.name}: ${this.twist.note}`, "#ffd23f");
    match.emit({ type: "sound", name: "horn" });
  }

  /** Every weapon is in the match about equally often, counting the players'. */
  private mixedWeapons(match: Match, seats: Seat[]): string[] {
    const weapons: string[] = [];
    while (weapons.length < this.place.fighters! + HERO_WEAPONS.length) weapons.push(...match.random.shuffled(HERO_WEAPONS));
    for (const seat of seats) weapons.splice(weapons.indexOf(seat.hero.worn.weapon.kind), 1);
    return weapons;
  }

  override clock(match: Match): string {
    const last = STORM_SCHEDULE[STORM_SCHEDULE.length - 1][0];
    return match.time < last ? formatTime(last - match.time) : "SUDDEN DEATH";
  }

  objective(match: Match): string {
    return `${match.living().length} left standing   |   ${this.twist.name}`;
  }

  fighterDied(match: Match, victim: Fighter, killer?: Fighter): void {
    this.spillCubes(match, victim);
    const left = match.living(), total = this.place.fighters!;
    const winnerSeat = killer?.owner ? match.seats.get(killer.owner) : undefined;
    if (winnerSeat && !winnerSeat.finished) this.earn(match, winnerSeat, KNOCKOUT_XP, 3);
    const seat = victim.owner ? match.seats.get(victim.owner) : undefined;
    if (seat && !seat.finished) {
      this.earn(match, seat, BASE_XP + (total - left.length - 1) * PLACE_XP, 5);
      if (left.length < total / 2) this.giveItem(match, seat, seat.hero.rollItem(match.random));
      this.finish(match, seat, false, `#${left.length + 1} of ${total}`, `${victim.kills} knockouts`);
    }
    if (left.length === 1) this.crown(match, left[0]);
  }

  private crown(match: Match, winner: Fighter): void {
    const seat = winner.owner ? match.seats.get(winner.owner) : undefined;
    if (!seat || seat.finished) return;
    this.earn(match, seat, this.place.fighters! * PLACE_XP + WIN_XP, 20);
    this.giveItem(match, seat, seat.hero.rollItem(match.random, 1));
    this.finish(match, seat, true, "VICTORY", `${winner.kills} knockouts, last one standing`);
  }

  /** Everything the victim carried falls out, plus one. */
  private spillCubes(match: Match, victim: Fighter): void {
    const kinds = [match.randomCube(), ...Object.entries(victim.cubes).flatMap(([kind, count]) => Array<string>(count).fill(kind))];
    for (const kind of kinds) match.dropCube(vec(victim.place.x + match.random.between(-1.4, 1.4), victim.place.y, victim.place.z + match.random.between(-1.4, 1.4)), kind);
  }
}
