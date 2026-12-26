import { type PerspectiveCamera, Vector3 } from "three";
import { CUBES, type FighterCard, type FighterState, type Level, vec, type WorldState } from "@bumstars/shared";
import { el, write } from "./dom.ts";
import { Icons } from "./icons.ts";

const FAR = 55;
interface Tag { root: HTMLElement; bar: HTMLElement; bag: HTMLElement; carried: string }

/** Names, health and power cubes over everybody's heads. Hidden when a wall is in the way. */
export class NameTags {
  readonly root = el("div");
  private readonly tags = new Map<number, Tag>();
  private readonly seen = new Map<number, boolean>();
  private turn = 0;

  update(state: WorldState, cards: Map<number, FighterCard>, camera: PerspectiveCamera, level: Level): void {
    this.turn += 1;
    const present = new Set<number>(), spot = new Vector3(), mine = cards.get(state.me.fighterId)?.team;
    for (const fighter of state.fighters) {
      const card = cards.get(fighter.id);
      if (!card || fighter.id === state.me.fighterId || fighter.health <= 0) continue;
      spot.set(fighter.place.x, fighter.place.y + 2.55 * card.scale, fighter.place.z);
      const far = spot.distanceTo(camera.position);
      // Looking through walls is slow to check, so each fighter gets a turn every few frames.
      if ((fighter.id + this.turn) % 8 === 0 || !this.seen.has(fighter.id)) this.seen.set(fighter.id, level.canSee(vec(camera.position.x, camera.position.y, camera.position.z), vec(spot.x, spot.y - 0.5, spot.z)));
      spot.project(camera);
      if (far > FAR || spot.z > 1 || Math.abs(spot.x) > 1.1 || Math.abs(spot.y) > 1.1 || !this.seen.get(fighter.id)) continue;
      present.add(fighter.id);
      this.place(this.tagOf(fighter, card, card.team === mine), fighter, spot, far);
    }
    for (const [id, tag] of this.tags) {
      if (present.has(id)) continue;
      tag.root.remove();
      this.tags.delete(id);
    }
  }

  private tagOf(fighter: FighterState, card: FighterCard, friend: boolean): Tag {
    let tag = this.tags.get(fighter.id);
    if (!tag) {
      const bar = el("i", { style: { background: friend ? "#45d98a" : "#ff5a5f" } }), bag = el(".bag");
      tag = { root: el(".tag", {}, bag, `${card.name}  `, el("span.gold-text", {}, card.level), el(".bar", {}, bar)), bar, bag, carried: "" };
      this.tags.set(fighter.id, tag);
      this.root.append(tag.root);
    }
    return tag;
  }

  private place(tag: Tag, fighter: FighterState, spot: Vector3, far: number): void {
    const size = Math.min(1.15, Math.max(0.6, 15 / far));
    tag.root.style.transform = `translate(${((spot.x + 1) / 2) * innerWidth}px, ${((1 - spot.y) / 2) * innerHeight}px) translateY(-100%) scale(${size.toFixed(3)})`;
    tag.bar.style.transform = `scaleX(${(fighter.health / fighter.maxHealth).toFixed(3)})`;
    const carried = JSON.stringify(fighter.cubes);
    if (carried === tag.carried) return;
    tag.carried = carried;
    tag.bag.replaceChildren(...Object.keys(CUBES).filter((kind) => fighter.cubes[kind]).map((kind) => el("span", {}, el("i", { style: { backgroundImage: Icons.cube(kind) } }), fighter.cubes[kind])));
  }
}

/** Damage numbers and words that rise from where they happened. */
export class FloatingWords {
  readonly root = el("div");
  private readonly words: { root: HTMLElement; at: Vector3; age: number; size: number }[] = [];

  add(at: { x: number; y: number; z: number }, text: string, color: string, size = 1): void {
    const root = el(".float", { style: { color } });
    write(root, text);
    this.root.append(root);
    this.words.push({ root, at: new Vector3(at.x + Math.random() - 0.5, at.y + 0.7, at.z + Math.random() - 0.5), age: 0, size });
  }

  update(camera: PerspectiveCamera, seconds: number): void {
    const spot = new Vector3();
    for (const word of [...this.words]) {
      word.age += seconds;
      if (word.age > 0.85) {
        word.root.remove();
        this.words.splice(this.words.indexOf(word), 1);
        continue;
      }
      spot.copy(word.at).y += 1.3 * (1 - (1 - word.age / 0.85) ** 3);
      spot.project(camera);
      const grow = Math.min(1, word.age * 9) * word.size;
      word.root.style.opacity = spot.z > 1 ? "0" : String(Math.min(1, (0.85 - word.age) * 5));
      word.root.style.transform = `translate(${((spot.x + 1) / 2) * innerWidth}px, ${((1 - spot.y) / 2) * innerHeight}px) translate(-50%, -50%) scale(${grow.toFixed(2)})`;
    }
  }
}
