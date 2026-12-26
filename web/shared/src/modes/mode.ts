import { BotController } from "../fight/controllers.ts";
import type { Fighter } from "../fight/fighter.ts";
import type { Match, Seat } from "../fight/match.ts";
import type { MapSpec } from "../level/map_spec.ts";
import { type Vec3, vec } from "../math.ts";
import type { GearItem } from "../progress/gear_item.ts";
import { GEAR } from "../tables.ts";

export const ROBOTS_TEAM = 100;

/** Base class for the rules of an area: who spawns, who can hurt whom, what you earn, and how it ends. */
export abstract class Mode {
  abstract readonly map: MapSpec;
  abstract readonly title: string;

  abstract begin(match: Match): void;
  abstract objective(match: Match, seat: Seat): string;
  abstract fighterDied(match: Match, victim: Fighter, killer?: Fighter): void;

  /** Only some areas let people in after the start. */
  join(_match: Match, _seat: Seat): void { throw new Error("This match has already started"); }
  /** A bot takes over, so that the others still have a match. */
  leave(_match: Match, seat: Seat): void { if (seat.fighter) seat.fighter.controller = new BotController(); }
  step(_match: Match, _seconds: number): void {}
  /** Shown big at the top of the screen. */
  clock(_match: Match): string { return ""; }
  boss(): Fighter | undefined { return undefined; }
  canHurt(attacker: Fighter, victim: Fighter): boolean { return attacker.team !== victim.team; }
  /** Where bots go when there's nothing to fight. */
  rallyPoint(_fighter: Fighter): Vec3 { return vec(); }

  // --- Rewards ---

  protected earn(match: Match, seat: Seat, xp: number, scrap: number): void {
    seat.xp += xp;
    seat.scrap += scrap;
    const before = seat.hero.level;
    seat.hero.collectScrap(scrap);
    seat.hero.gainXp(xp);
    match.emit({ type: "earned", xp, scrap, to: seat.id });
    if (seat.hero.level > before) match.emit({ type: "levelUp", level: seat.hero.level, to: seat.id });
  }

  giveItem(match: Match, seat: Seat, item: GearItem): void {
    seat.items.push(item);
    seat.hero.collect(item);
    match.emit({ type: "found", item: item.toJSON(), to: seat.id });
    match.announce(`${GEAR.rarities[item.rarity].name} ${item.title}`, item.rarityInfo.color, seat.id);
  }

  protected finish(match: Match, seat: Seat, won: boolean, headline: string, detail: string): void {
    if (seat.finished) return;
    seat.finished = true;
    match.emit({ type: "finished", won, headline, detail, xp: seat.xp, scrap: seat.scrap, items: seat.items.map((item) => item.toJSON()), to: seat.id });
  }
}

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
