import { GEAR, HERO_WEAPONS, LONGEST_NAME, type Look, LOOKS, Random, randomLook, WEAPONS } from "@bumstars/shared";
import { el, put } from "./dom.ts";
import { LookEditor, picker } from "./look_editor.ts";
import type { Studio } from "./studio.ts";

/** Makes a new character: name, looks and first weapon. */
export class CreatorScreen {
  readonly root = el(".creator");
  private readonly name = el("input", { type: "text", maxLength: LONGEST_NAME, placeholder: "Type your name", spellcheck: false });
  private readonly weaponPart = el(".column");
  private readonly editor: LookEditor;
  private weapon = HERO_WEAPONS[0];
  onCreate: (name: string, look: Look, weapon: string) => void = () => {};
  onBack: () => void = () => {};

  constructor(private readonly studio: Studio, canGoBack: boolean) {
    studio.shift = 0.3;
    studio.zoom = 1.12;
    this.editor = new LookEditor(randomLook(new Random()), () => this.preview());
    this.refreshWeapon();
    put(this.root, el(".panel", {}, el("h2", {}, "CREATE YOUR CHARACTER"), el(".choice", {}, el("span", {}, "Name"), this.name), this.editor.root, this.weaponPart,
      el(".row", {}, canGoBack && el("button", { onclick: () => this.onBack() }, "Back"), el("button", { onclick: () => this.editor.shuffle() }, "Surprise me"), el("button.gold.big", { onclick: () => this.finish() }, "START"))));
    this.preview();
  }

  private refreshWeapon(): void {
    const info = WEAPONS[this.weapon];
    put(this.weaponPart, picker("Weapon", HERO_WEAPONS, this.weapon, (choice) => { this.weapon = choice; this.refreshWeapon(); this.preview(); this.studio.perform(info.animations[0], info.secondsPerAttack * 1.4); }, (id) => GEAR.kinds[id].name),
      el(".weapon-info", {}, el("b", {}, `${info.behaviour === "bow" ? "Shoots" : "Swings"}, ${info.damage} damage. Super: ${info.superName}. `), `Health ${info.wielderHealth}, speed ${info.wielderSpeed}. You can find and use every other weapon later.`));
  }

  private preview(): void {
    this.studio.show(this.editor.look, this.weapon);
  }

  private finish(): void {
    this.onCreate(this.name.value.trim() || new Random().pick(LOOKS.names), this.editor.look, this.weapon);
  }
}
