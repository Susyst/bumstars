/** The game's numbers, from the JSON files in shared/data, with their types. */
import cubesFile from "../data/cubes.json";
import gearFile from "../data/gear.json";
import looksFile from "../data/looks.json";
import paintsFile from "../data/paints.json";
import placesFile from "../data/places.json";
import robotsFile from "../data/robots.json";
import skillsFile from "../data/skills.json";
import statsFile from "../data/stats.json";
import twistsFile from "../data/twists.json";
import weaponsFile from "../data/weapons.json";

export type Bonuses = Record<string, number>;

export interface WeaponInfo {
  displayName: string; behaviour: "melee" | "bow"; prop: string; hand?: "l" | "r"; offHandProp?: string;
  stance: string; run?: string; animations: string[]; damage: number; knockback: number; secondsPerAttack: number;
  windup: number; preferredRange: number; reach?: number; arcDegrees?: number;
  projectile?: string; projectileSpeed?: number; gravity?: number; splashRadius?: number;
  wielderHealth?: number; wielderSpeed?: number; super?: string; superName?: string;
}
export interface RobotInfo { displayName: string; model: string; weapon: string; xp: number; maxHealth: number; speed: number; modelScale?: number; superChargePerSecond?: number; super?: string }
export interface CubeInfo { name: string; sides: number; color: string; weight: number; stats: Bonuses; heal?: number; super?: number }
export interface Twist { name: string; note: string; stats?: Bonuses; gravity?: number; cubes?: number }
export interface Place { mode: "pvp" | "raid"; title: string; map: string; blurb: string; fighters?: number; boss?: string; bonusLevel?: number; waves?: Record<string, number>[] }
export interface SkillInfo { name: string; branch: string; row: number; column: number; after?: string; ranks: number; stats: Bonuses; note?: string }
export interface Branch { id: string; name: string; color: string }
export interface GearKind { slot: Slot; name: string; stats: Bonuses; outfit?: string }
export interface Rarity { name: string; color: string; strength: number; extras: number; weight: number; scrap: number }
export const SLOTS = ["weapon", "armor", "boots", "charm"] as const;
export type Slot = (typeof SLOTS)[number];
export interface Paint { color: string; surface: string }

const entries = <T>(file: object): Record<string, T> => {
  const { about: _about, ...rest } = file as Record<string, unknown>;
  return rest as Record<string, T>;
};

export const WEAPONS = weaponsFile as unknown as Record<string, WeaponInfo>;
export const ROBOTS = robotsFile as unknown as Record<string, RobotInfo>;
export const CUBES = entries<CubeInfo>(cubesFile);
export const TWISTS = twistsFile.twists as Twist[];
export const PLACES = entries<Place>(placesFile);
export const STATS = entries<{ label: string; whole?: boolean }>(statsFile);
export const SKILLS = skillsFile.skills as Record<string, SkillInfo>;
export const BRANCHES = skillsFile.branches as Branch[];
export const MAX_LEVEL = skillsFile.max_level;
export const GEAR = gearFile as unknown as { growth: number; upgrade: number; max_upgrade: number; slots: Record<Slot, string>; rarities: Rarity[]; kinds: Record<string, GearKind>; extras: Bonuses };
export const LOOKS = looksFile;
export const PAINTS = paintsFile.paints as Record<string, Paint>;
export interface SurfaceInfo { gloss: number; metal: number; grain: "clouds" | "weave" | "pores"; scale: number; bump: number; dirt: number; outline: number; glow?: number; hollow?: number }
export const SURFACE_INFO = paintsFile.surfaces as Record<string, SurfaceInfo>;
export const SURFACES = Object.keys(SURFACE_INFO);
export const HERO_WEAPONS = Object.keys(GEAR.kinds).filter((id) => GEAR.kinds[id].slot === "weapon");
