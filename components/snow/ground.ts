// The powder snow on the 3D desk. It's part of the wood's own material, so the
// paper, the card, the notebook and the pen lie on top of it with clean edges,
// and their real shadows and the lamp's real light fall on it.
//
// How thick it lies comes from one grey picture (drifts.ts). Where it's thin it
// breaks up into single grains instead of ending in an edge.

import * as THREE from "three";
import { DESK, deskView } from "@/lib/deskView";
import { drifts } from "./drifts";

// grains: speckles of a few sizes, in a picture that repeats without a seam.
// red = the fine grains, green = the soft clumps they gather in
function grains() {
  const N = 512;
  let seed = 5;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const speckle = (soft: number) => {
    let a = Float32Array.from({ length: N * N }, rand);
    for (let pass = 0; pass < 2; pass++)
      for (const step of [1, N]) {
        const b = new Float32Array(N * N);
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            let sum = 0;
            for (let k = -soft; k <= soft; k++) sum += step === 1 ? a[((x + k) & (N - 1)) + y * N] : a[x + ((y + k) & (N - 1)) * N];
            b[x + y * N] = sum;
          }
        a = b;
      }
    // spread it evenly from 0 to 1, so "half as thick" really covers half the wood
    const order = Uint32Array.from(a.keys()).sort((i, j) => a[i] - a[j]);
    order.forEach((i, rank) => (a[i] = rank / (N * N)));
    return a;
  };
  const fine = speckle(1);
  const clump = speckle(9);
  const bytes = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    bytes[i * 4] = fine[i] * 255;
    bytes[i * 4 + 1] = clump[i] * 255;
    bytes[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(bytes, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export class Ground {
  private snow = drifts();
  private map = new THREE.CanvasTexture(this.snow.picture);
  private uniforms = {
    uSnow: { value: this.map },
    uGrain: { value: grains() },
    uGone: { value: 0 },
    uNight: { value: 0 },
  };
  private touched = 0;
  private left = 0; // how many times it still has to settle
  private healed = 0;
  private stale = false;
  private shown = false;

  constructor(private redraw: () => void) {
    this.map.flipY = false;
    this.map.generateMipmaps = false;
    this.map.minFilter = THREE.LinearFilter;
  }

  // teach the wood to be snowed on
  settleOn(m: THREE.MeshStandardMaterial) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vOnDesk;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOnDesk = (modelMatrix * vec4(position, 1.0)).xz;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec2 vOnDesk;
uniform sampler2D uSnow;
uniform sampler2D uGrain;
uniform float uGone;
uniform float uNight;
vec3 powder = vec3(0.0);
float thick(vec2 p) {
  return texture2D(uSnow, (p - vec2(${DESK.x.toFixed(2)}, ${DESK.z.toFixed(2)})) / vec2(${DESK.w.toFixed(2)}, ${DESK.h.toFixed(2)})).r;
}`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
if (uGone < 1.0) {
  vec2 p = vOnDesk;
  // when the paper starts to fold, a breath of wind takes it, from left to right
  float gone = smoothstep(0.0, 1.0, uGone * 2.2 - (p.x + 4.0) / 8.0 * 1.2);
  float deep = thick(p) * (1.0 - gone);
  vec2 g1 = texture2D(uGrain, p * 0.66).rg;
  vec2 g2 = texture2D(uGrain, mat2(0.8, 0.6, -0.6, 0.8) * p * 0.17 + 0.37).rg;
  // a grain lies here if the snow is thicker than this spot's own number
  float spot = g1.r * 0.72 + g1.g * 0.1 + g2.g * 0.18;
  float soft = mix(0.1, 0.24, uNight);
  float grain = smoothstep(spot - soft, spot + soft, deep * 1.42 - 0.26);
  // and a thin breath of frost under the grains, so it fades out softly
  float frost = smoothstep(0.1, 0.8, deep) * mix(0.8, 0.9, uNight);
  float lies = grain + frost * (1.0 - grain);
  if (lies > 0.002) {
    const float d = 0.05;
    float full = smoothstep(0.55, 0.95, deep);
    // the light catches the sides of a line drawn in it, and its soft lumps
    vec2 slope = vec2(thick(p - vec2(d, 0.0)) - thick(p + vec2(d, 0.0)), thick(p - vec2(0.0, d)) - thick(p + vec2(0.0, d))) * 0.55;
    vec2 e = vec2(0.02, 0.0);
    slope += vec2(texture2D(uGrain, p * 0.17 - e).g - texture2D(uGrain, p * 0.17 + e).g, texture2D(uGrain, p * 0.17 - e.yx).g - texture2D(uGrain, p * 0.17 + e.yx).g) * 0.3 * full;
    vec3 up = normalize(vec3(slope.x, 1.0, slope.y));
    normal = normalize(mix(normal, normalize((viewMatrix * vec4(up, 0.0)).xyz), lies));
    // thin snow lets a little of the wood through; between the grains it's in shade
    vec3 white = mix(vec3(0.86, 0.88, 0.92), vec3(0.93, 0.94, 0.96), full) * (0.95 + 0.05 * g1.r);
    // at night the far side of the desk is out of the lamp's light, behind the menu
    white *= mix(1.0, mix(0.02, 0.88, pow(smoothstep(-1.5, 0.5, p.y), 1.5)), uNight);
    // light scatters about inside snow, so it stays bright where wood goes dark
    powder = white * lies * mix(vec3(0.34, 0.35, 0.37), vec3(0.075, 0.085, 0.125), uNight);
    diffuseColor.rgb = mix(diffuseColor.rgb, white, lies * mix(0.86, 1.0, full));
    roughnessFactor = 1.0;
  }
}`,
        );
      s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\ntotalEmissiveRadiance += powder;");
    };
    m.customProgramCacheKey = () => "powder";
    m.needsUpdate = true;
  }

  // is the desk on screen?
  show(on: boolean) {
    this.shown = on;
  }

  // each time the desk is about to draw
  update() {
    const p = deskView.p;
    this.uniforms.uGone.value = Math.min(1, Math.max(0, (p - 0.008) / 0.07));
    this.uniforms.uNight.value = deskView.night ? 1 : 0;
    if (this.stale) this.map.needsUpdate = true;
    this.stale = false;
  }

  get visible() {
    return this.shown;
  }
  // is there snow on the desk to draw in right now?
  get open() {
    return this.shown && deskView.p < 0.05;
  }

  // the spot on the desk behind a point on the screen
  private spot(x: number, y: number) {
    const m = deskView.back;
    const nx = (x / window.innerWidth) * 2 - 1;
    const ny = 1 - (y / window.innerHeight) * 2;
    const see = (z: number) => {
      const w = m[3] * nx + m[7] * ny + m[11] * z + m[15];
      return [0, 1, 2].map((i) => (m[i] * nx + m[i + 4] * ny + m[i + 8] * z + m[i + 12]) / w);
    };
    const a = see(-1);
    const b = see(1);
    const t = a[1] / (a[1] - b[1]);
    return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t] as const;
  }

  draw(x: number, y: number) {
    this.snow.draw(...this.spot(x, y));
    this.stale = true;
  }
  lift() {
    this.snow.lift();
  }
  puff(x: number, y: number) {
    this.snow.puff(...this.spot(x, y));
    this.stale = true;
  }
  // called by the weather. While a hand is at work the desk draws every frame; then
  // the snow settles back, a few frames a second, and the desk rests again.
  refresh(busy: boolean) {
    const now = performance.now();
    if (busy) {
      this.touched = now;
      this.left = 50;
    } else if (this.left > 0 && now - this.touched > 900 && now - this.healed > 160) {
      this.snow.heal();
      this.stale = true;
      this.healed = now;
      this.left--;
    }
    if (this.stale && this.shown) this.redraw();
  }
}
