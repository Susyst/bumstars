import { Group, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { type Piece, radians } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";
import { MeshBuilder } from "../render/mesh_builder.ts";
import { materials, paint, shared } from "../render/materials.ts";
import { Sign } from "./sign.ts";

const DOORWAY = /* glsl */ `
uniform vec3 color;
uniform float time;
uniform sampler2D grain;
varying vec2 vUv;
void main() {
  vec2 middle = vUv - 0.5;
  float swirl = textureLod(grain, vec2(length(middle) * 0.7 - time * 0.12, atan(middle.y, middle.x) / 6.283 + length(middle) * 0.4), 0.0).a;
  float bands = floor(swirl * 6.0) / 6.0, edge = smoothstep(0.32, 0.5, max(abs(middle.x), abs(middle.y)));
  gl_FragColor = vec4(mix(color * 0.6, mix(color, vec3(1.0), 0.55) * 1.25, clamp((bands - 0.3) * 1.7 + edge * 0.6, 0.0, 1.0)), 1.0);
}`;

/** A gate to a fight. Walk into the light to travel. */
export class GateView extends Group {
  constructor(gate: Extract<Piece, { type: "gate" }>, assets: Assets) {
    super();
    const shape = assets.geometry("props/gate");
    const frame = new Mesh(shape, materials.prop);
    frame.castShadow = frame.receiveShadow = true;
    const door = new Mesh(new PlaneGeometry(5.4, 6.7), new ShaderMaterial({
      uniforms: { color: { value: paint(gate.paint) }, time: shared.time, grain: shared.grain }, fragmentShader: DOORWAY,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    }));
    door.position.set(0, 3.35, -0.4);
    const sign = new Sign(gate.title, 7, 1.3, gate.paint);
    sign.position.set(0, 7.6, 1.24);
    const trim = new MeshBuilder().paint(gate.paint);
    for (const side of [-1, 1]) trim.box(side * 4, 3.9, 1.28, 0.36, 3.4, 0.12).box(side * 5.2, 0.7, 0, 0.6, 0.35, 2.55);
    this.add(frame, new Mesh(shape, materials.outline), door, sign, new Mesh(trim.build(), materials.prop));
    this.position.set(gate.x, gate.y, gate.z);
    this.rotation.y = radians(gate.yaw ?? 0);
  }
}
