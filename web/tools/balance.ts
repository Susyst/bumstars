/** Plays bot matches and scores every weapon: 1 is the average place. Run: npx tsx tools/balance.ts [matches for each map] */
import { BotController, HeroProfile, HERO_WEAPONS, loadNavigation, Match, openPlace, PLACES, Random, randomLook, Seat, TICK } from "../shared/src/index.ts";

await loadNavigation();
const rounds = Number(process.argv[2] ?? 8);
const scores = new Map(HERO_WEAPONS.map((weapon) => [weapon, [] as number[]]));
for (const [id, place] of Object.entries(PLACES)) {
  if (place.mode !== "pvp") continue;
  const lengths: number[] = [];
  let falls = 0;
  for (let round = 0; round < rounds; round++) {
    const random = new Random(round * 101 + 7);
    const seat = new Seat("bot", new HeroProfile("bot", "Bot", randomLook(random), random.pick(HERO_WEAPONS)));
    const match = new Match(openPlace(id), random);
    const died = match.fighterDied.bind(match);
    match.fighterDied = (victim, killer) => {
      if (victim.place.y < match.level.spec.fallHeight) falls += 1;
      scores.get(victim.data.weapon)!.push((place.fighters! - match.living().length - 1) / ((place.fighters! - 1) / 2));
      died(victim, killer);
    };
    match.start([seat]);
    seat.fighter!.controller = new BotController();
    while (match.time < 400 && match.living().length > 1) match.step(TICK);
    for (const winner of match.living()) scores.get(winner.data.weapon)!.push(2);
    lengths.push(Math.round(match.time));
  }
  console.log(`${id}: ${lengths.join(", ")} seconds, ${falls} falls`);
}
for (const [weapon, list] of scores) console.log(weapon.padEnd(16), (list.reduce((a, b) => a + b, 0) / list.length).toFixed(2), `(${list.length} fighters)`);
