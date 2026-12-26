import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from "three";
import { type Level, type PoolSpec, poolDistance } from "@bumstars/shared";
import { fogUniforms } from "../render/materials.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute float depth;
varying float vDepth;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  vWorld = world.xyz; vDepth = depth;
  #include <fog_vertex>
}`;

const SHARED = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform float time;
uniform sampler2D grain;
varying float vDepth;
varying vec3 vWorld;
vec2 corner(vec2 cell) { return fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5); }
// How close a spot is to the border between its two nearest cells.
float ripple(vec2 at, float speed) {
  vec2 cell = floor(at);
  float nearest = 8.0, second = 8.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 other = vec2(float(x), float(y));
    vec2 point = other + 0.5 + 0.38 * sin(time * speed + 6.283 * corner(cell + other)) - fract(at);
    float away = dot(point, point);
    second = away < nearest ? nearest : min(second, away);
    nearest = min(nearest, away);
  }
  return sqrt(second) - sqrt(nearest);
}`;

const WATER = /* glsl */ `
${SHARED}
void main() {
  float far = smoothstep(40.0, 150.0, length(vWorld.xz - cameraPosition.xz));
  float line = 1.0 - smoothstep(0.04, 0.1, ripple(vWorld.xz * 0.22, 0.7));
  float swell = 0.5 + 0.5 * sin(vWorld.x * 0.09 + time * 0.5) * sin(vWorld.z * 0.07 - time * 0.4);
  vec3 color = mix(vec3(0.10, 0.62, 0.72), vec3(0.03, 0.27, 0.62), smoothstep(0.1, 1.7, vDepth)) * mix(0.9, 1.08, swell);
  color = mix(color, vec3(0.68, 0.92, 1.0), line * 0.42 * (1.0 - far));
  // Foam laps at everything that stands out of the water.
  float edge = vDepth + (texture2D(grain, vWorld.xz * 0.12 + time * 0.01).a - 0.5) * 0.35 + sin(time * 1.4 + vWorld.x * 0.3) * 0.05;
  color = mix(color, vec3(0.93, 0.99, 1.0), max(smoothstep(0.2, 0.14, edge), smoothstep(0.03, 0.0, abs(edge - 0.42)) * 0.6));
  // The sky shines on it at a low angle.
  vec3 view = normalize(cameraPosition - vWorld);
  float glance = pow(1.0 - clamp(view.y, 0.0, 1.0), 4.0);
  gl_FragColor = vec4(mix(color, vec3(0.62, 0.86, 1.0), glance * 0.55), mix(0.72, 0.94, smoothstep(0.0, 1.2, vDepth)));
  #include <fog_fragment>
}`;

const LAVA = /* glsl */ `
${SHARED}
void main() {
  vec2 flow = vWorld.xz * 0.16 + vec2(time * 0.02, time * 0.013);
  float warp = texture2D(grain, flow * 0.3).a;
  float crack = ripple(flow + warp * 0.8, 0.25);
  float crust = smoothstep(0.10, 0.22, crack - (texture2D(grain, flow * 1.4).a - 0.5) * 0.25);
  crust *= smoothstep(0.15, 0.6, vDepth);
  float pulse = 0.85 + 0.15 * sin(time * 1.3 + vWorld.x * 0.2 + vWorld.z * 0.17);
  vec3 hot = mix(vec3(2.1, 0.42, 0.04), vec3(2.6, 1.25, 0.2), smoothstep(0.12, 0.0, crack)) * pulse;
  gl_FragColor = vec4(mix(hot, vec3(0.42, 0.07, 0.05), crust * 0.86), 1.0);
  #include <fog_fragment>
}`;

const looks = {
  water: new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: WATER, fog: true, transparent: true, depthWrite: false, uniforms: fogUniforms() }),
  lava: new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: LAVA, fog: true, uniforms: fogUniforms() }),
};

/** A lake, a river of lava or the sea. Knows how deep it is everywhere, for the foam along its edge. */
export class PoolView extends Mesh {
  constructor(pool: PoolSpec, level: Level) {
    super(PoolView.shape(pool, level), looks[pool.kind]);
  }

  private static shape(pool: PoolSpec, level: Level): BufferGeometry {
    const end = pool.to ?? pool, reach = pool.radius + 1;
    const step = pool.radius > 150 ? 8 : pool.radius > 20 ? 1 : 0.75;
    const [left, right] = [Math.min(pool.x, end.x) - reach, Math.max(pool.x, end.x) + reach], [back, front] = [Math.min(pool.z, end.z) - reach, Math.max(pool.z, end.z) + reach];
    const columns = Math.ceil((right - left) / step) + 1, rows = Math.ceil((front - back) / step) + 1;
    const places: number[] = [], depths: number[] = [], corners: number[] = [];
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      const x = left + column * step, z = back + row * step;
      places.push(x, pool.level, z);
      depths.push(Math.min(pool.level - level.landAt(x, z), 9));
    }
    for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) {
      const at = row * columns + column, four = [at, at + 1, at + columns, at + columns + 1];
      if (four.every((corner) => depths[corner] < -0.3 || poolDistance(pool, places[corner * 3], places[corner * 3 + 2]) > reach)) continue;
      corners.push(at, at + columns, at + 1, at + columns + 1, at + 1, at + columns);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
    geometry.setAttribute("depth", new BufferAttribute(new Float32Array(depths), 1));
    geometry.setIndex(corners);
    return geometry;
  }
}
