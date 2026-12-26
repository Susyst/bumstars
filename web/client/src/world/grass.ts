import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from "three";
import { type Level, Random } from "@bumstars/shared";
import { litUniforms, paint } from "../render/materials.ts";
import { TOON_LIGHT } from "../render/toon.glsl.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
uniform float time;
varying vec3 vNormal;
varying vec3 vView;
varying float vUp;
varying vec3 vTint;
void main() {
  vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);
  vec4 worldPosition = modelMatrix * instanceMatrix * vec4(position, 1.0);
  // Tufts far away sink into the ground instead of flickering.
  float far = distance(worldPosition.xyz, cameraPosition), bend = position.y * position.y;
  worldPosition.y -= smoothstep(38.0, 55.0, far) * 0.8;
  worldPosition.xz += vec2(sin(time * 1.8 + worldPosition.x * 0.5 + worldPosition.z * 0.3), cos(time * 1.4 + worldPosition.z * 0.4)) * bend * 0.28;
  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  vNormal = transformedNormal; vView = -mvPosition.xyz; vUp = position.y;
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #else
    vTint = vec3(1.0);
  #endif
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */ `
${TOON_LIGHT}
varying float vUp;
varying vec3 vTint;
void main() {
  gl_FragColor = vec4(toonLight(vTint * mix(0.85, 1.35, vUp * 1.6), normalize(vNormal), 0.0, 0.0, 0.0, 1.0), 1.0);
  #include <fog_fragment>
}`;

const FLOWERS = ["yellow", "pink", "white", "sky"];

/** Tufts of grass and flowers on flat green land. */
export class Grass extends InstancedMesh {
  constructor(level: Level, count: number, reach: number) {
    super(Grass.tuft(), new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide, lights: true, fog: true, uniforms: litUniforms() }), count);
    const random = new Random(level.spec.seed + 9), place = new Matrix4(), turn = new Quaternion(), up = new Vector3(0, 1, 0), color = new Color(), base = paint(level.spec.ground!.paint);
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 4; tries++) {
      const angle = random.between(0, Math.PI * 2), away = Math.sqrt(random.next()) * reach, x = Math.cos(angle) * away, z = Math.sin(angle) * away, y = level.landAt(x, z);
      const steep = Math.max(Math.abs(level.landAt(x + 0.6, z) - y), Math.abs(level.landAt(x, z + 0.6) - y));
      if (steep > 0.4 || level.terrain!.pathAt(x, z) > 0.3 || level.surfaceAt(x, z) > y + 0.05 || level.spec.pools.some((pool) => y < pool.level + 0.25)) continue;
      const flower = random.chance(0.07), size = random.between(0.7, 1.4);
      this.setMatrixAt(placed, place.compose(new Vector3(x, y - 0.03, z), turn.setFromAxisAngle(up, random.between(0, 6.28)), new Vector3(size, size * random.between(0.7, 1.2), size)));
      this.setColorAt(placed++, flower ? color.copy(paint(random.pick(FLOWERS))) : color.copy(base).multiplyScalar(random.between(0.82, 1.12)));
    }
    this.count = placed;
    this.receiveShadow = true;
    this.frustumCulled = false;
  }

  /** A handful of blades that lean outwards. */
  private static tuft(): BufferGeometry {
    const places: number[] = [];
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4, x = Math.cos(angle), z = Math.sin(angle), from = 0.05 + (i % 3) * 0.05, tall = 0.28 + (i % 4) * 0.07;
      places.push(x * from - z * 0.045, 0, z * from + x * 0.045, x * from + z * 0.045, 0, z * from - x * 0.045, x * (from + 0.13), tall, z * (from + 0.13));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(places.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
    return geometry;
  }
}
