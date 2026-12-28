// Snow on the desk. It lies in drifts on the wood and on top of everything on it;
// more keeps falling, and the mouse sweeps it aside.
//
// How deep the snow lies is one grey picture seen from above (white = deep).
// Every material on the desk looks itself up in that picture and turns to snow
// where it's deep enough, so the snow follows the pen, the book and the card.
// Sweeping paints the picture black with a white ridge on either side; each
// flake that lands paints a little of the original snow back.

import * as THREE from "three";
import type { Daytime } from "@/lib/daytime";

// the piece of desk the picture covers, in the scene's units
const X0 = -7;
const Z0 = -5.2;
const WIDE = 14;
const DEEP = 10.4;
const PX = 1024 / WIDE; // pixels for one unit

const FLAKES = 340;
const BITS = 160; // the powder that's thrown up when you sweep
const TOP = 5.2; // flakes start this high

function sheetOfNoise(size: number, layers: [number, number][]) {
  // soft, repeating noise: a few layers of blurred dots
  const n = new Float32Array(size * size);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [cells, amount] of layers) {
    const g = Array.from({ length: cells * cells }, rand);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const v = (y / size) * cells;
        const i = Math.floor(u);
        const j = Math.floor(v);
        const s = (u - i) ** 2 * (3 - 2 * (u - i));
        const t = (v - j) ** 2 * (3 - 2 * (v - j));
        const at = (a: number, b: number) => g[(a % cells) + (b % cells) * cells];
        n[x + y * size] += amount * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
      }
  }
  return n;
}

function pictures() {
  const noise = sheetOfNoise(256, [[5, 0.72], [10, 0.28]]); // the shape of the drifts
  const lumps = sheetOfNoise(256, [[8, 0.62], [19, 0.38]]); // the bumps on top
  const dot = (x: number, y: number) => noise[(x & 255) + (y & 255) * 256];
  const at = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const s = x - i;
    const t = y - j;
    return (dot(i, j) * (1 - s) + dot(i + 1, j) * s) * (1 - t) + (dot(i, j + 1) * (1 - s) + dot(i + 1, j + 1) * s) * t;
  };
  const W = 1024;
  const H = Math.round(DEEP * PX);
  const make = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  // the snow as it lies when you arrive: thin where the sheet is, banked up around it
  const base = make();
  const bg = base.getContext("2d")!;
  const img = bg.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const wx = X0 + x / PX;
      const wz = Z0 + y / PX;
      const out = Math.hypot((wx + 0.1) / 3.9, (wz - 0.25) / 2.7);
      const drift = at(x * 0.42 + 30, y * 0.42 + 90);
      // steep at the edge, so a drift ends in a clean bank instead of thinning out like mist
      const v = Math.max(0.05, Math.min(0.92, 0.46 + (out * 0.56 + (drift - 0.5) * 1.15 - 0.35) * 3.4));
      const p = (x + y * W) * 4;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v * 255;
      img.data[p + 3] = 255;
    }
  bg.putImageData(img, 0, 0);
  const live = make();
  const g = live.getContext("2d")!;
  g.drawImage(base, 0, 0);
  const map = new THREE.CanvasTexture(live);
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;

  const bytes = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < lumps.length; i++) bytes.fill(lumps[i] * 255, i * 4, i * 4 + 4);
  const grain = new THREE.DataTexture(bytes, 256, 256);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.minFilter = grain.magFilter = THREE.LinearFilter;
  grain.needsUpdate = true;
  return { base, g, map, grain };
}

// a round soft brush, ready to stamp
function brush(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) r.addColorStop(at, colour);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return c;
}

type Shared = { uSnow: { value: THREE.Texture }; uGrain: { value: THREE.Texture }; uSheet: { value: number }; uTint: { value: THREE.Color }; uNight: { value: number }; uClear: { value: number } };

// Teach one material to be snowed on.
// "edges": keep the middle clear, so anything written there can be read.
function letItSettle(m: THREE.MeshStandardMaterial, shared: Shared, kind: "all" | "edges" | "sheet") {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSnowAt;\nvarying vec3 vSnowUp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSnowAt = (modelMatrix * vec4(position, 1.0)).xyz;\nvSnowUp = mat3(modelMatrix) * objectNormal;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vSnowAt;
varying vec3 vSnowUp;
uniform sampler2D uSnow;
uniform sampler2D uGrain;
uniform float uSheet;
uniform vec3 uTint;
uniform float uNight;
uniform float uClear;
float snowCover = 0.0;
vec3 snowGlow = vec3(0.0);
float snowDeep(vec2 p) {
  float h = texture2D(uSnow, (p - vec2(${X0.toFixed(2)}, ${Z0.toFixed(2)})) / vec2(${WIDE.toFixed(2)}, ${DEEP.toFixed(2)})).r;
  return h - uClear + (texture2D(uGrain, p * 0.3).r - 0.5) * 0.2 + (texture2D(uGrain, p * 1.1).r - 0.5) * 0.05;
}`,
      )
      .replace(
        "#include <clearcoat_normal_fragment_maps>",
        `#include <clearcoat_normal_fragment_maps>
{
  vec2 p = vSnowAt.xz;
  float deep = snowDeep(p);
  float keep = 1.0;
  ${
    kind === "all" || !m.map
      ? ""
      : `vec2 e = abs(vMapUv - 0.5);
  keep = smoothstep(${kind === "sheet" ? "0.465, 0.505" : "0.445, 0.5"}, max(e.x, e.y) + (texture2D(uGrain, p * 0.33).r - 0.5) * 0.1);`
  }
  ${kind === "sheet" ? "keep *= uSheet;" : ""}
  float body = deep * mix(0.35, 1.0, keep) * step(0.001, keep);
  float up = smoothstep(0.25, 0.75, normalize(vSnowUp).y);
  snowCover = smoothstep(0.445, 0.485, body) * up;
  // a soft dark line where the snow meets what it lies on
  diffuseColor.rgb *= 1.0 - 0.38 * smoothstep(0.33, 0.45, body) * up;
  if (snowCover > 0.001) {
    const float d = 0.03;
    // it rounds off at the edge like a bank, and is nearly flat on top
    float l = snowDeep(p - vec2(d, 0.0));
    float r = snowDeep(p + vec2(d, 0.0));
    float t = snowDeep(p - vec2(0.0, d));
    float b = snowDeep(p + vec2(0.0, d));
    float round_ = mix(5.2, 1.5, smoothstep(0.45, 0.72, body));
    vec3 lie = normalize(vec3((l - r) * round_, 1.0, (t - b) * round_));
    normal = normalize(mix(normal, normalize((viewMatrix * vec4(lie, 0.0)).xyz), snowCover));
    float bank = smoothstep(0.445, 0.6, body);
    // at night the far side of the desk falls out of the lamp's light (and the menu stays readable)
    float dusk = 1.0 - uNight * 0.84 * smoothstep(-0.95, -1.6, p.y);
    vec3 snow = uTint * mix(vec3(0.8, 0.85, 0.96), vec3(1.0), bank) * dusk;
    diffuseColor.rgb = mix(diffuseColor.rgb, snow, snowCover);
    snowGlow = snow * snowCover * mix(0.16, 0.035, uNight);
    // a few crystals catch the lamp
    vec2 c = floor(p * 90.0);
    float glint = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
    diffuseColor.rgb += step(0.9965, glint) * 0.45 * bank * dusk;
    roughnessFactor = mix(roughnessFactor, 0.96, snowCover);
    metalnessFactor = mix(metalnessFactor, 0.0, snowCover);
  }
}`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>
totalEmissiveRadiance += snowGlow; // light that scatters inside the snow
#ifdef USE_CLEARCOAT
  material.clearcoat *= 1.0 - snowCover;
#endif`,
      );
  };
  m.customProgramCacheKey = () => `snow-${kind}-${m.map ? 1 : 0}`;
  m.needsUpdate = true;
}

const POINTS = {
  vertexShader: `
attribute float size;
attribute float fade;
varying float vFade;
uniform float uScale;
void main() {
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * at;
  gl_PointSize = size * uScale / -at.z;
  vFade = fade;
}`,
  fragmentShader: `
varying float vFade;
uniform vec3 uTint;
uniform float uSoft;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.25, r) * vFade;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uTint, a);
  #include <colorspace_fragment>
}`,
};

const hit = new THREE.Vector3();
const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.03);

function makeAir() {
  const n = FLAKES + BITS;
  const a = { pos: new Float32Array(n * 3), size: new Float32Array(n), fade: new Float32Array(n), vel: new Float32Array(n * 3), sway: new Float32Array(n), next: 0 };
  for (let i = 0; i < FLAKES; i++) {
    a.pos[i * 3] = -5 + Math.random() * 10;
    a.pos[i * 3 + 1] = Math.random() * TOP;
    a.pos[i * 3 + 2] = -3.8 + Math.random() * 7;
    a.size[i] = 0.022 + Math.random() ** 3 * 0.05;
    a.sway[i] = Math.random() * 6.3;
    a.vel[i * 3 + 1] = -(0.42 + Math.random() * 0.5);
  }
  return a;
}

export class SnowField {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pic = pictures();
  private air = makeAir();
  private hand = { on: false, x: 0, z: 0, moved: performance.now(), press: false, wind: 0 };
  private stale = false;
  private beat = 0;
  private sweep = brush(64, [[0, "rgba(0,0,0,.95)"], [0.55, "rgba(0,0,0,.8)"], [1, "rgba(0,0,0,0)"]]);
  private ridge = brush(96, [[0, "rgba(255,255,255,0)"], [0.52, "rgba(255,255,255,0)"], [0.7, "rgba(255,255,255,.2)"], [1, "rgba(255,255,255,0)"]]);
  private shared: Shared;

  // still: for people who asked for less motion. The snow lies there and can be
  // swept, but nothing falls.
  constructor(
    time: Daytime,
    private still: boolean,
  ) {
    const night = time === "night";
    this.shared = {
      uSnow: { value: this.pic.map },
      uGrain: { value: this.pic.grain },
      uSheet: { value: 1 },
      uTint: { value: new THREE.Color(night ? "#e3e8f6" : "#fbfcff") },
      uNight: { value: night ? 1 : 0 },
      uClear: { value: 0 },
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.air.pos, 3));
    g.setAttribute("size", new THREE.BufferAttribute(this.air.size, 1));
    g.setAttribute("fade", new THREE.BufferAttribute(this.air.fade, 1));
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        ...POINTS,
        uniforms: { uScale: { value: 1 }, uTint: { value: new THREE.Color(night ? "#e9eeff" : "#ffffff") } },
        transparent: true,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
    this.points.raycast = () => {}; // never in the way of a click
  }

  // teach what's on the desk to be snowed on
  settleOn(scene: THREE.Scene) {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mesh.isMesh || !m?.isMeshStandardMaterial || (m.transparent && !m.alphaTest)) return;
      letItSettle(m, this.shared, mesh.userData.snow ?? "all");
    });
  }
  moved() {
    this.hand.moved = performance.now();
  }
  pressed() {
    this.hand.press = true;
    this.moved();
  }
  left() {
    this.hand.on = false;
  }
  dispose() {
    this.pic.map.dispose();
    this.pic.grain.dispose();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }

  private throwUp(x: number, z: number, n: number, dx: number, dz: number, force: number) {
    const air = this.air;
    for (let k = 0; k < n; k++) {
      const i = FLAKES + (air.next++ % BITS);
      const a = Math.random() * 6.3;
      const f = force * (0.3 + Math.random());
      air.pos.set([x + Math.cos(a) * 0.1, 0.06, z + Math.sin(a) * 0.1], i * 3);
      air.vel.set([Math.cos(a) * f * 0.7 + dx, 0.5 + Math.random() * force * 1.3, Math.sin(a) * f * 0.7 + dz], i * 3);
      air.size[i] = 0.014 + Math.random() * 0.03;
      air.fade[i] = 1;
    }
  }

  // One frame. p is how far the page has scrolled through the fold.
  // Says whether anything is still moving, so the desk knows to keep drawing.
  step(p: number, elapsed: number, camera: THREE.PerspectiveCamera, pointer: THREE.Vector2, height: number, dpr: number): boolean {
    const { shared, still, pic, air } = this;
    const { sweep, ridge } = this;
    const dt = Math.min(elapsed, 1 / 30);
    const now = performance.now();
    // the sheet shakes its snow off as it starts to fold
    // and the drifts draw back, to leave room for the words
    shared.uClear.value = 0.8 * THREE.MathUtils.smoothstep(p, 0.02, 0.1);
    const was = shared.uSheet.value;
    shared.uSheet.value = 1 - THREE.MathUtils.smoothstep(p, 0.012, 0.05);
    if (was === 1 && shared.uSheet.value < 1 && !still)
      for (let k = 0; k < 14; k++) this.throwUp(-1.45 + Math.random() * 2.2, k % 2 ? 1.6 : -1.4, 4, 0, k % 2 ? 0.5 : -0.5, 0.6);

    const h = this.hand;
    let painted = false;
    const stamp = (what: HTMLCanvasElement, x: number, z: number, r: number) => {
      pic.g.drawImage(what, (x - r - X0) * PX, (z - r - Z0) * PX, r * 2 * PX, r * 2 * PX);
      painted = true;
    };

    // ----- sweeping -----
    if (p < 0.06 && now - h.moved < 120) {
      ray.setFromCamera(pointer, camera);
      if (ray.ray.intersectPlane(ground, hit)) {
        if (!h.on) Object.assign(h, { on: true, x: hit.x, z: hit.z });
        const dx = hit.x - h.x;
        const dz = hit.z - h.z;
        const far = Math.hypot(dx, dz);
        if (far > 0.02) {
          const steps = Math.min(60, Math.ceil(far / 0.06));
          for (let i = 1; i <= steps; i++) {
            const x = h.x + (dx * i) / steps;
            const z = h.z + (dz * i) / steps;
            stamp(ridge, x + (dx / far) * 0.05, z + (dz / far) * 0.05, 0.33 + Math.random() * 0.1);
            stamp(sweep, x, z, 0.25);
          }
          h.wind = THREE.MathUtils.clamp(h.wind + dx * 0.5, -1.2, 1.2);
          if (!still) this.throwUp(hit.x, hit.z, Math.min(5, Math.ceil(far * 14)), (dx / far) * Math.min(1.1, far * 5), (dz / far) * Math.min(1.1, far * 5), 0.45);
          h.x = hit.x;
          h.z = hit.z;
        }
        if (h.press) {
          // a click puffs a hole in it
          for (let k = 0; k < 5; k++) stamp(ridge, hit.x, hit.z, 0.72);
          for (let k = 0; k < 3; k++) stamp(sweep, hit.x, hit.z, 0.52);
          if (!still) this.throwUp(hit.x, hit.z, 46, 0, 0, 1.7);
        }
      }
    }
    h.press = false;
    h.wind *= Math.exp(-dt * 1.4);

    // ----- falling -----
    // it lets up when nobody has touched the desk for a while, so the desk can rest
    const snowing = !still && p < 0.1 && now - h.moved < 60000;
    let flying = 0;
    for (let i = 0; i < FLAKES + BITS; i++) {
      const j = i * 3;
      if (i < FLAKES) {
        air.sway[i] += dt * 1.1;
        air.pos[j] += (Math.sin(air.sway[i]) * 0.14 + 0.1 + h.wind * 0.7) * dt;
        air.pos[j + 1] += air.vel[j + 1] * dt;
        air.pos[j + 2] += Math.cos(air.sway[i] * 0.8) * 0.1 * dt;
        const y = air.pos[j + 1];
        if (y < 0.03) {
          if (air.fade[i] > 0) {
            // it lands, and a little of the snow comes back
            const r = 0.16 + Math.random() * 0.2;
            const sx = (air.pos[j] - r - X0) * PX;
            const sz = (air.pos[j + 2] - r - Z0) * PX;
            const g = pic.g;
            g.save();
            g.globalAlpha = 0.22;
            g.beginPath();
            g.arc(sx + r * PX, sz + r * PX, r * PX, 0, 6.3);
            g.clip();
            g.drawImage(pic.base, sx, sz, r * 2 * PX, r * 2 * PX, sx, sz, r * 2 * PX, r * 2 * PX);
            g.restore();
            painted = true;
          }
          if (snowing) {
            air.pos[j] = -5.4 + Math.random() * 10.4;
            air.pos[j + 1] = TOP;
            air.pos[j + 2] = -3.8 + Math.random() * 7;
          } else {
            air.fade[i] = 0;
            continue;
          }
        }
        flying++;
        air.fade[i] = Math.min(1, (TOP - air.pos[j + 1]) * 1.2) * 0.92;
      } else if (air.fade[i] > 0) {
        air.vel[j + 1] -= 3.4 * dt;
        const slow = Math.exp(-dt * 1.6);
        air.vel[j] *= slow;
        air.vel[j + 2] *= slow;
        for (let k = 0; k < 3; k++) air.pos[j + k] += air.vel[j + k] * dt;
        if (air.pos[j + 1] < 0.02) air.fade[i] = 0;
        flying++;
      }
    }
    // sending the picture to the graphics card costs a little: every frame only while sweeping
    if (painted) this.stale = true;
    if (this.stale && (h.on && now - h.moved < 120 ? true : ++this.beat % 4 === 0)) {
      pic.map.needsUpdate = true;
      this.stale = false;
    }
    const at = this.points.geometry.attributes;
    this.points.visible = !still && p < 0.13;
    at.position.needsUpdate = at.size.needsUpdate = at.fade.needsUpdate = true;
    this.points.material.uniforms.uScale.value = (height * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    return flying > 0 && p < 0.13;
  }
}
