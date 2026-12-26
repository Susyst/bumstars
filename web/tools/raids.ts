/** Plays raids with a bot in the player's place. Run: npx tsx tools/raids.ts [raids for each map and level] */
import { BotController, HeroProfile, HERO_WEAPONS, loadNavigation, Match, openPlace, PLACES, Random, randomLook, Seat, TICK } from "../shared/src/index.ts";

await loadNavigation();
const rounds = Number(process.argv[2] ?? 4);
for (const [id, place] of Object.entries(PLACES)) {
  if (place.mode !== "raid") continue;
  for (const level of [1, 6]) {
    const results: string[] = [];
    for (let round = 0; round < rounds; round++) {
      const random = new Random(round * 101 + 7), hero = new HeroProfile("bot", "Bot", randomLook(random), random.pick(HERO_WEAPONS));
      hero.level = level;
      const seat = new Seat("bot", hero), match = new Match(openPlace(id), random);
      match.start([seat]);
      seat.fighter!.controller = new BotController();
      let bossAt = 0;
      while (match.time < 400 && !seat.finished) {
        match.step(TICK);
        if (match.mode.boss(match) && !bossAt) bossAt = match.time;
      }
      const won = match.mode.boss(match)?.alive === false;
      results.push(`${won ? "won" : "lost"} ${Math.round(match.time)}s${bossAt ? ` (boss ${Math.round(match.time - bossAt)}s)` : ""}`);
    }
    console.log(`${id} level ${level}: ${results.join(", ")}`);
  }
}
