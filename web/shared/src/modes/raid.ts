import { BotController, RobotController } from "../fight/controllers.ts";
import type { Fighter } from "../fight/fighter.ts";
import { rivalData, robotData } from "../fight/fighter_data.ts";
import type { Match, Seat } from "../fight/match.ts";
import type { MapSpec } from "../level/map_spec.ts";
import { type Vec3, vec } from "../math.ts";
import { HERO_WEAPONS, type Place } from "../tables.ts";
import { Mode, ROBOTS_TEAM } from "./mode.ts";

const TEAM_SIZE = 3;
const ROBOT_COLOR = "#e0563f";
const BOSS_COLOR = "#ff4d55";
const ALLY_COLORS = ["#7fc85a", "#5aa6f0"];
const ITEM_CHANCE = 0.12;
const CUBE_CHANCE = 0.35;
const WIN_XP = 120;
const REST_SECONDS = 4;
const SPAWN_GAP = 0.35;

/** Co-op: survive waves of rogue robots, then beat the boss. Bots stand in for missing friends. */
export class Raid extends Mode {
  readonly title: string;
  private wave = 0;
  private stillToSpawn = 0;
  private titan?: Fighter;
  private enraged = false;
  private over = false;

  constructor(readonly map: MapSpec, private readonly place: Place) {
    super();
    this.title = place.title;
  }

  begin(match: Match): void {
    const spawns = this.map.points.spawn, seats = [...match.seats.values()];
    seats.forEach((seat, i) => match.spawnSeat(seat, 0, spawns[i % spawns.length]));
    const weapons = match.random.shuffled(HERO_WEAPONS.filter((id) => !seats.some((seat) => seat.hero.worn.weapon.kind === id)));
    for (let i = seats.length; i < TEAM_SIZE; i++) match.spawn(rivalData(weapons[i], this.level(match), match.random), 0, spawns[i], ALLY_COLORS[i - 1] ?? ALLY_COLORS[0], new BotController());
    this.nextWave(match);
  }

  private level(match: Match): number {
    const levels = [...match.seats.values()].map((seat) => seat.hero.level);
    return Math.round(levels.reduce((a, b) => a + b, 0) / Math.max(levels.length, 1)) || 1;
  }

  override boss(): Fighter | undefined { return this.titan; }

  objective(match: Match): string {
    return this.titan ? "Defeat the Titan" : `Wave ${this.wave} of ${this.place.waves!.length}: ${this.robotsLeft(match)} enemies left`;
  }

  override rallyPoint(fighter: Fighter): Vec3 {
    return fighter.match.living(0).find((ally) => ally.owner)?.place ?? vec();
  }

  private robotsLeft(match: Match): number {
    return match.living(ROBOTS_TEAM).length + this.stillToSpawn;
  }

  private nextWave(match: Match): void {
    this.wave += 1;
    match.announce(`WAVE ${this.wave}`, ROBOT_COLOR);
    match.emit({ type: "sound", name: "horn" });
    let wait = 0;
    for (const [id, count] of Object.entries(this.place.waves![this.wave - 1])) {
      for (let i = 0; i < count; i++) this.spawnLater(match, id, (wait += SPAWN_GAP));
    }
  }

  private spawnLater(match: Match, id: string, seconds: number): void {
    this.stillToSpawn += 1;
    match.after(seconds, () => {
      this.stillToSpawn -= 1;
      if (!this.over) this.spawnRobot(match, id, ROBOT_COLOR);
    });
  }

  private spawnRobot(match: Match, id: string, color: string): Fighter {
    const at = match.random.pick(this.map.points.robots), spread = () => match.random.between(-1.5, 1.5);
    match.emit({ type: "dust", at, size: 1.4 });
    return match.spawn(robotData(id, this.level(match) + (this.place.bonusLevel ?? 0)), ROBOTS_TEAM, vec(at.x + spread(), at.y, at.z + spread()), color, new RobotController());
  }

  /** Second phase: at half health the boss speeds up and calls for help. */
  override step(match: Match): void {
    if (!this.titan?.alive || this.enraged || this.titan.healthShare >= 0.5) return;
    this.enraged = true;
    this.titan.body.boost = 1.4;
    this.titan.body.boostLeft = Infinity;
    match.announce("THE TITAN IS OVERHEATING", BOSS_COLOR);
    for (let i = 0; i < 4; i++) this.spawnLater(match, "scrapper", (i + 1) * SPAWN_GAP);
  }

  fighterDied(match: Match, victim: Fighter): void {
    if (this.over) return;
    if (victim.team === ROBOTS_TEAM) this.robotDied(match, victim);
    else if (victim.owner) {
      this.finish(match, match.seats.get(victim.owner)!, false, "YOU FELL", this.titan ? "The Titan still stands" : `Wave ${this.wave}`);
      if ([...match.seats.values()].every((seat) => seat.finished)) this.over = true;
    }
  }

  private robotDied(match: Match, victim: Fighter): void {
    const players = [...match.seats.values()].filter((seat) => !seat.finished);
    for (const seat of players) this.earn(match, seat, victim.data.xp, 1);
    if (victim === this.titan) {
      this.win(match, players);
      return;
    }
    match.after(3, () => match.remove(victim));
    if (match.random.chance(CUBE_CHANCE)) match.dropCube(victim.place);
    for (const seat of players) if (match.random.chance(ITEM_CHANCE)) match.dropLoot(vec(victim.place.x + 1.2, victim.place.y, victim.place.z), seat.hero.rollItem(match.random), seat.id);
    if (this.robotsLeft(match) === 0 && !this.titan) this.rest(match);
  }

  private win(match: Match, players: Seat[]): void {
    this.over = true;
    for (const seat of players) {
      this.earn(match, seat, WIN_XP, 25);
      this.giveItem(match, seat, seat.hero.rollItem(match.random, 1));
      this.finish(match, seat, true, "TITAN DEFEATED", `${seat.fighter!.kills} knockouts`);
    }
  }

  private rest(match: Match): void {
    match.announce("WAVE CLEARED", "#ffd23f");
    for (const fighter of match.living(0)) fighter.heal(fighter.maxHealth * 0.35);
    match.after(REST_SECONDS, () => {
      if (this.over) return;
      if (this.wave < this.place.waves!.length) this.nextWave(match);
      else {
        match.announce("THE TITAN IS HERE", BOSS_COLOR);
        match.emit({ type: "sound", name: "horn" });
        this.titan = this.spawnRobot(match, this.place.boss!, BOSS_COLOR);
      }
    });
  }
}
