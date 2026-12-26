import { Box3, Color, DirectionalLight, Mesh, OrthographicCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderTarget } from "three";
import { CUBES, GEAR, WEAPONS } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { materials, shared } from "../render/materials.ts";
import type { Renderer } from "../render/renderer.ts";

const SIZE = 144;
const SHAPES: Record<string, string> = {
  boots: '<path d="M22 12h22v26l24 8c6 2 8 6 8 14H22z" fill="C"/><path d="M20 60h58v10H20z" fill="#fff"/><path d="M22 12h22v9H22z" fill="#fff" opacity=".85"/><path d="M48 44l8-6M57 47l7-6" stroke="#fff" stroke-width="4"/>',
  focus_charm: '<circle cx="44" cy="44" r="27" fill="#fff"/><circle cx="44" cy="44" r="19" fill="C"/><path d="M44 8v18M44 62v18M8 44h18M62 44h18" stroke="C" stroke-width="7"/><circle cx="44" cy="44" r="6" fill="#fff"/>',
  battery_charm: '<rect x="24" y="18" width="40" height="58" rx="7" fill="C"/><rect x="35" y="9" width="18" height="10" rx="3" fill="#fff"/><path d="M49 26L34 50h10l-4 19 16-26H46z" fill="#fff"/>',
  fang_charm: '<path d="M18 16h52c0 30-14 50-26 60C32 66 18 46 18 16z" fill="#fff"/><path d="M18 16h52l-3 16H21z" fill="C"/>',
  lucky_charm: '<path d="M44 8l31 18v36L44 80 13 62V26z" fill="C"/><circle cx="44" cy="44" r="15" fill="#fff"/><circle cx="44" cy="44" r="7" fill="C"/>',
  cube_charm: '<path d="M44 10l30 17v34L44 78 14 61V27z" fill="C"/><path d="M44 10l30 17-30 17-30-17z" fill="#fff"/><path d="M44 44v34" stroke="#fff" stroke-width="5"/>',
  heart_charm: '<path d="M44 76C10 50 10 34 14 26c6-13 23-12 30 1 7-13 24-14 30-1 4 8 4 24-30 50z" fill="C"/><path d="M22 34c0-8 6-11 11-10" stroke="#fff" stroke-width="6" fill="none"/>',
  feather_charm: '<path d="M70 12C36 14 18 34 20 66l-8 12 6 3 8-12c30 0 46-22 44-57z" fill="C"/><path d="M22 68C32 48 44 34 60 24" stroke="#fff" stroke-width="5" fill="none"/>',
  nano_charm: '<rect x="36" y="14" width="17" height="60" rx="4" fill="C"/><rect x="14" y="35" width="60" height="17" rx="4" fill="C"/><circle cx="20" cy="20" r="6" fill="#fff"/><circle cx="69" cy="68" r="6" fill="#fff"/><circle cx="68" cy="20" r="4" fill="#fff"/>',
  burst_charm: '<path d="M44 4l10 25 26-7-14 22 14 22-26-7-10 25-10-25-26 7 14-22L8 22l26 7z" fill="C"/><circle cx="44" cy="44" r="11" fill="#fff"/>',
  tempo_charm: '<circle cx="44" cy="46" r="31" fill="C"/><circle cx="44" cy="46" r="21" fill="#fff"/><path d="M44 32v15l11 7" stroke="C" stroke-width="6" fill="none"/>',
};
const COLORS: Record<string, string> = {
  sprint_boots: "#2b7bff", heavy_boots: "#8490a3", roll_boots: "#ff6fa3", spring_boots: "#5fd05f", magnet_boots: "#f23f45", charge_boots: "#ffc62b", focus_charm: "#59a9ff", battery_charm: "#5fd05f", fang_charm: "#f23f45",
  lucky_charm: "#ffbe32", cube_charm: "#ffcb38", heart_charm: "#ff5c7a", feather_charm: "#17cdbb", nano_charm: "#45d98a", burst_charm: "#b06bff", tempo_charm: "#ff8a2b",
};
const picture = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88"><g stroke-linejoin="round" stroke-linecap="round"><g stroke="#171a2e" stroke-width="7" paint-order="stroke">${svg}</g></g></svg>`)}")`;

/** Pictures for gear. Weapons and outfits are photos of the real models, taken once at the start. */
export class Icons {
  private readonly found = new Map<string, string>();

  constructor(assets: Assets, renderer: Renderer) {
    const booth = new PhotoBooth(assets, renderer);
    for (const [id, kind] of Object.entries(GEAR.kinds)) {
      if (kind.slot === "weapon") this.found.set(id, booth.photo(`weapons/${WEAPONS[id].prop}`, WEAPONS[id].behaviour === "bow" ? 0.5 : -0.75));
      else if (kind.slot === "armor") this.found.set(id, booth.photo(`fighters/outfit_${kind.outfit}`, 0));
      else this.found.set(id, picture((SHAPES[id] ?? SHAPES.boots).replaceAll('"C"', `"${COLORS[id]}"`)));
    }
    booth.close();
  }

  gear(kind: string): string { return this.found.get(kind) ?? ""; }

  /** The sign of a power cube: a shape with as many sides as its kind has. */
  static cube(kind: string): string {
    const { sides, color } = CUBES[kind], points = Array.from({ length: sides }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      return `${44 + Math.cos(angle) * 36},${44 + Math.sin(angle) * 36}`;
    });
    return picture(`<polygon points="${points.join(" ")}" fill="${color}"/>`);
  }
}

class PhotoBooth {
  private readonly scene = new Scene();
  private readonly film = new WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: SRGBColorSpace });

  constructor(private readonly assets: Assets, private readonly renderer: Renderer) {
    const sun = new DirectionalLight("#fff6e6", 1);
    sun.position.set(2, 3, 5);
    this.scene.add(sun);
    void shared;
  }

  photo(model: string, tilt: number): string {
    const body = new Mesh(this.assets.geometry(model), materials.held), ink = new Mesh(body.geometry, materials.outline);
    body.rotation.z = ink.rotation.z = tilt;
    if (tilt === 0) body.rotation.y = ink.rotation.y = 0.45;
    this.scene.add(body, ink);
    const box = new Box3().setFromObject(body, true), middle = box.getCenter(new Vector3()), size = box.getSize(new Vector3());
    const half = (Math.max(size.x, size.y) / 2) * 1.1;
    const camera = new OrthographicCamera(-half, half, half, -half, 0.1, 40);
    camera.position.set(middle.x, middle.y, middle.z + 15);
    const { gl } = this.renderer, before = gl.getClearColor(new Color()), alpha = gl.getClearAlpha();
    gl.setClearColor("#000000", 0);
    gl.setRenderTarget(this.film);
    gl.clear();
    gl.render(this.scene, camera);
    const pixels = new Uint8Array(SIZE * SIZE * 4);
    gl.readRenderTargetPixels(this.film, 0, 0, SIZE, SIZE, pixels);
    gl.setRenderTarget(null);
    gl.setClearColor(before, alpha);
    this.scene.remove(body, ink);
    return this.develop(pixels);
  }

  /** Pictures from the graphics card are upside down and have linear colours. */
  private develop(pixels: Uint8Array): string {
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!, image = new ImageData(SIZE, SIZE);
    canvas.width = canvas.height = SIZE;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const from = ((SIZE - 1 - y) * SIZE + x) * 4, to = (y * SIZE + x) * 4;
      for (let part = 0; part < 3; part++) image.data[to + part] = 255 * Math.pow(pixels[from + part] / 255, 1 / 2.2);
      image.data[to + 3] = pixels[from + 3];
    }
    pen.putImageData(image, 0, 0);
    return `url(${canvas.toDataURL()})`;
  }

  close(): void { this.film.dispose(); }
}
