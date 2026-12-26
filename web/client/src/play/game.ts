import type { HeroProfile, MatchEvent } from "@bumstars/shared";
import { CreatorScreen } from "../ui/creator_screen.ts";
import { HeroMenu, type Tab } from "../ui/hero_menu.ts";
import type { Icons } from "../ui/icons.ts";
import type { Studio } from "../ui/studio.ts";
import { TitleScreen } from "../ui/title_screen.ts";
import { pauseWindow, resultsWindow, type Settings } from "../ui/windows.ts";
import type { HeroStore } from "./hero_store.ts";
import type { Session } from "./session.ts";
import { saveSettings } from "./settings.ts";
import { Visit, type Workshop } from "./visit.ts";

const LONGEST_FRAME = 0.1;
const RESULTS_DELAY = 1600;

export interface GameParts extends Workshop {
  icons: Icons; studio: Studio; store: HeroStore; settings: Settings; loading: { show(text: string): Promise<void>; hide(): void; notice(text: string): void };
  openSession(place: string, hero: HeroProfile): Promise<Session>;
}

/** Moves between the title, the city and the fights, and decides which windows are open. */
export class Game {
  private readonly ui = document.getElementById("ui")!;
  private visit?: Visit;
  private window?: HTMLElement;
  private menu?: HeroMenu;
  private last = 0;
  private busy = false;

  constructor(private readonly parts: GameParts) {
    const { controls } = parts;
    controls.onUnlocked = () => { if (!this.window && !this.menu) this.pause(); };
    controls.onPress = (press) => {
      if (!this.visit || this.busy) return;
      if (this.menu) {
        if (press === "menu" || press === "gear") this.closeMenu();
      } else if (this.window) {
        if (press === "menu" && this.visit.session.paused) this.resume();
      } else if (press === "menu") this.pause();
      else if (this.visit.session.place === "hub") {
        const station = this.visit.now.me.station;
        if (press === "gear" || press === "skills" || press === "look") this.openMenu(press);
        else if (press === "use" && station) this.openMenu(station.tab);
      }
    };
    this.applySettings();
  }

  async start(): Promise<void> {
    await this.title();
    requestAnimationFrame((time) => this.frame(time));
  }

  private frame(time: number): void {
    requestAnimationFrame((next) => this.frame(next));
    const real = (time - this.last) / 1000, seconds = Math.min(real, LONGEST_FRAME);
    this.last = time;
    if (this.busy) return;
    if (!this.visit) {
      this.parts.studio.draw(seconds);
      return;
    }
    if (this.visit.session.lost) {
      this.disconnected();
      return;
    }
    this.visit.update(seconds);
    this.checkGate();
    if (this.menu) this.parts.studio.draw(seconds);
    else this.visit?.draw();
    this.parts.renderer.keepUp(real);
  }

  private checkGate(): void {
    const gate = this.visit?.now.me.gate;
    if (gate && !this.window && !this.menu && !this.busy) void this.travel(gate);
  }

  private show(...screens: HTMLElement[]): void {
    this.ui.replaceChildren(...screens);
  }

  // --- Before playing ---

  private async title(): Promise<void> {
    const { store, icons, studio } = this.parts, heroes = await store.list();
    if (heroes.length === 0) return this.create(false);
    const screen = new TitleScreen(heroes, icons, studio, store.note);
    screen.onPlay = (hero) => void this.play(hero);
    screen.onNew = () => this.create(heroes.length > 0);
    screen.onDelete = (hero) => store.remove(hero);
    this.show(screen.root);
  }

  private create(canGoBack: boolean): void {
    const screen = new CreatorScreen(this.parts.studio, canGoBack);
    screen.onBack = () => void this.title();
    screen.onCreate = (name, look, weapon) => void this.parts.store.create(name, look, weapon).then((hero) => this.play(hero));
    this.show(screen.root);
  }

  private async play(hero: HeroProfile): Promise<void> {
    this.parts.controls.lock();
    void this.parts.audio.unlock();
    await this.travel("hub", hero);
  }

  // --- Travelling ---

  private async travel(place: string, hero = this.visit!.session.hero): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const { loading, controls } = this.parts;
    controls.active = false;
    controls.release();
    await loading.show(place === "hub" ? "Nexus City" : "Get ready");
    try {
      this.visit?.leave();
      this.visit = undefined;
      this.closeWindow();
      const session = await this.parts.openSession(place, hero);
      this.visit = new Visit(session, this.parts);
      this.visit.onEvent = (event) => this.react(event);
      this.show(this.visit.hud.root);
      controls.active = true;
    } catch (problem) {
      console.warn("Could not travel:", problem);
      loading.notice("That didn't work. Please try again.");
    } finally {
      this.busy = false;
      this.last = performance.now();
      loading.hide();
    }
    if (!this.visit) await this.title();
  }

  private react(event: MatchEvent): void {
    if (event.type !== "finished") return;
    const visit = this.visit;
    setTimeout(() => { if (this.visit === visit) this.showResults(event); }, RESULTS_DELAY);
  }

  // --- Windows ---

  private openWindow(window: HTMLElement): void {
    this.closeWindow();
    this.window = window;
    this.ui.append(window);
    this.parts.controls.active = false;
    this.parts.controls.release();
    this.parts.controls.unlock();
  }

  private closeWindow(): void {
    this.window?.remove();
    this.menu?.root.remove();
    this.window = this.menu = undefined;
    if (this.visit) this.visit.hud.root.hidden = false;
  }

  private showResults(result: Extract<MatchEvent, { type: "finished" }>): void {
    const { place } = this.visit!.session;
    this.openWindow(resultsWindow(result, this.parts.icons, { onHub: () => this.go("hub"), onAgain: () => this.go(place), onWatch: result.won ? undefined : () => this.resume() }));
  }

  /** For buttons, which are allowed to catch the mouse again. */
  private go(place: string): void {
    this.parts.controls.lock();
    void this.travel(place);
  }

  private pause(): void {
    if (!this.visit) return;
    const inHub = this.visit.session.place === "hub";
    this.visit.session.paused = true;
    this.openWindow(pauseWindow(this.parts.settings, { onChange: () => this.applySettings(), onResume: () => this.resume(), onLeave: () => (inHub ? this.quit() : this.go("hub")), leaveLabel: inHub ? "Characters" : "To the city" }));
  }

  private resume(): void {
    this.closeWindow();
    if (!this.visit) return;
    this.visit.session.paused = false;
    this.parts.controls.active = true;
    this.parts.controls.lock();
  }

  private disconnected(): void {
    this.quit();
    this.parts.loading.notice("The connection to the server broke. Your character is saved.");
  }

  private quit(): void {
    this.visit?.leave();
    this.visit = undefined;
    this.closeWindow();
    void this.title();
  }

  private openMenu(tab: Tab): void {
    const { session, hud } = this.visit!, { icons, studio, audio } = this.parts;
    this.menu = new HeroMenu(() => session.hero, icons, studio, (action) => {
      session.act(action);
      if (action.type !== "look") audio.play(action.type === "learn" ? "cube" : action.type === "wear" ? "pickup" : "craft");
    }, tab);
    this.menu.onClose = () => this.closeMenu();
    session.paused = true;
    hud.root.hidden = true;
    this.ui.append(this.menu.root);
    this.parts.controls.active = false;
    this.parts.controls.release();
    this.parts.controls.unlock();
  }

  private closeMenu(): void {
    this.resume();
  }

  private applySettings(): void {
    const { settings, audio, camera, renderer } = this.parts;
    audio.setVolumes(settings.effects, settings.music);
    camera.sensitivity = Math.max(settings.mouse, 0.1);
    if (renderer.quality !== settings.quality) renderer.setQuality(settings.quality);
    saveSettings(settings);
  }
}
