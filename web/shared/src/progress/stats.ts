import { type Bonuses, STATS } from "../tables.ts";

const MOST_ARMOR = 0.6;

/** The bonuses of one fighter, added up from gear, skills, cubes and twists. */
export class FighterStats {
  private values: Bonuses = {};

  static sum(parts: Bonuses[]): FighterStats {
    const stats = new FighterStats();
    for (const part of parts) stats.add(part);
    return stats;
  }

  add(bonuses: Bonuses, times = 1): void {
    for (const [stat, amount] of Object.entries(bonuses)) {
      if (!STATS[stat]) throw new Error(`No such stat: ${stat}`);
      this.values[stat] = this.of(stat) + amount * times;
    }
  }

  of(stat: string): number {
    return this.values[stat] ?? 0;
  }

  /** 1 plus the bonus, for multiplying with. */
  factor(stat: string): number {
    return Math.max(1 + this.of(stat), 0.1);
  }

  damageTaken(): number {
    return 1 - Math.min(this.of("armor"), MOST_ARMOR);
  }

  copy(): FighterStats {
    return FighterStats.sum([this.values]);
  }

  all(): Bonuses {
    return { ...this.values };
  }

  static describe(stat: string, amount: number): string {
    const { label, whole } = STATS[stat];
    if (whole) return `+${Math.round(amount)} ${label}`;
    const percent = amount * 100;
    return `${percent >= 0 ? "+" : ""}${percent.toFixed(Math.abs(percent) < 10 ? 1 : 0)}% ${label}`;
  }
}
