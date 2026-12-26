import { type BufferGeometry, BufferAttribute, Mesh, ShaderMaterial } from "three";
import { type Piece, radians } from "@bumstars/shared";
import { MeshBuilder } from "../render/mesh_builder.ts";
import { litUniforms, materials } from "../render/materials.ts";
import { TOON_LIGHT } from "../render/toon.glsl.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute vec4 color;
attribute float tile;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec3 vFacing;
varying vec3 vPaint;
varying float vTile;
void main() {
  vec3 transformedNormal = normalMatrix * normal;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  vNormal = transformedNormal; vFacing = abs(normal); vView = -mvPosition.xyz; vWorld = worldPosition.xyz; vTile = tile;
  vPaint = pow(color.rgb, vec3(2.2));
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */ `
${TOON_LIGHT}
uniform sampler2D grain;
varying vec3 vWorld;
varying vec3 vFacing;
varying vec3 vPaint;
varying float vTile;
float hash(vec2 cell) { return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 color = vPaint;
  vec2 spot = vFacing.y > 0.6 ? vWorld.xz : (vFacing.x > vFacing.z ? vWorld.zy : vWorld.xy);
  float cloud = texture2D(grain, spot * 0.06).a, fine = texture2D(grain, spot * 0.4).a;
  color *= 1.0 + (smoothstep(0.46, 0.52, cloud) - 0.5) * 0.07 + (fine - 0.5) * 0.12;
  if (vTile > 0.0) {
    vec2 grid = spot / vTile, edge = min(fract(grid), 1.0 - fract(grid)) * vTile, blur = fwidth(spot) + 0.0001;
    // Lines thinner than a pixel fade out instead of shimmering.
    vec2 line = (1.0 - smoothstep(vec2(0.03) - blur, vec2(0.03) + blur, edge)) * clamp(0.06 / blur, 0.0, 1.0);
    vec2 glint = (1.0 - smoothstep(vec2(0.1) - blur, vec2(0.1) + blur, edge)) * clamp(0.1 / blur, 0.0, 1.0);
    color *= 1.0 + (hash(floor(grid)) - 0.5) * 0.09;
    color *= 1.0 + max(glint.x, glint.y) * 0.08;
    color = mix(color, color * vec3(0.62, 0.60, 0.72), max(line.x, line.y));
  }
  gl_FragColor = vec4(toonLight(color, normalize(vNormal), 0.12, 0.0, (fine - 0.5) * 0.08, 1.0), 1.0);
  #include <fog_fragment>
}`;

const slabMaterial = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, fog: true, uniforms: litUniforms() });
const STEP_HEIGHT = 0.28;
const TRIM = 0.35;

type Deck = Extract<Piece, { type: "deck" }>;
type Stairs = Extract<Piece, { type: "stairs" }>;

/** All decks, stairs, railings and painted lines of a map, as two meshes. */
export class Slabs {
  readonly meshes: Mesh[] = [];
  private readonly floors = new Map<number, MeshBuilder>();
  private readonly trims = new MeshBuilder();

  constructor(pieces: Piece[]) {
    for (const piece of pieces) {
      if (piece.type === "deck") this.deck(piece);
      else if (piece.type === "stairs") this.stairs(piece);
      else if (piece.type === "rail") this.rail(piece);
      else if (piece.type === "stripe") this.stripe(piece);
    }
    for (const [tile, builder] of this.floors) {
      const geometry = builder.build();
      geometry.setAttribute("tile", new BufferAttribute(new Float32Array(geometry.getAttribute("position").count).fill(tile), 1));
      this.add(geometry, slabMaterial);
    }
    if (!this.trims.isEmpty) this.add(this.trims.build(), materials.prop);
  }

  private add(geometry: BufferGeometry, material: ShaderMaterial): void {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    this.meshes.push(mesh);
  }

  private floor(tile: number): MeshBuilder {
    if (!this.floors.has(tile)) this.floors.set(tile, new MeshBuilder());
    return this.floors.get(tile)!;
  }

  private deck(deck: Deck): void {
    const { x, y, z, height, tile = 2.5, paint = "concrete", side = "white", trim } = deck, yaw = radians(deck.yaw ?? 0);
    const top = this.floor(tile).at(x, y, z, yaw).paint(paint);
    const lip = Math.min(TRIM, height * 0.6);
    if (deck.radius) {
      top.ring(0, 0, deck.radius, 72);
      this.floor(0).at(x, y, z, yaw).paint(side).wall(-height, -lip, deck.radius, deck.radius, 72).ring(-height, deck.radius, 0, 72);
      this.trims.at(x, y, z, yaw).paint(trim ?? side).wall(-lip, 0.02, deck.radius + 0.06, deck.radius + 0.06, 72).ring(0.02, deck.radius - 0.3, deck.radius + 0.06, 72);
      return;
    }
    const [wide, deep] = deck.size!, w = wide / 2, d = deep / 2;
    top.quad([-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d]);
    this.floor(height > 2 ? 1.7 : 0).at(x, y, z, yaw).paint(side).box(0, -(height + lip) / 2, 0, wide - 0.02, height - lip, deep - 0.02);
    if (!trim) return;
    this.trims.at(x, y, z, yaw).paint(trim);
    for (const s of [-1, 1]) this.trims.box(s * (w - 0.12), -lip / 2 + 0.02, 0, 0.36, lip, deep + 0.12).box(0, -lip / 2 + 0.02, s * (d - 0.12), wide - 0.48, lip, 0.36);
  }

  /** Feet walk on a smooth slope; the steps are only drawn. */
  private stairs(stairs: Stairs): void {
    const { x, y, z, width, height, length, paint = "concrete_warm", trim = "orange" } = stairs, yaw = radians(stairs.yaw ?? 0);
    const steps = Math.max(2, Math.round(height / STEP_HEIGHT)), rise = height / steps, run = length / steps;
    const floor = this.floor(0).at(x, y, z, yaw);
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * rise;
      floor.paint(paint).box(0, top / 2 - 0.6, -(i + 0.5) * run, width - 0.5, top + 1.2 - 0.02, run);
      this.trims.at(x, y, z, yaw).paint(i % 2 ? "white" : "light_grey").box(0, top - 0.04, -i * run - 0.05, width - 0.5, 0.09, 0.12);
    }
    // Sloping sides.
    this.trims.at(x, y, z, yaw).paint(trim);
    for (const s of [-1, 1]) {
      const [a, b] = [s * width / 2 - 0.16, s * width / 2 + 0.16], up = 0.3, low = -1.2;
      this.trims.quad([a, up, 0.2], [b, up, 0.2], [b, height + up, -length], [a, height + up, -length]);
      this.trims.quad([b, low, 0.2], [b, low, -length], [b, height + up, -length], [b, up, 0.2]).quad([a, low, -length], [a, low, 0.2], [a, up, 0.2], [a, height + up, -length]);
      this.trims.quad([a, low, 0.2], [b, low, 0.2], [b, up, 0.2], [a, up, 0.2]).quad([b, low, -length], [a, low, -length], [a, height + up, -length], [b, height + up, -length]);
    }
  }

  private rail({ from, to, y, height = 1.05, paint = "orange" }: Extract<Piece, { type: "rail" }>): void {
    const dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), posts = Math.max(1, Math.round(long / 2.4));
    this.trims.at((from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2, Math.atan2(dx, dz)).paint(paint).box(0, height, 0, 0.14, 0.12, long + 0.14);
    this.trims.paint("white").box(0, height * 0.55, 0, 0.07, 0.07, long);
    for (let i = 0; i <= posts; i++) this.trims.box(0, height / 2, (i / posts - 0.5) * long, 0.11, height, 0.11);
  }

  private stripe({ x, y, z, yaw = 0, size, radius, width = 0.4, paint }: Extract<Piece, { type: "stripe" }>): void {
    this.trims.at(x, y + 0.015, z, radians(yaw)).paint(paint);
    if (radius) this.trims.ring(0, radius - width, radius, 90);
    else this.trims.quad([-size![0] / 2, 0, size![1] / 2], [size![0] / 2, 0, size![1] / 2], [size![0] / 2, 0, -size![1] / 2], [-size![0] / 2, 0, -size![1] / 2]);
  }
}
