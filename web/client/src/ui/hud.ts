import type { PerspectiveCamera } from "three";
import { CUBES, type FighterCard, type Level, type MatchEvent, WEAPONS, type WorldState } from "@bumstars/shared";
import { el, write } from "./dom.ts";
import { Icons } from "./icons.ts";
import { FloatingWords, NameTags } from "./name_tags.ts";
import { Radar } from "./radar.ts";

/** Everything on the screen during play. Reads the game and never changes it. */
export class Hud {
  readonly root = el(".hud");
  private readonly tags = new NameTags();
  private readonly words = new FloatingWords();
  private readonly radar: Radar;
  private readonly crosshair = el(".crosshair");
  private readonly name = el("div");
  private readonly health = el("i");
  private readonly late = el("i.late");
  private readonly healthText = el("b");
  private readonly xp = el("i");
  private readonly cubes = el(".cubes");
  private readonly superDial = el(".dial.super");
  private readonly dodgeDial = el(".dial.dodge", {}, "↯");
  private readonly superName = el("div");
  private readonly clock = el(".clock");
  private readonly goal = el(".goal");
  private readonly bossName = el("div");
  private readonly bossHealth = el("i");
  private readonly boss = el(".boss", {}, this.bossName, el(".meter", {}, this.bossHealth));
  private readonly announce = el(".announce");
  private readonly feed = el(".feed");
  private readonly prompt = el(".prompt");
  private readonly pain = el(".hurt");
  private readonly keys: HTMLElement;
  private carried = "";

  constructor(private readonly level: Level, private readonly cards: Map<number, FighterCard>) {
    this.radar = new Radar(level);
    this.keys = el(".keys", { innerHTML: "<b>WASD</b> move &nbsp; <b>Space</b> jump &nbsp; <b>Shift</b> dodge<br><b>Click</b> attack &nbsp; <b>Right click</b> super &nbsp; <b>Esc</b> menu<br><b>Tab</b> gear &nbsp; <b>K</b> skills &nbsp; <b>L</b> looks" });
    this.root.append(this.pain, this.tags.root, this.words.root, this.crosshair, el(".top", {}, this.clock, this.goal, this.boss), this.radar.root, this.feed, this.announce, this.prompt, this.keys,
      el(".me", {}, this.cubes, el(".name", {}, this.name), el(".meter", {}, this.late, this.health, this.healthText), el(".meter.xp", {}, this.xp)),
      el(".skills", {}, el("div", {}, this.dodgeDial, "Shift"), el("div", {}, this.superDial, this.superName)));
  }

  update(state: WorldState, events: MatchEvent[], camera: PerspectiveCamera, yaw: number, seconds: number): void {
    const { me } = state, fighter = state.fighters.find((one) => one.id === me.fighterId);
    for (const event of events) this.handle(event, me.fighterId);
    this.tags.update(state, this.cards, camera, this.level);
    this.words.update(camera, seconds);
    this.radar.update(state, this.cards, yaw);
    write(this.clock, state.clock || state.title);
    write(this.goal, me.objective);
    this.keys.hidden = state.place !== "hub";
    this.prompt.hidden = !me.station;
    if (me.station && this.prompt.textContent !== `E${me.station.prompt}`) this.prompt.replaceChildren(el("b", {}, "E"), me.station.prompt);
    this.showBoss(state);
    if (!fighter) return;
    const share = fighter.health / fighter.maxHealth, card = this.cards.get(me.fighterId);
    this.health.style.transform = this.late.style.transform = `scaleX(${share.toFixed(3)})`;
    write(this.healthText, `${Math.min(Math.ceil(fighter.health), Math.round(fighter.maxHealth))} / ${Math.round(fighter.maxHealth)}`);
    this.xp.style.transform = `scaleX(${Math.min(me.xp / me.xpNeeded, 1).toFixed(3)})`;
    if (this.name.dataset.key !== `${card?.name}${me.level}`) {
      this.name.dataset.key = `${card?.name}${me.level}`;
      this.name.replaceChildren(el("span.level", {}, me.level), card?.name ?? "");
    }
    this.showDial(this.superDial, me.superShare, me.superShare >= 1 ? "Q" : `${Math.floor(me.superShare * 100)}`);
    this.showDial(this.dodgeDial, Math.min(Math.max(me.dodgeShare, 0), 1), "↯");
    if (card) write(this.superName, WEAPONS[card.weapon].superName ?? "");
    this.showCubes(fighter.cubes);
  }

  private showDial(dial: HTMLElement, share: number, text: string): void {
    dial.style.setProperty("--share", share.toFixed(3));
    dial.classList.toggle("ready", share >= 1 && dial === this.superDial);
    write(dial, text);
  }

  private showCubes(cubes: Record<string, number>): void {
    const carried = JSON.stringify(cubes);
    if (carried === this.carried) return;
    this.carried = carried;
    this.cubes.replaceChildren(...Object.keys(CUBES).filter((kind) => cubes[kind]).map((kind) => el(".cube", { title: CUBES[kind].name }, el("i", { style: { backgroundImage: Icons.cube(kind) } }), cubes[kind])));
  }

  private showBoss(state: WorldState): void {
    const boss = state.fighters.find((fighter) => fighter.id === state.boss);
    this.boss.hidden = !boss;
    if (!boss) return;
    write(this.bossName, this.cards.get(boss.id)?.name ?? "");
    this.bossHealth.style.transform = `scaleX(${(boss.health / boss.maxHealth).toFixed(3)})`;
  }

  private handle(event: MatchEvent, me: number): void {
    switch (event.type) {
      case "hurt":
        if (event.by === me && event.id !== me) {
          this.words.add(event.at, String(event.amount), event.crit ? "#ffd23f" : "#ffffff", event.crit ? 1.5 : 1);
          this.restart(this.crosshair, "hit");
        } else if (event.id === me) {
          this.words.add(event.at, String(event.amount), "#ff6a6f", 0.9);
          this.pain.style.opacity = "0.75";
          setTimeout(() => { this.pain.style.opacity = "0"; }, 90);
        }
        return;
      case "words": return this.words.add(event.at, event.text, event.color, 1.2);
      case "cube": if (event.id === me) this.words.add(event.at, `+${CUBES[event.kind].name}`, CUBES[event.kind].color, 1.1); return;
      case "announce": return this.shout(event.text, event.color);
      case "earned": return this.tell(`+${event.xp} XP   +${event.scrap} scrap`, "#ffd23f");
      case "levelUp": return this.shout(`LEVEL ${event.level}!  +1 skill point`, "#ffd23f");
      case "died": return this.knockout(event, me);
    }
  }

  private knockout({ id, by }: { id: number; by?: number }, me: number): void {
    const victim = this.cards.get(id), killer = by === undefined ? undefined : this.cards.get(by);
    if (!victim || victim.model) return;
    this.tell(killer ? `${killer.name} knocked out ${victim.name}` : `${victim.name} is out`, by === me ? "#45d98a" : "#f4f8ff");
  }

  private tell(text: string, color: string): void {
    const line = el("div", { style: { color } }, text);
    line.onanimationend = () => line.remove();
    this.feed.append(line);
    while (this.feed.children.length > 4) this.feed.firstChild!.remove();
  }

  private shout(text: string, color: string): void {
    this.announce.style.color = color;
    write(this.announce, text);
    this.restart(this.announce, "show");
  }

  private restart(thing: HTMLElement, name: string): void {
    thing.classList.remove(name);
    void thing.offsetWidth;
    thing.classList.add(name);
  }
}
