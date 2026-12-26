import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from "three";
import type { GroundSpec, Terrain } from "@bumstars/shared";
import { litUniforms, paint } from "../render/materials.ts";
import { TOON_LIGHT } from "../render/toon.glsl.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute float path;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying vec3 vUp;
varying float vPath;
void main() {
  vec3 transformedNormal = normalMatrix * normal;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;
  vNormal = transformedNormal; vUp = normal; vView = -mvPosition.xyz; vWorld = worldPosition.xyz; vPath = path;
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */ `
${TOON_LIGHT}
uniform sampler2D grain;
uniform vec3 flatColor;
uniform vec3 cliffColor;
uniform vec3 pathColor;
varying vec3 vWorld;
varying vec3 vUp;
varying float vPath;
void main() {
  float broad = texture2D(grain, vWorld.xz * 0.018).a, middle = texture2D(grain, vWorld.xz * 0.09 + 0.3).a, fine = texture2D(grain, vWorld.xz * 0.45).a;
  float cloud = broad * 0.5 + middle * 0.35 + fine * 0.15;
  // Two flat tones with a painted border between them, like brush strokes.
  vec3 color = flatColor * mix(0.86, 1.08, smoothstep(0.47, 0.51, cloud));
  color = mix(color, flatColor * 1.2, smoothstep(0.58, 0.6, cloud) * 0.5);
  float path = smoothstep(0.42, 0.5, vPath + (middle - 0.5) * 0.5);
  color = mix(color, pathColor * mix(0.92, 1.06, smoothstep(0.46, 0.52, middle)), path);
  float steep = smoothstep(0.80, 0.76, normalize(vUp).y + (middle - 0.5) * 0.12);
  // Cliffs show layers of rock.
  float bend = vWorld.y * 0.26 + broad * 3.2 + middle * 0.9, layer = smoothstep(0.42, 0.5, fract(bend)) * smoothstep(1.0, 0.92, fract(bend));
  float calm = smoothstep(50.0, 130.0, vView.z);
  color = mix(color, cliffColor * mix(0.80, 1.08, mix(layer, 0.6, calm)), steep);
  gl_FragColor = vec4(toonLight(color, normalize(vNormal), 0.03, 0.0, (fine - 0.5) * 0.2, 1.0), 1.0);
  #include <fog_fragment>
}`;

/** The land. Its triangles are the ones that the game rules use, so feet touch what is drawn. */
export class TerrainView extends Mesh<BufferGeometry, ShaderMaterial> {
  constructor(terrain: Terrain, spec: GroundSpec) {
    super(TerrainView.shape(terrain), new ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, fog: true,
      uniforms: litUniforms({ flatColor: { value: paint(spec.paint) }, cliffColor: { value: paint(spec.cliff) }, pathColor: { value: paint(spec.path ?? spec.paint) } }),
    }));
    this.receiveShadow = true;
    this.castShadow = true;
  }

  private static shape({ cells, half, heights, paths }: Terrain): BufferGeometry {
    const places = new Float32Array(cells * cells * 3), normals = new Float32Array(cells * cells * 3);
    const corners = new Uint32Array((cells - 1) * (cells - 1) * 6);
    const height = (column: number, row: number) => heights[Math.min(Math.max(row, 0), cells - 1) * cells + Math.min(Math.max(column, 0), cells - 1)];
    let next = 0;
    for (let row = 0; row < cells; row++) {
      for (let column = 0; column < cells; column++) {
        const at = row * cells + column;
        places.set([column - half, heights[at], row - half], at * 3);
        const dx = height(column - 1, row) - height(column + 1, row), dz = height(column, row - 1) - height(column, row + 1), long = Math.hypot(dx, 2, dz);
        normals.set([dx / long, 2 / long, dz / long], at * 3);
        if (column === cells - 1 || row === cells - 1) continue;
        corners.set([at, at + cells, at + 1, at + cells + 1, at + 1, at + cells], next);
        next += 6;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(places, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3));
    geometry.setAttribute("path", new BufferAttribute(paths, 1));
    geometry.setIndex(new BufferAttribute(corners, 1));
    return geometry;
  }
}
