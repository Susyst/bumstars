import { Color, HalfFloatType, type PerspectiveCamera, PCFSoftShadowMap, type Scene, Vector2, WebGLRenderer, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

export type Quality = "auto" | "low" | "high";
const LEAST_PIXELS = 0.55;

/** Draws a scene with soft glow around bright things, and lowers the resolution when the computer can't keep up. */
export class Renderer {
  readonly gl: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly scenePass: RenderPass;
  private readonly bloom: UnrealBloomPass;
  private pixels = 1;
  private slowFor = 0;
  private fastFor = 0;
  quality: Quality = "auto";

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, powerPreference: "high-performance", antialias: false });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFSoftShadowMap;
    this.gl.setClearColor(new Color("#5fb4f0"));
    this.composer = new EffectComposer(this.gl, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    this.scenePass = new RenderPass(null as never, null as never);
    this.bloom = new UnrealBloomPass(new Vector2(4, 4), 0.42, 0.5, 1.05);
    this.composer.addPass(this.scenePass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    addEventListener("resize", () => this.resize());
    this.resize();
  }

  private get mostPixels(): number { return Math.min(devicePixelRatio, this.quality === "low" ? 0.8 : 1.5); }

  setQuality(quality: Quality): void {
    this.quality = quality;
    this.pixels = this.mostPixels;
    this.bloom.enabled = quality !== "low";
    this.resize();
  }

  resize(): void {
    this.pixels = Math.min(this.pixels, this.mostPixels);
    this.gl.setPixelRatio(this.pixels);
    this.gl.setSize(innerWidth, innerHeight);
    this.composer.setPixelRatio(this.pixels);
    this.composer.setSize(innerWidth, innerHeight);
  }

  draw(scene: Scene, camera: PerspectiveCamera): void {
    const shape = innerWidth / innerHeight;
    if (Math.abs(camera.aspect - shape) > 1e-4) {
      camera.aspect = shape;
      camera.updateProjectionMatrix();
    }
    this.scenePass.scene = scene;
    this.scenePass.camera = camera;
    this.composer.render();
  }

  /** Called once for each frame that was played. Reacts slowly, so that one hiccup changes nothing. */
  keepUp(seconds: number): void {
    if (this.quality !== "auto" || seconds > 0.25) return;
    this.slowFor = seconds > 1 / 45 ? this.slowFor + seconds : Math.max(0, this.slowFor - seconds);
    this.fastFor = seconds < 1 / 57 ? this.fastFor + seconds : 0;
    if (this.slowFor > 1.2 && this.pixels > LEAST_PIXELS) this.change(Math.max(this.pixels * 0.8, LEAST_PIXELS));
    else if (this.fastFor > 12 && this.pixels < this.mostPixels) this.change(Math.min(this.pixels * 1.15, this.mostPixels));
  }

  private change(pixels: number): void {
    this.pixels = pixels;
    this.slowFor = this.fastFor = 0;
    this.resize();
  }
}
