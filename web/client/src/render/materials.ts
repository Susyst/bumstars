import { BackSide, Color, type IUniform, ShaderMaterial, type Texture, UniformsLib, UniformsUtils, Vector4 } from "three";
import { PAINTS, SURFACE_INFO, SURFACES } from "@bumstars/shared";
import { OUTLINE_FRAGMENT, OUTLINE_VERTEX, SURFACE_COUNT, TOON_FRAGMENT, TOON_VERTEX } from "./toon.glsl.ts";

const GRAIN_CHANNEL = { weave: [1, 0, 0, 0], pores: [0, 0, 1, 0], clouds: [0, 0, 0, 1] };

type Uniforms = Record<string, IUniform>;

const eachSurface = <T>(make: (name: string) => T, rest: T): T[] => Array.from({ length: SURFACE_COUNT }, (_, i) => (SURFACES[i] ? make(SURFACES[i]) : rest));

/** Values that all shaders share. Changing one, for example for another time of day, changes it everywhere. */
export const shared: Uniforms = {
  time: { value: 0 },
  grain: { value: null as Texture | null },
  shadeTint: { value: new Color("#8b86d8") },
  skyLight: { value: new Color("#9fc4ff").multiplyScalar(0.36) },
  groundLight: { value: new Color("#c9b9a8").multiplyScalar(0.22) },
  looks: { value: eachSurface((name) => new Vector4(SURFACE_INFO[name].gloss, SURFACE_INFO[name].metal, SURFACE_INFO[name].glow ?? 0, 0), new Vector4()) },
  grains: { value: eachSurface((name) => new Vector4(...GRAIN_CHANNEL[SURFACE_INFO[name].grain]), new Vector4()) },
  grainFit: { value: eachSurface((name) => new Vector4(SURFACE_INFO[name].scale, SURFACE_INFO[name].bump, SURFACE_INFO[name].dirt, SURFACE_INFO[name].hollow ?? 1), new Vector4()) },
  outlined: { value: eachSurface((name) => SURFACE_INFO[name].outline, 0) },
};

/** Uniforms for a lit material: three's own for light and fog, the shared ones, and its own. */
export function litUniforms(own: Uniforms = {}): Uniforms {
  return { ...UniformsUtils.merge([UniformsLib.lights, UniformsLib.fog]), ...shared, ...own };
}

export const fogUniforms = (own: Uniforms = {}): Uniforms => ({ ...UniformsUtils.merge([UniformsLib.fog]), ...shared, ...own });

/** The one material that draws every model. Models carry their paint in their corners. */
export class ToonMaterial extends ShaderMaterial {
  constructor({ rim = 0, sway = 0 } = {}) {
    super({
      vertexShader: TOON_VERTEX, fragmentShader: TOON_FRAGMENT, lights: true, fog: true,
      defines: { LEAF: SURFACES.indexOf("leaf"), ...(sway ? { SWAY: 1 } : {}) },
      uniforms: litUniforms({ rimLight: { value: rim }, flash: { value: new Vector4(1, 0.25, 0.12, 0) }, swayPower: { value: sway } }),
    });
  }

  /** 0 is normal, 1 is completely covered in the hit colour. */
  set flash(amount: number) { (this.uniforms.flash.value as Vector4).w = amount; }
}

export class OutlineMaterial extends ShaderMaterial {
  constructor(width = 0.0018) {
    super({ vertexShader: OUTLINE_VERTEX, fragmentShader: OUTLINE_FRAGMENT, side: BackSide, fog: true, uniforms: fogUniforms({ width: { value: width } }) });
  }
}

/** Kept for the whole game, so that the graphics driver prepares each of them only once. */
export const materials = {
  prop: new ToonMaterial(),
  plant: new ToonMaterial({ sway: 0.06 }),
  held: new ToonMaterial({ rim: 1 }),
  outline: new OutlineMaterial(),
};

export const paint = (name: string): Color => new Color(PAINTS[name].color);
export const surfaceOf = (name: string): number => SURFACES.indexOf(PAINTS[name].surface);
