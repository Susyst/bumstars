import { describe, expect, it } from "vitest";
import { GEAR, GearItem, HeroProfile, LOOKS, MAX_LEVEL, Random, RESET_COST, SKILLS, WEAPONS } from "../src/index.ts";
import { hero } from "./helpers.ts";

describe("levels and skills", () => {
  it("goes up in level, gives a point for each, and stops at the top", () => {
    const me = hero(), levels: number[] = [];
    me.onLevelUp = (level) => levels.push(level);
    me.gainXp(me.xpNeeded);
    expect([me.level, me.xp, me.skillPoints]).toEqual([2, 0, 1]);
    me.gainXp(1e6);
    expect([me.level, me.skillPoints, levels.length]).toEqual([MAX_LEVEL, MAX_LEVEL - 1, MAX_LEVEL - 1]);
  });

  it("opens skills in order and gives their bonuses", () => {
    const me = hero();
    const before = me.stats().of("damage");
    expect(me.learn("sharp")).toBe(false);
    me.gainXp(2000);
    expect(me.learn("wrecker")).toBe(false);
    expect(me.learn("sharp")).toBe(true);
    expect(me.stats().of("damage")).toBeCloseTo(before + SKILLS.sharp.stats.damage);
    me.scrap = RESET_COST;
    expect(me.resetSkills()).toBe(true);
    expect(me.skills.spent()).toBe(0);
  });

  it("has a tree where every skill can be reached", () => {
    for (const skill of Object.values(SKILLS)) if (skill.after) expect(SKILLS[skill.after].row).toBeLessThan(skill.row);
  });
});

describe("gear", () => {
  it("can be worn, upgraded and turned into scrap", () => {
    const me = hero(), random = new Random(3), bow = GearItem.create("long_bow", 5, 3, random);
    expect(Object.keys(bow.extras)).toHaveLength(3);
    me.collect(bow);
    me.wear(bow);
    expect([me.worn.weapon, me.backpack[0].kind]).toEqual([bow, "energy_sword"]);
    const power = bow.power;
    expect(me.upgrade(bow)).toBe(false);
    me.collectScrap(1000);
    expect(me.upgrade(bow)).toBe(true);
    expect(bow.power).toBeGreaterThan(power);
    const scrap = me.scrap;
    me.salvage(me.backpack[0]);
    expect([me.backpack.length, me.scrap > scrap]).toEqual([0, true]);
  });

  it("only names things that exist", () => {
    for (const [id, kind] of Object.entries(GEAR.kinds)) {
      if (kind.slot === "weapon") expect(WEAPONS[id].wielderHealth, id).toBeGreaterThan(0);
      if (kind.outfit) expect(LOOKS.outfits).toContain(kind.outfit);
      expect(Object.keys(new GearItem(id).stats()).length).toBeGreaterThan(0);
    }
  });
});

describe("saves", () => {
  it("come back the same", () => {
    const me = hero("swift_bow");
    me.gainXp(5000);
    me.learn("light");
    me.collect(GearItem.roll(4, new Random(2), 0, 2));
    expect(HeroProfile.load(JSON.parse(JSON.stringify(me))).toJSON()).toEqual(me.toJSON());
  });

  it("survive nonsense", () => {
    const me = HeroProfile.load({ name: "<b>x</b>", level: 999, look: { outfit: "nope" } as never, backpack: [{ kind: "nuke" } as never], skills: { cheat: 9 } });
    expect([me.level, me.name, me.backpack.length, me.skills.spent()]).toEqual([MAX_LEVEL, "bx/b", 0, 0]);
  });
});
