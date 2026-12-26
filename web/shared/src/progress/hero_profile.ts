import type { Random } from "../math.ts";
import { MAX_LEVEL, SKILLS, type Slot } from "../tables.ts";
import { GearItem, type SavedItem } from "./gear_item.ts";
import { cleanLook, type Look } from "./look.ts";
import { SkillTree } from "./skill_tree.ts";
import { FighterStats } from "./stats.ts";

export const BACKPACK_SIZE = 40;
export const RESET_COST = 25;
export const LONGEST_NAME = 16;

export interface SavedHero {
  id: string; name: string; look: Look; level: number; xp: number; scrap: number;
  skills: Record<string, number>; backpack: SavedItem[]; worn: Partial<Record<Slot, SavedItem>>;
}

/** A character that a player made: name, look, level, gear and skills. This is what gets saved. */
export class HeroProfile {
  level = 1;
  xp = 0;
  scrap = 0;
  skills = new SkillTree();
  backpack: GearItem[] = [];
  worn: Partial<Record<Slot, GearItem>> & { weapon: GearItem };
  /** Called after every change, so that whoever shows or saves the hero can follow along. */
  onChange: () => void = () => {};
  onLevelUp: (level: number) => void = () => {};

  constructor(readonly id: string, public name: string, public look: Look, weapon: string) {
    this.worn = { weapon: new GearItem(weapon), armor: new GearItem(look.outfit), boots: new GearItem("sprint_boots") };
  }

  // --- Levels ---

  get xpNeeded(): number { return 40 + this.level * 35; }
  get skillPoints(): number { return this.level - 1 - this.skills.spent(); }

  gainXp(amount: number): void {
    if (this.level >= MAX_LEVEL) return;
    this.xp += Math.round(amount * this.stats().factor("xp"));
    while (this.xp >= this.xpNeeded && this.level < MAX_LEVEL) {
      this.xp -= this.xpNeeded;
      this.level += 1;
      this.onLevelUp(this.level);
    }
    if (this.level >= MAX_LEVEL) this.xp = 0;
    this.onChange();
  }

  learn(skill: string): boolean {
    if (this.skillPoints <= 0 || !SKILLS[skill] || !this.skills.canGrow(skill)) return false;
    this.skills.grow(skill);
    this.onChange();
    return true;
  }

  resetSkills(): boolean {
    if (this.scrap < RESET_COST || this.skills.spent() === 0) return false;
    this.scrap -= RESET_COST;
    this.skills = new SkillTree();
    this.onChange();
    return true;
  }

  // --- Gear ---

  /** A full backpack turns the new item into scrap. */
  collect(item: GearItem): void {
    if (this.backpack.length >= BACKPACK_SIZE) this.scrap += item.scrapValue;
    else this.backpack.unshift(item);
    this.onChange();
  }

  collectScrap(amount: number): void {
    this.scrap += amount;
    this.onChange();
  }

  /** New armor changes the outfit, but any outfit can be worn over it later. */
  wear(item: GearItem): void {
    const spot = this.backpack.indexOf(item);
    if (spot < 0) return;
    const before = this.worn[item.slot];
    this.backpack.splice(spot, 1, ...(before ? [before] : []));
    this.worn[item.slot] = item;
    if (item.info.outfit) this.look = { ...this.look, outfit: item.info.outfit };
    this.onChange();
  }

  salvage(item: GearItem): void {
    const spot = this.backpack.indexOf(item);
    if (spot < 0) return;
    this.backpack.splice(spot, 1);
    this.scrap += item.scrapValue;
    this.onChange();
  }

  upgrade(item: GearItem): boolean {
    if (!item.canUpgrade || this.scrap < item.upgradeCost) return false;
    this.scrap -= item.upgradeCost;
    item.upgrades += 1;
    this.onChange();
    return true;
  }

  rollItem(random: Random, atLeast = 0): GearItem {
    return GearItem.roll(this.level, random, this.stats().of("luck"), atLeast);
  }

  stats(): FighterStats {
    return FighterStats.sum([...Object.values(this.worn).map((item) => item.stats()), this.skills.stats()]);
  }

  // --- Saving ---

  toJSON(): SavedHero {
    return {
      id: this.id, name: this.name, look: this.look, level: this.level, xp: this.xp, scrap: this.scrap, skills: this.skills.ranks,
      backpack: this.backpack.map((item) => item.toJSON()),
      worn: Object.fromEntries(Object.entries(this.worn).map(([slot, item]) => [slot, item.toJSON()])),
    };
  }

  static load(saved: Partial<SavedHero>): HeroProfile {
    return new HeroProfile(String(saved.id ?? "hero"), cleanName(saved.name), cleanLook(saved.look), "energy_sword").restore(saved);
  }

  /** Takes over everything from a save, except who this is. */
  restore(saved: Partial<SavedHero>): this {
    const number = (value: unknown, low: number, high: number) => Math.min(Math.max(Math.floor(Number(value) || 0), low), high);
    const hero = this;
    hero.look = cleanLook(saved.look);
    hero.worn = { weapon: hero.worn.weapon };
    hero.level = number(saved.level, 1, MAX_LEVEL);
    hero.xp = number(saved.xp, 0, 1e6);
    hero.scrap = number(saved.scrap, 0, 1e9);
    hero.skills = SkillTree.load(saved.skills);
    hero.backpack = (saved.backpack ?? []).slice(0, BACKPACK_SIZE).map((item) => GearItem.load(item)).filter((item) => item !== undefined);
    for (const entry of Object.values(saved.worn ?? {})) {
      const item = GearItem.load(entry);
      if (item) hero.worn[item.slot] = item;
    }
    return hero;
  }
}

export function cleanName(name: unknown): string {
  return String(name ?? "").replace(/[<>&"]/g, "").trim().slice(0, LONGEST_NAME) || "Hero";
}
