import { type Bonuses, SKILLS } from "../tables.ts";
import { FighterStats } from "./stats.ts";

/** The skills one player has learned. shared/data/skills.json describes the tree. */
export class SkillTree {
  constructor(readonly ranks: Record<string, number> = {}) {}

  rank(skill: string): number { return this.ranks[skill] ?? 0; }
  spent(): number { return Object.values(this.ranks).reduce((sum, rank) => sum + rank, 0); }
  isOpen(skill: string): boolean { const before = SKILLS[skill].after; return !before || this.rank(before) > 0; }
  canGrow(skill: string): boolean { return this.isOpen(skill) && this.rank(skill) < SKILLS[skill].ranks; }
  grow(skill: string): void { this.ranks[skill] = this.rank(skill) + 1; }

  stats(): Bonuses {
    const total = new FighterStats();
    for (const [skill, rank] of Object.entries(this.ranks)) total.add(SKILLS[skill].stats, rank);
    return total.all();
  }

  static load(saved: Record<string, number> | undefined): SkillTree {
    const known = Object.entries(saved ?? {}).filter(([skill]) => SKILLS[skill]);
    return new SkillTree(Object.fromEntries(known.map(([skill, rank]) => [skill, Math.min(Math.max(Math.floor(Number(rank) || 0), 0), SKILLS[skill].ranks)])));
  }
}
