import type { Slot } from "../tables.ts";
import type { HeroProfile } from "./hero_profile.ts";
import { cleanLook, type Look } from "./look.ts";

/** Everything a player can do to a hero in the menus. Plain data, so that a server can check and do it too. */
export type HeroAction =
  | { type: "wear"; index: number }
  | { type: "salvage"; index: number }
  | { type: "salvageAll"; rarity: number }
  | { type: "upgradeWorn"; slot: Slot }
  | { type: "upgrade"; index: number }
  | { type: "learn"; skill: string }
  | { type: "resetSkills" }
  | { type: "look"; look: Look };

/** Returns whether it worked. */
export function performHeroAction(hero: HeroProfile, action: HeroAction): boolean {
  switch (action.type) {
    case "wear": return withItem(hero, action.index, (item) => { hero.wear(item); return true; });
    case "salvage": return withItem(hero, action.index, (item) => { hero.salvage(item); return true; });
    case "salvageAll": {
      const items = hero.backpack.filter((item) => item.rarity <= action.rarity);
      items.forEach((item) => hero.salvage(item));
      return items.length > 0;
    }
    case "upgrade": return withItem(hero, action.index, (item) => hero.upgrade(item));
    case "upgradeWorn": {
      const item = hero.worn[action.slot];
      return item !== undefined && hero.upgrade(item);
    }
    case "learn": return hero.learn(action.skill);
    case "resetSkills": return hero.resetSkills();
    case "look":
      hero.look = cleanLook(action.look);
      hero.onChange();
      return true;
    default: return false;
  }
}

function withItem(hero: HeroProfile, index: number, use: (item: HeroProfile["backpack"][number]) => boolean): boolean {
  const item = hero.backpack[index];
  return item !== undefined && use(item);
}
