import { GearItem, type MatchEvent } from "@bumstars/shared";
import type { Quality } from "../render/renderer.ts";
import { el } from "./dom.ts";
import type { Icons } from "./icons.ts";
import { itemTile } from "./item_tile.ts";

export interface Settings { effects: number; music: number; mouse: number; quality: Quality }

/** How a match went and what it earned you. */
export function resultsWindow(result: Extract<MatchEvent, { type: "finished" }>, icons: Icons, { onHub, onAgain, onWatch }: { onHub: () => void; onAgain: () => void; onWatch?: () => void }): HTMLElement {
  const items = result.items.map((saved) => GearItem.load(saved)!);
  return el(".middle", {}, el(".panel", {}, el("h1", { style: { color: result.won ? "var(--gold)" : "#dfe6ff" } }, result.headline), el("div", {}, result.detail), el(".rewards", {}, el("span.gold-text", {}, `+${result.xp} XP`), el("span", {}, `+${result.scrap} scrap`)),
    items.length > 0 && el(".found", {}, ...items.map((item) => el("div", {}, itemTile(item, icons), item.title))),
    el(".row", {}, el("button.big", { onclick: onHub }, "To the city"), el("button.gold.big", { onclick: onAgain }, "Again")), onWatch && el("button.small", { onclick: onWatch, style: { alignSelf: "center" } }, "Keep watching")));
}

/** Settings, help and the way out. */
export function pauseWindow(settings: Settings, { onChange, onResume, onLeave, leaveLabel }: { onChange: () => void; onResume: () => void; onLeave: () => void; leaveLabel: string }): HTMLElement {
  const slider = (label: string, name: "effects" | "music" | "mouse", most: number) => el("label.setting", {}, label, el("input", { type: "range", min: "0", max: String(most), step: "0.05", value: String(settings[name]), oninput: (event: Event) => { settings[name] = Number((event.target as HTMLInputElement).value); onChange(); } }));
  const quality = el(".row"), draw = () => quality.replaceChildren(...(["auto", "low", "high"] as const).map((one) => el(one === settings.quality ? "button.small.on" : "button.small", { onclick: () => { settings.quality = one; onChange(); draw(); } }, one === "auto" ? "Automatic" : one === "low" ? "Fast" : "Beautiful")));
  draw();
  const help = [["W A S D", "Move"], ["Mouse", "Aim"], ["Left click", "Attack"], ["Right click, Q", "Super"], ["Space", "Jump"], ["Shift", "Dodge"], ["E", "Use"], ["Tab, K, L", "Gear, skills, looks (in the city)"]];
  return el(".middle", {}, el(".panel", {}, el("h1", {}, "PAUSED"), slider("Effects", "effects", 1), slider("Music", "music", 1), slider("Mouse speed", "mouse", 3), el(".setting", {}, "Picture", quality),
    el(".help", {}, ...help.flatMap(([key, what]) => [el("b", {}, key), el("span", {}, what)])), el(".row", {}, el("button.big", { onclick: onLeave }, leaveLabel), el("button.gold.big", { onclick: onResume }, "Resume"))));
}
