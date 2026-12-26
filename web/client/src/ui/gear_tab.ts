import { BACKPACK_SIZE, FighterStats, GEAR, type GearItem, type HeroAction, type HeroProfile, type Slot, WEAPONS } from "@bumstars/shared";
import { el } from "./dom.ts";
import type { Icons } from "./icons.ts";
import { itemTile } from "./item_tile.ts";

const SLOTS = Object.keys(GEAR.slots) as Slot[];

/** What you wear, what you carry, and the workshop: wear, upgrade or turn into scrap. */
export class GearTab {
  private chosen?: GearItem;

  constructor(private readonly hero: () => HeroProfile, private readonly icons: Icons, private readonly act: (action: HeroAction) => void) {}

  build(): HTMLElement[] {
    const hero = this.hero(), all = [...Object.values(hero.worn), ...hero.backpack];
    if (!this.chosen || !all.includes(this.chosen)) this.chosen = hero.worn.weapon;
    return [this.wornPanel(hero), el(".right", {}, this.detail(hero, this.chosen), this.backpack(hero))];
  }

  private pick(item: GearItem): void {
    this.chosen = item;
    this.onRefresh();
  }
  onRefresh: () => void = () => {};

  private wornPanel(hero: HeroProfile): HTMLElement {
    const rows = SLOTS.flatMap((slot) => {
      const item = hero.worn[slot];
      return [item ? itemTile(item, this.icons, { chosen: item === this.chosen, onclick: () => this.pick(item) }) : el(".item.empty"),
        el("div", {}, el("small", {}, GEAR.slots[slot]), el("h3", { style: { color: item?.rarityInfo.color ?? "inherit" } }, item?.title ?? "Nothing yet"), item && el("small", {}, `Level ${item.level}`))];
    });
    const info = WEAPONS[hero.worn.weapon.kind], stats = hero.stats();
    const line = (label: string, value: string) => [el("span", {}, label), el("b", {}, value)];
    return el(".left", {}, el(".panel", {}, el(".worn", {}, ...rows)), el(".panel.scroll", {}, el("h3", { style: { marginBottom: "6px" } }, "Your stats"), el(".stats", {},
      ...line("Health", String(Math.round(info.wielderHealth! * stats.factor("health")))), ...line("Damage", (info.damage * stats.factor("damage")).toFixed(0)), ...line("Speed", (info.wielderSpeed! * stats.factor("speed")).toFixed(1)),
      ...Object.entries(stats.all()).filter(([stat]) => !["health", "damage", "speed"].includes(stat)).flatMap(([stat, amount]) => {
        const [value, ...label] = FighterStats.describe(stat, amount).split(" ");
        return line(label.join(" "), value);
      }))));
  }

  private detail(hero: HeroProfile, item: GearItem): HTMLElement {
    const index = hero.backpack.indexOf(item), isWorn = index < 0, compare = isWorn ? undefined : hero.worn[item.slot];
    const mine = item.stats(), theirs = compare?.stats() ?? {};
    const lines = [...new Set([...Object.keys(mine), ...Object.keys(theirs)])].map((stat) => {
      const gain = (mine[stat] ?? 0) - (theirs[stat] ?? 0);
      return el("div", {}, mine[stat] ? FighterStats.describe(stat, mine[stat]) : el("span.dim", {}, `No ${FighterStats.describe(stat, 0).replace(/^\S+ /, "")}`), compare && Math.abs(gain) > 1e-4 && el(gain > 0 ? "span.better" : "span.worse", {}, `  ${gain > 0 ? "▲" : "▼"}`));
    });
    const cost = item.upgradeCost;
    return el(".panel.detail.column", {}, el("div", {}, el("h2", { style: { color: item.rarityInfo.color } }, item.title), el("div.dim", {}, `${item.rarityInfo.name} ${GEAR.slots[item.slot].toLowerCase()}, level ${item.level}, power ${item.power}`)), el("div", { style: { flex: "1" } }, ...lines),
      el(".row", {}, !isWorn && el("button.gold", { onclick: () => this.act({ type: "wear", index }) }, "Wear"),
        el("button.green", { disabled: !item.canUpgrade || hero.scrap < cost, onclick: () => this.act(isWorn ? { type: "upgradeWorn", slot: item.slot } : { type: "upgrade", index }) }, item.canUpgrade ? `Upgrade (${cost} scrap)` : "Fully upgraded"),
        !isWorn && el("button.red", { onclick: () => this.act({ type: "salvage", index }) }, `Scrap for ${item.scrapValue}`)));
  }

  private backpack(hero: HeroProfile): HTMLElement {
    return el(".panel.column", { style: { flex: "1", minHeight: "0" } }, el(".row", { style: { justifyContent: "space-between" } }, el("h3", {}, `Backpack ${hero.backpack.length}/${BACKPACK_SIZE}`),
      el("button.small", { disabled: !hero.backpack.some((item) => item.rarity === 0), onclick: () => this.act({ type: "salvageAll", rarity: 0 }) }, "Scrap all common")),
    el(".scroll", {}, hero.backpack.length ? el(".items", {}, ...hero.backpack.map((item) => itemTile(item, this.icons, { chosen: item === this.chosen, better: item.power > (hero.worn[item.slot]?.power ?? 0), onclick: () => this.pick(item) }))) : el(".dim", {}, "Win matches, beat raids or smash robots in the training yard to find gear.")));
  }
}
