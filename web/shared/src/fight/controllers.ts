import { Walker } from "../level/navigation.ts";
import { add, distance, facing, normalized, scale, sub, vec, type Vec3 } from "../math.ts";
import { type Command, idle } from "./command.ts";
import type { Fighter } from "./fighter.ts";
import { type Crate, nearest } from "./things.ts";

/** Decides what a fighter does. Only fills in its command. */
export interface Controller {
  think(fighter: Fighter, command: Command, seconds: number): void;
}

/** Follows the orders that a person sends. Presses are kept until the fighter has used them. */
export class PlayerController implements Controller {
  latest: Command = idle();

  think(_fighter: Fighter, command: Command): void {
    Object.assign(command, this.latest);
    this.latest.jump = this.latest.dodge = this.latest.super = false;
  }

  receive(order: Command): void {
    const { jump, dodge, super: useSuper } = this.latest;
    this.latest = { ...order, jump: order.jump || jump, dodge: order.dodge || dodge, super: order.super || useSuper };
  }
}

export class IdleController implements Controller {
  think(): void {}
}

const SIGHT = 21;
const STRAFE_LOOKAHEAD = 2.5;
const EDGE_FEELER = 1.1;
const DODGE_LOOKAHEAD = 5;
const DECIDE_SECONDS = 0.35;
const AIM_ERROR = 1.3;
/** Share of the time a bot forgets to strike, so that being outnumbered is survivable. */
const HESITATION = 0.35;

/** Plays like a person: collects cubes, breaks crates, fights, dodges and stays out of the storm. */
export class BotController implements Controller {
  private walker?: Walker;
  private enemy?: Fighter;
  private crate?: Crate;
  private goal = vec();
  private decideIn = 0;
  private strafe = 1;
  private hesitates = false;
  private wobble = vec();

  think(fighter: Fighter, command: Command, seconds: number): void {
    this.walker ??= new Walker(fighter.match.navigation);
    this.decideIn -= seconds;
    if (this.decideIn <= 0) this.decide(fighter);
    command.attack = false;
    command.moveX = command.moveZ = 0;
    if (this.enemy?.alive) this.fight(fighter, this.enemy, command, seconds);
    else this.travel(fighter, command, seconds);
    this.avoidStorm(fighter, command, seconds);
    if (this.walker.isStuck && (command.moveX || command.moveZ)) command.jump = true;
    this.leanAwayFromEdges(fighter, command);
  }

  private decide(fighter: Fighter): void {
    const { match, place } = fighter, { random } = match;
    this.decideIn = DECIDE_SECONDS * random.between(0.7, 1.3);
    this.enemy = match.nearestEnemy(fighter, SIGHT);
    this.crate = undefined;
    this.hesitates = random.chance(HESITATION);
    if (random.chance(0.3)) this.strafe *= -1;
    const wobble = () => (random.next() + random.next() - 1) * AIM_ERROR * 1.7;
    this.wobble = vec(wobble(), wobble() * 0.3, wobble());
    const cube = nearest(match.cubes.values(), place, 16);
    if (cube) {
      this.goal = cube.place;
      return;
    }
    this.crate = nearest(match.crates.values(), place, 32);
    if (this.crate) this.goal = this.crate.place;
    else if (!this.enemy) this.goal = match.nearestEnemy(fighter, 1000)?.place ?? match.mode.rallyPoint(fighter);
  }

  private fight(fighter: Fighter, enemy: Fighter, command: Command, seconds: number): void {
    const { match, place, weapon } = fighter, wanted = weapon.info.preferredRange;
    const way = sub(enemy.place, place), far = distance(enemy.place, place), toward = normalized(vec(way.x, 0, way.z));
    const lead = weapon.info.projectileSpeed ? scale(enemy.body.velocity, far / weapon.info.projectileSpeed) : vec();
    command.aim = add(add(enemy.chest, vec(lead.x, 0, lead.z)), scale(this.wobble, Math.min(far / 12, 1)));
    const clear = match.level.canSee(fighter.chest, enemy.chest);
    if (far > wanted || !clear) this.walk(command, fighter, enemy.place, seconds);
    else {
      const back = far < wanted * 0.6 ? 0.7 : 0;
      command.moveX = -toward.z * this.strafe * 0.8 - toward.x * back;
      command.moveZ = toward.x * this.strafe * 0.8 - toward.z * back;
      if (this.leadsIntoTrouble(fighter, command, STRAFE_LOOKAHEAD)) {
        this.strafe *= -1;
        command.moveX = command.moveZ = 0;
      }
    }
    command.attack = clear && !this.hesitates && far < wanted * 1.25;
    if (fighter.super?.isReady && clear && far < Math.max(wanted, 5)) command.super = true;
    if (enemy.weapon.isAttacking && far < 5 && match.random.chance(seconds * 1.1)) command.dodge = !this.leadsIntoTrouble(fighter, command, DODGE_LOOKAHEAD);
  }

  private travel(fighter: Fighter, command: Command, seconds: number): void {
    const far = distance(fighter.place, this.goal);
    if (this.crate?.alive && far < Math.max(Math.min(fighter.weapon.info.preferredRange, 9), 2.6)) {
      command.aim = this.crate.chest;
      command.attack = true;
    } else if (far > 1) {
      this.walk(command, fighter, this.goal, seconds);
      command.aim = add(fighter.chest, scale(vec(command.moveX, 0, command.moveZ), 5));
    }
  }

  private avoidStorm(fighter: Fighter, command: Command, seconds: number): void {
    if (Math.hypot(fighter.place.x, fighter.place.z) > fighter.match.safeRadius - 1.5) this.walk(command, fighter, vec(0, fighter.match.level.surfaceAt(0, 0), 0), seconds);
  }

  /** Lava or a deadly drop, this many metres ahead. */
  private leadsIntoTrouble(fighter: Fighter, command: Command, ahead: number): boolean {
    return this.isDeadly(fighter, fighter.place.x + command.moveX * ahead, fighter.place.z + command.moveZ * ahead);
  }

  private isDeadly(fighter: Fighter, x: number, z: number): boolean {
    const { level } = fighter.match, ground = level.groundAt(x, z, fighter.place.y);
    return ground <= level.spec.fallHeight || (level.poolAt(vec(x, ground, z))?.damage ?? 0) > 0;
  }

  /** Feels in every direction and steps back from drops and lava. */
  private leanAwayFromEdges(fighter: Fighter, command: Command): void {
    if (!fighter.body.onFloor) return;
    const { x, z } = fighter.place;
    for (let i = 0; i < 8; i++) {
      const way = facing((i * Math.PI) / 4);
      if (!this.isDeadly(fighter, x + way.x * EDGE_FEELER, z + way.z * EDGE_FEELER)) continue;
      command.moveX -= way.x * 0.5;
      command.moveZ -= way.z * 0.5;
    }
  }

  private walk(command: Command, fighter: Fighter, goal: Vec3, seconds: number): void {
    const way = this.walker!.directionTo(goal, fighter.place, seconds);
    command.moveX = way.x;
    command.moveZ = way.z;
  }
}

/** Walks at the nearest enemy and swings. Simple on purpose, so heroes can read and dodge it. */
export class RobotController implements Controller {
  private walker?: Walker;
  private target?: Fighter;
  private lookIn = 0;

  think(fighter: Fighter, command: Command, seconds: number): void {
    const { match, place, weapon } = fighter;
    this.walker ??= new Walker(match.navigation);
    this.lookIn -= seconds;
    if (this.lookIn <= 0 || !this.target?.alive) {
      this.lookIn = 0.8;
      this.target = match.nearestEnemy(fighter, 1000);
    }
    command.attack = false;
    command.moveX = command.moveZ = 0;
    const goal = this.target?.place ?? match.mode.rallyPoint(fighter);
    const far = distance(place, goal);
    if (this.target) {
      command.aim = this.target.chest;
      if (far < weapon.info.preferredRange && match.level.canSee(fighter.chest, this.target.chest)) command.attack = true;
      else if (!weapon.isAttacking) this.walk(fighter, command, goal, seconds, 1);
      if (fighter.super?.isReady && far < 7) command.super = true;
    } else if (far > 6) this.walk(fighter, command, goal, seconds, 0.5);
    if (this.walker.isStuck && (command.moveX || command.moveZ)) command.jump = true;
  }

  private walk(fighter: Fighter, command: Command, goal: Vec3, seconds: number, pace: number): void {
    const way = this.walker!.directionTo(goal, fighter.place, seconds);
    command.moveX = way.x * pace;
    command.moveZ = way.z * pace;
  }
}
