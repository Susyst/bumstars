import type { GearItem } from "@bumstars/shared";
import { el } from "./dom.ts";
import type { Icons } from "./icons.ts";

/** A square picture of an item in the colour of its rarity, with its power. */
export function itemTile(item: GearItem, icons: Icons, { chosen = false, better = false, onclick }: { chosen?: boolean; better?: boolean; onclick?: () => void } = {}): HTMLElement {
  return el(`button.item${chosen ? ".on" : ""}` as "button.item", { onclick, title: item.title, ariaLabel: `${item.rarityInfo.name} ${item.title}, power ${item.power}`, style: { "--rarity": item.rarityInfo.color } },
    el("i", { style: { backgroundImage: icons.gear(item.kind) } }), better && el("em", {}, "▲"), el("b", {}, item.power));
}
