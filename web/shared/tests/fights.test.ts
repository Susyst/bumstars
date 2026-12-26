import { describe, expect, it } from "vitest";
import { BotController, CUBES, flatDistance, HERO_WEAPONS, idle, IdleController, PLACES, rivalData, Random, vec } from "../src/index.ts";
import { hero, open, run } from "./helpers.ts";
import { Seat } from "../src/index.ts";

/** Two fighters face to face on an empty hub plaza where hurting is allowed. */
async function duel(weapon: string, apart: number) {
  const match = await open("hub", 1, []);
  for (const other of [...match.fighters.values()]) match.remove(other);
  match.mode.canHurt = (a, b) => a !== b;
  match.mode.fighterDied = () => {};
  const attacker = match.spawn(rivalData(weapon, 1, new Random(1)), 1, vec(0, 0.5, 0), "#fff", new IdleController());
  const victim = match.spawn(rivalData("energy_sword", 1, new Random(1)), 2, vec(0, 0.5, apart), "#fff", new IdleController());
  attacker.controller = { think: (_f, command) => { Object.assign(command, idle(), { attack: true, aim: victim.chest }); } };
  return { match, attacker, victim };
}

describe.each(HERO_WEAPONS)("%s", (weapon) => {
  it("hurts what it reaches and fires its super", async () => {
    const { match, attacker, victim } = await duel(weapon, 2.2);
    run(match, 1.5);
    expect(victim.health).toBeLessThan(victim.maxHealth);
    attacker.super!.addCharge(100);
    const before = victim.health;
    attacker.controller = { think: (_f, command) => { Object.assign(command, idle(), { super: true, aim: victim.chest }); } };
    run(match, 2.2);
    expect(victim.health).toBeLessThan(before);
  });
});

describe("rules", () => {
  it("jumps over gaps, dodges hits and falls to its death at the docks", async () => {
    const match = await open("docks");
    const me = match.seats.get("me")!.fighter!;
    me.controller = new IdleController();
    me.body.dodgeLeft = 1;
    expect(me.takeHit({ damage: 10, at: me.chest, push: vec() })).toBe(false);
    me.body.place = vec(30, 0, 40);
    run(match, 3, () => !me.alive);
    expect(me.alive).toBe(false);
  });

  it("makes every kind of cube do something", async () => {
    const { attacker } = await duel("energy_sword", 5);
    for (const kind of Object.keys(CUBES)) {
      const before = JSON.stringify([attacker.stats.all(), attacker.maxHealth]);
      attacker.collectCube(kind);
      expect(JSON.stringify([attacker.stats.all(), attacker.maxHealth])).not.toBe(before);
    }
    expect(attacker.cubeCount).toBe(Object.keys(CUBES).length);
  });

  it("burns people who stand in lava", async () => {
    const match = await open("volcano");
    const me = match.seats.get("me")!.fighter!;
    me.controller = new IdleController();
    me.body.place = vec(0, -1.5, -20);
    run(match, 2);
    expect(me.health).toBeLessThan(me.maxHealth);
  });

  it("gives XP and levels in the training yard", async () => {
    const seat = new Seat("me", hero("great_axe"));
    const match = await open("hub", 5, [seat]);
    seat.fighter!.body.place = vec(0, 0.2, 45);
    const bot = new BotController();
    run(match, 150, () => {
      if (seat.fighter!.controller !== bot) {
        seat.fighter!.controller = bot;
        seat.fighter!.body.place = vec(0, 0.2, 45);
      }
      return seat.hero.level > 1;
    });
    expect(seat.hero.level).toBeGreaterThan(1);
    expect(seat.hero.scrap).toBeGreaterThan(0);
  });
});

describe.each(Object.keys(PLACES))("a whole game of %s", (place) => {
  it("comes to an end and pays out", async () => {
    const seat = new Seat("me", hero());
    const match = await open(place, 7, [seat]);
    seat.fighter!.controller = new BotController();
    let farthest = 0;
    const moved = new Map([...match.fighters.values()].map((f) => [f, { ...f.place }]));
    run(match, 400, () => {
      for (const [fighter, start] of moved) farthest = Math.max(farthest, flatDistance(fighter.place, start));
      return seat.finished && match.living().length < 2 || (PLACES[place].mode === "raid" && seat.finished);
    });
    expect(seat.finished).toBe(true);
    expect(seat.xp).toBeGreaterThan(0);
    expect(farthest).toBeGreaterThan(15);
    console.log(place, Math.round(match.time), "s, xp", seat.xp, "kills", seat.fighter!.kills);
  });
});
