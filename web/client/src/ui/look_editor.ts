import { type Look, LOOK_CHOICES, Random, randomLook } from "@bumstars/shared";
import { el, put } from "./dom.ts";

const LABELS: Record<keyof Look, string> = { outfit: "Fit", body: "Body", face: "Face", hair: "Hair", skin: "Skin", hairColor: "Hair colour", main: "Main colour", second: "Second colour" };

/** A row that steps through choices with arrows. */
export function picker(label: string, choices: string[], chosen: string, onPick: (choice: string) => void, name: (choice: string) => string = (choice) => choice): HTMLElement {
  const step = (by: number) => () => onPick(choices[(choices.indexOf(chosen) + by + choices.length) % choices.length]);
  return el(".choice", {}, el("span", {}, label), el(".picker", {}, el("button", { onclick: step(-1), ariaLabel: `Previous ${label}` }, "◀"), name(chosen), el("button", { onclick: step(1), ariaLabel: `Next ${label}` }, "▶")));
}

/** All choices about how a character looks. */
export class LookEditor {
  readonly root = el(".column");

  constructor(public look: Look, private readonly onEdit: (look: Look) => void) {
    this.root.style.gap = "8px";
    this.refresh();
  }

  shuffle(): void {
    this.change(randomLook(new Random()));
  }

  private change(part: Partial<Look>): void {
    this.look = { ...this.look, ...part };
    this.refresh();
    this.onEdit(this.look);
  }

  private refresh(): void {
    put(this.root, ...(Object.keys(LABELS) as (keyof Look)[]).map((part) => (LOOK_CHOICES[part][0].startsWith("#") ? this.swatches(part) : picker(LABELS[part], LOOK_CHOICES[part], this.look[part], (choice) => this.change({ [part]: choice })))));
  }

  private swatches(part: keyof Look): HTMLElement {
    return el(".choice", {}, el("span", {}, LABELS[part]), el(".swatches", {}, ...LOOK_CHOICES[part].map((color) => el(`button${color === this.look[part] ? ".on" : ""}` as "button.on", { ariaLabel: `${LABELS[part]} ${color}`, style: { background: color }, onclick: () => this.change({ [part]: color }) }))));
  }
}
