import type { HeroAction, HeroProfile } from "@bumstars/shared";
import { el, put } from "./dom.ts";
import { GearTab } from "./gear_tab.ts";
import type { Icons } from "./icons.ts";
import { LookEditor } from "./look_editor.ts";
import { SkillTab } from "./skill_tab.ts";
import type { Studio } from "./studio.ts";

export type Tab = "gear" | "skills" | "look";
const TABS: [Tab, string][] = [["gear", "Gear"], ["skills", "Skills"], ["look", "Look"]];

/** Gear, skills and looks of your character, opened in the hub. */
export class HeroMenu {
  readonly root = el(".hero-menu");
  private readonly gear: GearTab;
  private readonly skills: SkillTab;
  onClose: () => void = () => {};

  constructor(private readonly hero: () => HeroProfile, private readonly icons: Icons, private readonly studio: Studio, private readonly act: (action: HeroAction) => void, private tab: Tab = "gear") {
    const change = (action: HeroAction) => { this.act(action); this.refresh(); };
    this.gear = new GearTab(hero, icons, change);
    this.gear.onRefresh = () => this.refresh();
    this.skills = new SkillTab(hero, change);
    this.refresh();
  }

  open(tab: Tab): void {
    this.tab = tab;
    this.refresh();
  }

  refresh(): void {
    const hero = this.hero(), points = hero.skillPoints, scrolled = this.root.querySelector(".right .scroll")?.scrollTop ?? 0;
    this.studio.show(hero.look, hero.worn.weapon.kind);
    this.studio.shift = this.tab === "look" ? 0.24 : this.tab === "gear" ? -0.06 : 0;
    this.studio.zoom = this.tab === "look" ? 1.12 : 1;
    put(this.root, el(".panel.bar", {}, el("h3", {}, `${hero.name}  `, el("span.level", {}, `Lv ${hero.level}`), el("span.gold-text", {}, `${hero.scrap} scrap`)),
      ...TABS.map(([id, name]) => el(id === this.tab ? "button.on" : "button", { onclick: () => this.open(id) }, id === "skills" && points > 0 ? `${name} (${points})` : name)), el("button.gold", { onclick: () => this.onClose() }, "Done")),
    ...(this.tab === "gear" ? this.gear.build() : this.tab === "skills" ? this.skills.build() : [this.looks(hero)]));
    const list = this.root.querySelector(".right .scroll");
    if (list) list.scrollTop = scrolled;
  }

  private looks(hero: HeroProfile): HTMLElement {
    const editor = new LookEditor(hero.look, (look) => {
      this.act({ type: "look", look });
      this.studio.show(look, hero.worn.weapon.kind);
    });
    return el(".left", { style: { width: "min(460px, 45vw)" } }, el(".panel.column", {}, el("h2", {}, "WARDROBE"), editor.root, el("button", { onclick: () => editor.shuffle() }, "Surprise me")));
  }
}
