import type { Random } from "../math.ts";
import { type Bonuses, GEAR, type GearKind, type Rarity, type Slot } from "../tables.ts";

export interface SavedItem { kind: string; rarity: number; level: number; upgrades: number; extras: Bonuses }

/** One weapon, armor, pair of boots or accessory that a player owns. shared/data/gear.json lists the kinds. */
export class GearItem {
  constructor(readonly kind: string, readonly rarity = 0, readonly level = 1, public upgrades = 0, readonly extras: Bonuses = {}) {}

  static create(kind: string, level: number, rarity: number, random: Random): GearItem {
    const names = random.shuffled(Object.keys(GEAR.extras)).slice(0, GEAR.rarities[rarity].extras);
    const extras = Object.fromEntries(names.map((stat) => [stat, Math.round(GEAR.extras[stat] * random.between(0.8, 1.4) * 1000) / 1000]));
    return new GearItem(kind, rarity, level, 0, extras);
  }

  /** luck makes the better rarities more likely, atLeast rules out the lower ones. */
  static roll(level: number, random: Random, luck = 0, atLeast = 0): GearItem {
    const chances: Record<string, number> = {};
    GEAR.rarities.forEach((rarity, i) => { if (i >= atLeast) chances[i] = rarity.weight * (i > 0 ? 1 + luck : 1); });
    return GearItem.create(random.pick(Object.keys(GEAR.kinds)), level, Number(random.weighted(chances)), random);
  }

  get info(): GearKind { return GEAR.kinds[this.kind]; }
  get rarityInfo(): Rarity { return GEAR.rarities[this.rarity]; }
  get slot(): Slot { return this.info.slot; }
  get title(): string { return this.info.name + (this.upgrades ? ` +${this.upgrades}` : ""); }
  get canUpgrade(): boolean { return this.upgrades < GEAR.max_upgrade; }
  get upgradeCost(): number { return Math.round((10 + this.rarity * 8) * (1 + this.upgrades * 0.6)); }
  get scrapValue(): number { return this.rarityInfo.scrap + this.level + this.upgrades * 5; }

  /** One number to compare items by. */
  get power(): number {
    return Math.round(10 * this.rarityInfo.strength * (1 + (this.level - 1) * 0.1 + this.upgrades * GEAR.upgrade) * (1 + Object.keys(this.extras).length * 0.15));
  }

  stats(): Bonuses {
    const grown = 1 + (this.level - 1) * GEAR.growth + this.upgrades * GEAR.upgrade;
    const result: Bonuses = {};
    for (const [stat, amount] of Object.entries(this.info.stats)) result[stat] = amount * this.rarityInfo.strength * grown;
    for (const [stat, amount] of Object.entries(this.extras)) result[stat] = (result[stat] ?? 0) + amount * grown;
    return result;
  }

  toJSON(): SavedItem {
    return { kind: this.kind, rarity: this.rarity, level: this.level, upgrades: this.upgrades, extras: this.extras };
  }

  /** Returns undefined when the save holds something that doesn't exist. */
  static load(saved: Partial<SavedItem> | undefined): GearItem | undefined {
    if (!saved?.kind || !GEAR.kinds[saved.kind]) return undefined;
    const whole = (value: unknown, low: number, high: number) => Math.min(Math.max(Math.floor(Number(value) || 0), low), high);
    const extras = Object.fromEntries(Object.entries(saved.extras ?? {}).filter(([stat]) => GEAR.extras[stat]).map(([stat, amount]) => [stat, Number(amount) || 0]));
    return new GearItem(saved.kind, whole(saved.rarity, 0, GEAR.rarities.length - 1), whole(saved.level, 1, 99), whole(saved.upgrades, 0, GEAR.max_upgrade), extras);
  }
}
