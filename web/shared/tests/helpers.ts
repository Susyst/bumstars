import { HeroProfile, loadNavigation, Match, openPlace, Random, randomLook, Seat, TICK } from "../src/index.ts";

export function hero(weapon = "energy_sword"): HeroProfile {
  return new HeroProfile("tester", "Tester", randomLook(new Random(1)), weapon);
}

export async function open(place: string, seed = 1, seats = [new Seat("me", hero())]): Promise<Match> {
  await loadNavigation();
  const match = new Match(openPlace(place), new Random(seed));
  match.start(seats);
  return match;
}

export function run(match: Match, seconds: number, until: () => boolean = () => false): void {
  for (let time = 0; time < seconds && !until(); time += TICK) match.step();
}
