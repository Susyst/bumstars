import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, ShaderMaterial, Vector3 } from "three";
import { type Piece, radians, Random } from "@bumstars/shared";
import { litUniforms, paint } from "../render/materials.ts";
import { TOON_LIGHT } from "../render/toon.glsl.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute vec3 wall;
attribute vec4 facade;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWall;
varying vec2 vMetres;
flat varying vec2 vBuilding;
varying float vUpright;
void main() {
  vec3 transformedNormal = normalMatrix * normal;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  vNormal = transformedNormal; vView = -mvPosition.xyz; vWall = wall; vMetres = facade.xy; vBuilding = facade.zw; vUpright = 1.0 - abs(normal.y);
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

// facade: metres along the wall, metres up, window style, a number for each building.
const FRAGMENT = /* glsl */ `
${TOON_LIGHT}
varying vec3 vWall;
varying vec2 vMetres;
flat varying vec2 vBuilding;
varying float vUpright;
const float FLOOR = 3.4;
const float SHOP = 4.4;
float hash(vec2 cell) { return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); }
float inside(vec2 spot, vec2 low, vec2 high, vec2 blur) {
  vec2 a = smoothstep(low - blur, low + blur, spot) * (1.0 - smoothstep(high - blur, high + blur, spot));
  return a.x * a.y;
}
void main() {
  vec3 bright = vec3(0.34, 0.68, 0.94), deep = vec3(0.05, 0.19, 0.48), color = vWall;
  float style = vBuilding.x, window = 0.0, lamp = 0.0;
  if (vUpright > 0.5 && vMetres.y > 0.0) {
    bool shop = vMetres.y < SHOP;
    float width = shop ? 4.2 : (style > 0.75 ? 1.7 : (style > 0.4 ? 5.1 : 2.6));
    vec2 size = vec2(width, shop ? SHOP : FLOOR), grid = vec2(vMetres.x, shop ? vMetres.y : vMetres.y - SHOP) / size;
    vec2 cell = floor(grid), spot = fract(grid), blur = clamp(fwidth(grid), vec2(0.002), vec2(0.5));
    vec4 frame = style > 0.75 ? vec4(0.04, 0.06, 0.96, 0.94) : (style > 0.4 ? vec4(0.02, 0.3, 0.98, 0.8) : vec4(0.2, 0.22, 0.8, 0.82));
    if (shop) frame = vec4(0.07, 0.1, 0.93, 0.78);
    window = inside(spot, frame.xy, frame.zw, blur);
    float number = hash(cell + vBuilding.y * 17.0);
    float glint = smoothstep(0.0, 0.04, sin((spot.x * width + spot.y * size.y) * 1.6 + number * 6.28) - 0.75) * 0.16;
    lamp = step(shop ? 0.45 : 0.9, number);
    vec3 glass = mix(mix(deep, bright, clamp(spot.y * 0.6 + number * 0.35, 0.0, 1.0)) + glint, vec3(1.0, 0.72, 0.28), lamp * 0.75);
    float sill = inside(spot, vec2(frame.x - 0.03, frame.y - 0.06), vec2(frame.z + 0.03, frame.y), blur);
    color = mix(mix(color, color * 1.18, sill * step(style, 0.4)), glass, window);
    // Far away the windows melt into one calm tone instead of flickering.
    float share = (frame.z - frame.x) * (frame.w - frame.y);
    color = mix(color, mix(vWall, mix(deep, bright, 0.45), share * 0.7), smoothstep(0.1, 0.35, max(blur.x, blur.y)));
  }
  vec3 result = toonLight(color, normalize(vNormal), window * 0.5, 0.0, 0.0, 1.0);
  gl_FragColor = vec4(result + color * window * lamp * 0.15, 1.0);
  #include <fog_fragment>
}`;

const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, fog: true, uniforms: litUniforms() });
const STYLES: Record<string, number> = { windows: 0.2, bands: 0.6, glass: 1 };
const PASTELS = ["white", "sky", "concrete_warm", "light_grey", "white", "concrete"];
const TRIMS = ["orange", "teal", "pink", "blue", "yellow", "red"];

/** Every tower of a map in one mesh. Windows are drawn by the shader. */
export class City {
  private readonly places: number[] = [];
  private readonly normals: number[] = [];
  private readonly walls: number[] = [];
  private readonly facades: number[] = [];
  private readonly corners: number[] = [];
  private count = 0;

  constructor(pieces: Piece[], seed: number) {
    const random = new Random(seed + 5);
    for (const piece of pieces) {
      if (piece.type === "building") this.tower(piece.x, piece.y, piece.z, radians(piece.yaw ?? 0), piece.size, piece.paint, piece.trim, STYLES[piece.windows], random);
      else if (piece.type === "skyline") this.skyline(piece, random);
    }
  }

  build(): Mesh | undefined {
    if (this.places.length === 0) return undefined;
    const geometry = new BufferGeometry();
    for (const [name, list, size] of [["position", this.places, 3], ["normal", this.normals, 3], ["wall", this.walls, 3], ["facade", this.facades, 4]] as const) geometry.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
    geometry.setIndex(this.corners);
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  private skyline({ near, far, count, low, high, base }: Extract<Piece, { type: "skyline" }>, random: Random): void {
    for (let i = 0; i < count; i++) {
      const angle = ((i + random.next()) / count) * Math.PI * 2, share = Math.sqrt(random.next()), away = near + (far - near) * share;
      const size: [number, number, number] = [random.between(12, 26), random.between(low, high) * (0.6 + share * 0.6) - base, random.between(12, 26)];
      this.tower(Math.cos(angle) * away, base, Math.sin(angle) * away, random.between(0, 3), size, random.pick(PASTELS), random.pick(TRIMS), random.pick(Object.values(STYLES)), random);
    }
  }

  /** A block, often with a narrower top, a coloured edge along the roof and small things on it. */
  private tower(x: number, y: number, z: number, yaw: number, [wide, tall, deep]: [number, number, number], wall: string, trim: string, style: number, random: Random): void {
    const at = new Matrix4().makeRotationY(yaw).setPosition(x, y, z), number = ++this.count * 0.37;
    const split = random.chance(0.55) ? random.between(0.55, 0.75) : 1, body = tall * split;
    this.box(at, 0, 0, 0, wide, body, deep, wall, style, number);
    this.box(at, 0, body, 0, wide + 0.7, 0.8, deep + 0.7, trim, -1, 0);
    this.box(at, 0, 4.2, 0, wide + 0.5, 0.45, deep + 0.5, trim, -1, 0);
    if (split < 1) {
      this.box(at, 0, body + 0.8, 0, wide * 0.68, tall - body, deep * 0.68, wall, style, number + 0.5);
      this.box(at, 0, tall + 0.8, 0, wide * 0.68 + 0.6, 0.7, deep * 0.68 + 0.6, trim, -1, 0);
    }
    const roof = (split < 1 ? tall + 1.5 : body + 0.8), room = split < 1 ? 0.25 : 0.38;
    this.box(at, wide * room * 0.4, roof, -deep * room * 0.4, 3.4, 2.2, 3, "light_grey", -1, 0);
    if (random.chance(0.4)) this.box(at, -wide * room * 0.5, roof, 0, 0.35, random.between(6, 13), 0.35, trim, -1, 0);
  }

  private box(at: Matrix4, x: number, y: number, z: number, wide: number, tall: number, deep: number, wall: string, style: number, number: number): void {
    const color: Color = paint(wall), w = wide / 2, d = deep / 2;
    const face = (a: number[], b: number[], c: number[], e: number[], long: number, upright: boolean) => {
      const normal = new Vector3(...b as [number, number, number]).sub(new Vector3(...a as [number, number, number])).cross(new Vector3(...e as [number, number, number]).sub(new Vector3(...a as [number, number, number]))).normalize().transformDirection(at);
      const first = this.places.length / 3;
      [a, b, c, e].forEach(([px, py, pz], i) => {
        const point = new Vector3(px + x, py + y, pz + z).applyMatrix4(at);
        this.places.push(point.x, point.y, point.z);
        this.normals.push(normal.x, normal.y, normal.z);
        this.walls.push(color.r, color.g, color.b);
        this.facades.push(i === 1 || i === 2 ? long : 0, upright && style >= 0 ? (i > 1 ? tall : 0.001) + (y > 5 ? 5 : 0) : -1, style, number);
      });
      this.corners.push(first, first + 1, first + 2, first, first + 2, first + 3);
    };
    face([-w, 0, d], [w, 0, d], [w, tall, d], [-w, tall, d], wide, true);
    face([w, 0, -d], [-w, 0, -d], [-w, tall, -d], [w, tall, -d], wide, true);
    face([w, 0, d], [w, 0, -d], [w, tall, -d], [w, tall, d], deep, true);
    face([-w, 0, -d], [-w, 0, d], [-w, tall, d], [-w, tall, -d], deep, true);
    face([-w, tall, d], [w, tall, d], [w, tall, -d], [-w, tall, -d], wide, false);
  }
}
