import type { Random } from "../math.ts";
import type { HeroProfile } from "../progress/hero_profile.ts";
import { type Look, randomLook } from "../progress/look.ts";
import { FighterStats } from "../progress/stats.ts";
import { type Bonuses, LOOKS, ROBOTS, WEAPONS } from "../tables.ts";

/** Everything that makes one fighter different from another. */
export interface FighterData {
  name: string; weapon: string; super?: string; maxHealth: number; speed: number; scale: number;
  superPerSecond: number; xp: number; level: number; stats: FighterStats;
  /** People have a look, robots a model. */
  look?: Look; model?: string;
}

/** What a rival or robot gains for each level above the first. A player with average gear grows about as fast. */
const RIVAL_GROWTH: Bonuses = { damage: 0.035, health: 0.035 };
const ROBOT_GROWTH: Bonuses = { damage: 0.05, health: 0.075 };

function person(name: string, look: Look, weapon: string, stats: FighterStats, level: number): FighterData {
  const info = WEAPONS[weapon];
  return { name, look, weapon, super: info.super, maxHealth: info.wielderHealth!, speed: info.wielderSpeed!, scale: 1, superPerSecond: 2.5, xp: 0, level, stats };
}

export const heroData = (hero: HeroProfile): FighterData => person(hero.name, hero.look, hero.worn.weapon.kind, hero.stats(), hero.level);

export function rivalData(weapon: string, level: number, random: Random): FighterData {
  const stats = new FighterStats();
  stats.add(RIVAL_GROWTH, level - 1);
  return person(random.pick(LOOKS.names), randomLook(random), weapon, stats, level);
}

export function robotData(id: string, level: number): FighterData {
  const robot = ROBOTS[id];
  const stats = new FighterStats();
  stats.add(ROBOT_GROWTH, level - 1);
  return {
    name: robot.displayName, model: robot.model, weapon: robot.weapon, super: robot.super, maxHealth: robot.maxHealth, speed: robot.speed,
    scale: robot.modelScale ?? 1, superPerSecond: robot.superChargePerSecond ?? 2.5, xp: robot.xp, level, stats,
  };
}
