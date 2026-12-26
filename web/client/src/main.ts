import "./ui/style.css";
import { type FromServer, loadNavigation } from "@bumstars/shared";
import { Assets } from "./core/assets.ts";
import { FighterFactory } from "./fighters/fighter_factory.ts";
import { GameAudio } from "./fx/audio.ts";
import { Controls } from "./play/controls.ts";
import { FollowCamera } from "./play/follow_camera.ts";
import { Game } from "./play/game.ts";
import { LocalHeroStore } from "./play/hero_store.ts";
import { LocalSession } from "./play/local_session.ts";
import { Online } from "./play/online.ts";
import { RemoteHeroStore } from "./play/remote_hero_store.ts";
import { loadSettings } from "./play/settings.ts";
import { shared } from "./render/materials.ts";
import { Renderer } from "./render/renderer.ts";
import { Icons } from "./ui/icons.ts";
import { Studio } from "./ui/studio.ts";

const NOTICE_TIME = 6000;
const cover = document.getElementById("loading")!;
const nextFrame = () => new Promise((done) => setTimeout(done, 30));

const loading = {
  async show(text: string): Promise<void> {
    cover.querySelector("p")!.textContent = text;
    cover.classList.remove("gone");
    await nextFrame();
  },
  /** A short message over everything else. */
  notice(text: string): void {
    const note = document.body.appendChild(document.createElement("div"));
    note.className = "notice";
    note.textContent = text;
    setTimeout(() => note.remove(), NOTICE_TIME);
  },
  waiting({ seconds, players }: FromServer["waiting"]): void {
    cover.querySelector("p")!.textContent = `Waiting for others to join: ${players} here, starting in ${seconds}`;
  },
  hide(): void { cover.classList.add("gone"); },
  progress(share: number): void { cover.querySelector("i")!.style.width = `${share * 100}%`; },
};

async function start(): Promise<void> {
  const canvas = document.getElementById("scene") as HTMLCanvasElement, assets = new Assets();
  const renderer = new Renderer(canvas);
  await Promise.all([assets.load((share) => loading.progress(share)), loadNavigation()]);
  shared.grain.value = assets.textures.get("grain")!;
  await nextFrame();
  const online = __OFFLINE__ ? undefined : await Online.find();
  const camera = new FollowCamera(), factory = new FighterFactory(assets), studio = new Studio(assets, factory, renderer);
  const game = new Game({
    assets, renderer, camera, factory, studio, audio: new GameAudio(assets), controls: new Controls(canvas, camera), icons: new Icons(assets, renderer), store: online ? new RemoteHeroStore(online) : new LocalHeroStore(), settings: loadSettings(), loading,
    openSession: async (place, hero) => (online ? online.openSession(place, hero, loading.waiting) : new LocalSession(place, hero)),
  });
  if (import.meta.env.DEV || location.hash === "#test") Object.assign(window, { game });
  await game.start();
  loading.hide();
}

start().catch((problem: unknown) => {
  console.error(problem);
  cover.querySelector("p")!.textContent = document.createElement("canvas").getContext("webgl2") ? `Something went wrong: ${problem instanceof Error ? problem.message : problem}` : "This browser can't show 3D graphics. Please try a current Chrome, Edge or Firefox.";
});
