import { GEAR, type HeroProfile } from "@bumstars/shared";
import { el, put } from "./dom.ts";
import type { Icons } from "./icons.ts";
import type { Studio } from "./studio.ts";

export const HERO_SLOTS = 4;

/** The first screen: pick one of your characters or make a new one. */
export class TitleScreen {
  readonly root = el(".title-screen");
  private shown = 0;
  private sure = false;
  onPlay: (hero: HeroProfile) => void = () => {};
  onNew: () => void = () => {};
  onDelete: (hero: HeroProfile) => Promise<void> = async () => {};

  constructor(private heroes: HeroProfile[], private readonly icons: Icons, private readonly studio: Studio, private readonly note: string) {
    studio.shift = 0.32;
    studio.zoom = 1;
    this.refresh();
  }

  private refresh(): void {
    const hero = this.heroes[this.shown];
    if (hero) this.studio.show(hero.look, hero.worn.weapon.kind);
    put(this.root,
      el(".menu.column", {}, el("h1.logo", { style: { marginBottom: "18px" } }, "BUMSTARS"),
        ...this.heroes.map((one, i) => this.card(one, i)),
        this.heroes.length < HERO_SLOTS && el("button.green", { onclick: () => this.onNew() }, "+ New character"),
        hero && el(".row", {}, el("button.gold.big", { onclick: () => this.onPlay(hero) }, "PLAY"), el(this.sure ? "button.red" : "button", { onclick: () => void this.remove(hero) }, this.sure ? "Really delete?" : "Delete"))),
      el(".corner.dim", {}, this.note));
  }

  private card(hero: HeroProfile, index: number): HTMLElement {
    return el(`button.hero-card${index === this.shown ? ".on" : ""}` as "button.on", { onclick: () => { this.shown = index; this.sure = false; this.refresh(); } },
      el("i", { style: { backgroundImage: this.icons.gear(hero.worn.weapon.kind) } }), el("div", {}, hero.name, el("span", {}, GEAR.kinds[hero.worn.weapon.kind].name)), el("div", {}, `Lv ${hero.level}`));
  }

  /** Deleting takes two presses, because it can't be undone. */
  private async remove(hero: HeroProfile): Promise<void> {
    if (this.sure) {
      await this.onDelete(hero);
      this.heroes = this.heroes.filter((one) => one !== hero);
      this.shown = 0;
      if (this.heroes.length === 0) return this.onNew();
    }
    this.sure = !this.sure;
    this.refresh();
  }
}
