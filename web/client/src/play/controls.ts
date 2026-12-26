import { type Command, idle, type Vec3 } from "@bumstars/shared";
import type { FollowCamera } from "./follow_camera.ts";

const PAD_TURN = 1150;
const DEAD_ZONE = 0.18;
type Press = "jump" | "dodge" | "super" | "use" | "menu" | "gear" | "skills" | "look";
const KEYS: Record<string, Press> = { Space: "jump", ShiftLeft: "dodge", ShiftRight: "dodge", KeyC: "dodge", KeyQ: "super", KeyE: "use", KeyF: "use", Tab: "gear", KeyI: "gear", KeyK: "skills", KeyL: "look", Escape: "menu", KeyP: "menu" };
const PAD_BUTTONS: [number, Press][] = [[0, "jump"], [1, "dodge"], [2, "use"], [3, "super"], [5, "super"], [8, "gear"], [9, "menu"]];

/** Keyboard, mouse and gamepad. Turns them into a command for the fighter and wishes for the menus. */
export class Controls {
  /** Off while a menu is open. */
  active = false;
  onPress: (press: Press) => void = () => {};
  onUnlocked: () => void = () => {};
  private readonly held = new Set<string>();
  private readonly fresh = new Set<Press>();
  private readonly padBefore = new Set<number>();
  private attacking = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly camera: FollowCamera) {
    addEventListener("keydown", (event) => this.keyDown(event));
    addEventListener("keyup", (event) => this.held.delete(event.code));
    addEventListener("blur", () => this.release());
    canvas.addEventListener("mousedown", (event) => this.mouseDown(event));
    addEventListener("mouseup", (event) => { if (event.button === 0) this.attacking = false; });
    addEventListener("mousemove", (event) => { if (this.active && this.isLocked) this.camera.turn(event.movementX, event.movementY); });
    addEventListener("contextmenu", (event) => event.preventDefault());
    document.addEventListener("pointerlockchange", () => {
      if (this.isLocked) return;
      this.release();
      if (this.active) this.onUnlocked();
    });
  }

  get isLocked(): boolean { return document.pointerLockElement === this.canvas; }

  /** Browsers only allow this right after a click or a key. */
  lock(): void {
    void Promise.resolve(this.canvas.requestPointerLock()).catch(() => {});
  }

  unlock(): void {
    if (this.isLocked) document.exitPointerLock();
  }

  release(): void {
    this.held.clear();
    this.fresh.clear();
    this.attacking = false;
  }

  private keyDown(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).tagName === "INPUT") return;
    const press = KEYS[event.code];
    if (event.code === "Tab" || (event.code === "Space" && this.active)) event.preventDefault();
    if (event.repeat) return;
    this.held.add(event.code);
    if (press) this.press(press);
  }

  private press(press: Press): void {
    if (this.active) this.fresh.add(press);
    this.onPress(press);
  }

  private mouseDown(event: MouseEvent): void {
    if (!this.active) return;
    if (!this.isLocked) this.lock();
    if (event.button === 0) this.attacking = true;
    if (event.button === 2) this.press("super");
  }

  /** What the fighter should do now. aim is worked out by the caller. */
  read(seconds: number, aim: () => Vec3): Command {
    const command = idle(), pad = navigator.getGamepads?.().find((one) => one?.connected);
    const down = (...codes: string[]) => (codes.some((code) => this.held.has(code)) ? 1 : 0);
    let side = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"), ahead = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"), attack = this.attacking;
    if (pad) {
      const axis = (n: number) => (Math.abs(pad.axes[n] ?? 0) > DEAD_ZONE ? pad.axes[n] : 0);
      side += axis(0);
      ahead -= axis(1);
      if (this.active) this.camera.turn(axis(2) * PAD_TURN * seconds, axis(3) * PAD_TURN * 0.7 * seconds);
      attack ||= (pad.buttons[7]?.value ?? 0) > 0.4;
      for (const [button, press] of PAD_BUTTONS) {
        const pressed = pad.buttons[button]?.pressed ?? false;
        if (pressed && !this.padBefore.has(button)) this.press(press);
        if (pressed) this.padBefore.add(button);
        else this.padBefore.delete(button);
      }
    }
    if (this.active) {
      const c = Math.cos(this.camera.yaw), s = Math.sin(this.camera.yaw);
      Object.assign(command, { moveX: side * c - ahead * s, moveZ: -side * s - ahead * c, attack, jump: this.fresh.has("jump"), dodge: this.fresh.has("dodge"), super: this.fresh.has("super") });
    }
    command.aim = aim();
    this.fresh.clear();
    return command;
  }
}
