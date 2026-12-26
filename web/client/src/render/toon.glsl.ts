/** The look of everything solid, as shader code: comic-book light with one firm edge between light and shadow. */
export const SURFACE_COUNT = 24;

export const TOON_VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
attribute vec4 color;
#ifndef USE_UV1
attribute vec2 uv1;
#endif
uniform float swayPower;
uniform float time;
varying vec3 vRest;
varying vec3 vRestNormal;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPaint;
varying float vCavity;
flat varying int vSurface;

void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 placed = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    placed = instanceMatrix * placed;
  #endif
  vec4 world = modelMatrix * placed;
  vSurface = int(color.a * 255.0 + 0.5);
  #ifdef SWAY
    // Leaves move in the wind, more at the top.
    if (vSurface == LEAF) {
      float gust = sin(time * 1.3 + world.x * 0.25 + world.z * 0.2) + 0.5 * sin(time * 3.1 + world.x * 0.9 + world.y);
      world.xz += vec2(gust, gust * 0.6) * swayPower * clamp(transformed.y * 0.2, 0.0, 1.0);
    }
  #endif
  vec4 worldPosition = world;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  vRest = vec3(uv, uv1.x);
  vCavity = uv1.y;
  vRestNormal = normal;
  vWorld = world.xyz;
  vNormal = normalize(transformedNormal);
  vView = -mvPosition.xyz;
  vPaint = pow(color.rgb, vec3(2.2));
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;

/** Shared by everything that the sun shines on. */
export const TOON_LIGHT = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <fog_pars_fragment>
uniform vec3 shadeTint;
uniform vec3 skyLight;
uniform vec3 groundLight;
varying vec3 vNormal;
varying vec3 vView;

float sunOpen() {
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if (receiveShadow) {
      DirectionalLightShadow s = directionalLightShadows[0];
      return smoothstep(0.35, 0.6, getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]));
    }
  #endif
  return 1.0;
}

/** brush makes the edge of the shadow look painted. */
vec3 toonLight(vec3 color, vec3 normal, float shine, float metal, float brush, float open) {
  vec3 sun = directionalLights[0].direction, view = normalize(vView);
  float facing = dot(normal, sun) + brush, bright = sunOpen();
  float lit = (smoothstep(0.02, 0.09, facing) * 0.86 + smoothstep(0.5, 0.62, facing) * 0.14) * bright;
  // Shadows keep the paint's own hue and grow richer instead of greyer.
  float brightest = max(max(color.r, color.g), max(color.b, 0.02));
  vec3 rich = pow(max(color, vec3(0.002)) / brightest, vec3(0.45));
  vec3 result = color * mix(shadeTint * rich, vec3(1.0), lit) * directionalLights[0].color * (1.0 - metal * 0.3);
  vec3 worldNormal = inverseTransformDirection(normal, viewMatrix);
  result += color * mix(groundLight, skyLight, worldNormal.y * 0.5 + 0.5) * open * (1.0 - metal * 0.45);
  float power = mix(8.0, 90.0, shine * shine);
  float spark = smoothstep(0.45, 0.6, pow(clamp(dot(normal, normalize(sun + view)), 0.0, 1.0), power)) * smoothstep(0.1, 0.35, shine) * (0.12 + shine * 0.45);
  result += spark * mix(vec3(1.0), color * 2.2, metal) * open * bright * step(0.0, facing);
  // A made-up reflection: bright sky above, a dark band at the horizon, pale ground below.
  vec3 bounce = inverseTransformDirection(reflect(-view, normal), viewMatrix);
  vec3 mirror = mix(vec3(0.05, 0.06, 0.12), skyLight * 1.9, smoothstep(0.0, 0.55, bounce.y));
  mirror = mix(mirror, groundLight * 1.4, smoothstep(-0.05, -0.6, bounce.y));
  float edgeOn = pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), 4.0);
  return result + mirror * mix(vec3(0.05 + edgeOn * 0.35), color * 1.3 + edgeOn * 0.25, metal) * shine * open;
}`;

export const TOON_FRAGMENT = /* glsl */ `
${TOON_LIGHT}
uniform vec4 looks[${SURFACE_COUNT}];
uniform vec4 grains[${SURFACE_COUNT}];
uniform vec4 grainFit[${SURFACE_COUNT}];
uniform sampler2D grain;
uniform float rimLight;
uniform vec4 flash;
varying vec3 vRest;
varying vec3 vRestNormal;
varying vec3 vWorld;
varying vec3 vPaint;
varying float vCavity;
flat varying int vSurface;

// The grain seen from three sides, blended by which way the surface faces.
vec4 grainAt(vec3 spot, vec3 facing) {
  vec3 share = pow(abs(facing), vec3(4.0));
  share /= share.x + share.y + share.z + 0.0001;
  return texture2D(grain, spot.zy) * share.x + texture2D(grain, spot.xz) * share.y + texture2D(grain, spot.xy) * share.z;
}

void main() {
  vec4 look = looks[vSurface], fit = grainFit[vSurface];
  vec3 color = vPaint, facing = normalize(vRestNormal);
  float close = 1.0 - smoothstep(6.0, 24.0, vView.z);
  float height = dot(grainAt(vRest * fit.x, facing), grains[vSurface]);
  float dirt = grainAt(vRest * 0.8 + 0.37, facing).a;
  // Hollows are darker, and grain only shows from close by.
  float hollow = smoothstep(0.5, 0.05, vCavity) * fit.w;
  color *= 1.0 + (height - 0.5) * 0.55 * min(fit.y + 0.08, 1.0) * (0.35 + close * 0.65);
  color *= 1.0 + (dirt - 0.5) * 0.6 * fit.z;
  color *= mix(vec3(1.0), vec3(0.62, 0.50, 0.66), hollow * (1.0 - look.z));
  vec3 normal = normalize(vNormal);
  float open = mix(1.0, 0.35, hollow);
  vec3 result = toonLight(color, normal, look.x * (1.0 - hollow * 0.6), look.y, (dirt - 0.5) * 0.22, open);
  // Outlined models catch a little extra light on their edge, so that fighters stand out.
  float up = inverseTransformDirection(normal, viewMatrix).y;
  float rim = rimLight * smoothstep(0.62, 0.70, 1.0 - clamp(dot(normal, normalize(vView)), 0.0, 1.0)) * smoothstep(-0.1, 0.3, up);
  result += skyLight * (color * 1.2 + 0.2) * rim * open;
  result = mix(result, color * 1.9, look.z);
  gl_FragColor = vec4(mix(result, flash.rgb, flash.a), 1.0);
  #include <fog_fragment>
}`;

/** A slightly larger dark copy behind a model, which shows as a clean line around it. */
export const OUTLINE_VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
attribute vec4 color;
uniform float outlined[${SURFACE_COUNT}];
uniform float width;
varying vec3 vInk;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 placed = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    placed = instanceMatrix * placed;
  #endif
  vec4 mvPosition = modelViewMatrix * placed;
  // Constant width on screen, but never thicker than a few centimetres.
  mvPosition.xyz += normalize(transformedNormal) * min(width * length(mvPosition.xyz), 0.03) * outlined[int(color.a * 255.0 + 0.5)];
  gl_Position = projectionMatrix * mvPosition;
  vec3 paint = pow(color.rgb, vec3(2.2));
  vInk = mix(vec3(0.009, 0.007, 0.025), paint * paint * 0.3, 0.45);
  #include <fog_vertex>
}`;

export const OUTLINE_FRAGMENT = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
varying vec3 vInk;
void main() {
  gl_FragColor = vec4(vInk, 1.0);
  #include <fog_fragment>
}`;
