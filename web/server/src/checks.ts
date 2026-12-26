import { cleanLook, cleanName, GEAR, HERO_WEAPONS, type HeroAction, type JoinOptions, type Look, PLACES, SKILLS, SLOTS } from "@bumstars/shared";

/** Everything here looks at data that a stranger sent. */
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isSmallNumber = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < 1000;
const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);

export function checkJoin(options: unknown): JoinOptions | undefined {
  if (!isRecord(options) || !isId(options.hero) || typeof options.place !== "string") return undefined;
  return options.place === "hub" || Object.hasOwn(PLACES, options.place) ? { place: options.place, hero: options.hero } : undefined;
}

export function checkHeroId(id: unknown): string | undefined {
  return isId(id) ? id : undefined;
}

export function checkNewHero(body: unknown): { name: string; look: Look; weapon: string } | undefined {
  if (!isRecord(body) || !HERO_WEAPONS.includes(body.weapon as string)) return undefined;
  return { name: cleanName(body.name), look: cleanLook(isRecord(body.look) ? body.look : undefined), weapon: body.weapon as string };
}

/** Copies only the known parts of an action. */
export function checkHeroAction(action: unknown): HeroAction | undefined {
  if (!isRecord(action)) return undefined;
  const { type, index, rarity, slot, skill, look } = action;
  switch (type) {
    case "wear": case "salvage": case "upgrade": return isSmallNumber(index) ? { type, index } : undefined;
    case "salvageAll": return isSmallNumber(rarity) && rarity < GEAR.rarities.length ? { type, rarity } : undefined;
    case "upgradeWorn": return SLOTS.includes(slot as never) ? { type, slot: slot as never } : undefined;
    case "learn": return typeof skill === "string" && Object.hasOwn(SKILLS, skill) ? { type, skill } : undefined;
    case "resetSkills": return { type };
    case "look": return isRecord(look) ? { type, look: cleanLook(look) } : undefined;
    default: return undefined;
  }
}
