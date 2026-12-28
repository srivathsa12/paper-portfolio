// The snow lying on the 3D desk, drawn on its own see-through picture over it.
// It's only drawn again when the camera moves or the snow changes, and drawing it
// never makes the desk draw: that's what keeps it light.
//
// For every pixel: find the spot of wood behind it, look up how deep the snow is
// there, and light it. What lies on the desk is a second picture (blurred
// footprints), so the snow banks up against things and lies in their shadow.

import { DESK, deskView } from "@/lib/deskView";
import { drifts, noise } from "./drifts";

const VERTEX = `
attribute vec2 at;
varying vec2 vAt;
void main() { vAt = at; gl_Position = vec4(at, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
varying vec2 vAt;
uniform mat4 uBack;
uniform sampler2D uSnow;
uniform sampler2D uGrain;
uniform sampler2D uThings;
uniform float uClear;
uniform float uNight;

vec2 lie(vec2 p) { return (p - vec2(${DESK.x.toFixed(2)}, ${DESK.z.toFixed(2)})) / vec2(${DESK.w.toFixed(2)}, ${DESK.h.toFixed(2)}); }
float deep(vec2 p) {
  float lump = texture2D(uGrain, p * 0.3).r - 0.5;
  float fine = texture2D(uGrain, p * 1.1).r - 0.5;
  // it creeps a little way over the edge of things, unevenly
  float thing = smoothstep(0.6, 0.94, texture2D(uThings, lie(p)).r + lump * 0.55 + fine * 0.2);
  return texture2D(uSnow, lie(p)).r - uClear - thing * 1.1 + lump * 0.24 + fine * 0.07;
}
void main() {
  vec4 a = uBack * vec4(vAt, -1.0, 1.0);
  vec4 b = uBack * vec4(vAt, 1.0, 1.0);
  a.xyz /= a.w;
  b.xyz /= b.w;
  float t = a.y / (a.y - b.y);
  vec2 p = mix(a.xz, b.xz, t);
  float h = deep(p);
  float cover = smoothstep(0.43, 0.475, h);
  // the shadow it throws on what's beside it, away from the lamp
  float foot = smoothstep(0.4, 0.52, deep(p - vec2(0.045, -0.018))) * 0.6 + smoothstep(0.4, 0.52, deep(p - vec2(0.09, -0.036))) * 0.4;
  foot *= 1.0 - 0.8 * smoothstep(0.4, 0.7, texture2D(uThings, lie(p)).r); // hardly any on the things themselves
  const float d = 0.045;
  vec2 slope = vec2(deep(p - vec2(d, 0.0)) - deep(p + vec2(d, 0.0)), deep(p - vec2(0.0, d)) - deep(p + vec2(0.0, d)));
  float bank = smoothstep(0.43, 0.66, h);
  vec3 up = normalize(vec3(slope.x * mix(6.0, 2.1, bank), 1.0, slope.y * mix(6.0, 2.1, bank)));
  float sun = clamp(dot(up, normalize(vec3(-0.75, 0.8, 0.12))), 0.0, 1.0) / 0.73;
  // blue in the shade, warm where the lamp or the window reaches
  vec3 shade = mix(vec3(0.60, 0.69, 0.87), vec3(0.33, 0.37, 0.52), uNight);
  vec3 lit = mix(vec3(0.975, 0.98, 0.995), vec3(0.93, 0.92, 0.93), uNight);
  vec3 snow = mix(shade, lit, smoothstep(0.3, 1.12, sun));
  // things on the desk throw their shadow over it, away from the lamp
  float dark = texture2D(uThings, lie(p - vec2(0.12, -0.05))).r;
  snow = mix(snow, shade, dark * 0.75);
  // at night only the lamp's pool is bright, and the far edge (behind the menu) is dark
  float pool = mix(1.0, 0.2 + 0.8 * smoothstep(4.1, 0.9, length(p - vec2(-0.2, 0.2))), uNight);
  pool *= 1.0 - uNight * 0.93 * smoothstep(-0.9, -1.55, p.y);
  snow *= pool;
  // a few crystals catch the light
  float glint = fract(sin(dot(floor(p * 90.0), vec2(12.9898, 78.233))) * 43758.5453);
  snow += step(0.997, glint) * bank * pool * mix(0.1, 0.35, uNight);
  float alpha = max(cover, foot * mix(0.3, 0.5, uNight) * (1.0 - uClear));
  gl_FragColor = vec4(mix(vec3(0.05, 0.06, 0.12), snow, cover) * alpha, alpha);
}`;

// Everything lying on the desk: middle, size, turn and height (see DeskScene).
const THINGS = [
  [-0.35, 0.1, 2.1, 2.97, 0, 0.02], // the sheet
  [-2.28, 0.75, 0.86, 1.31, 0.16, 0.02], // ID card
  [-2.44, -0.44, 0.1, 1.2, 0.24, 0.01], // its lanyard
  [2.05, -0.62, 1.05, 1.32, -0.2, 0.1], // notebook
  [1.62, 0.95, 1.86, 0.13, 0.78, 0.08], // pen
  [2.45, 1.45, 0.72, 0.72, 0.14, 0.01], // sticky note
];

function footprints(sheet: { w: number; h: number; turn: number }) {
  const c = document.createElement("canvas");
  const k = 512 / DESK.w;
  c.width = 512;
  c.height = Math.round(DESK.h * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.filter = `blur(${(0.045 * k).toFixed(1)}px)`;
  g.fillStyle = "#fff";
  THINGS.forEach(([x, z, w, h, turn, tall], i) => {
    if (i === 0) [w, h, turn] = [sheet.w, sheet.h, sheet.turn];
    // a tall thing covers a bit more of the desk behind it
    for (const up of [0, tall]) {
      g.save();
      g.translate((x + (x * up) / 6.4 - DESK.x) * k, (z + ((z - 3.3) * up) / 6.4 - DESK.z) * k);
      g.rotate(-turn);
      g.fillRect((-w / 2) * k, (-h / 2) * k, w * k, h * k);
      g.restore();
    }
  });
  return c;
}

export class Ground {
  private gl: WebGLRenderingContext;
  private snow = drifts();
  private stale = true; // the snow picture has changed since it was last sent
  private at: Record<string, WebGLUniformLocation | null> = {};
  private hand: { x: number; z: number } | null = null;
  shown = false;

  constructor(
    readonly el: HTMLCanvasElement,
    sheet: { w: number; h: number; turn: number },
  ) {
    const gl = el.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
    if (!gl) throw new Error("no WebGL");
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    for (const u of ["uBack", "uSnow", "uGrain", "uThings", "uClear", "uNight"]) this.at[u] = gl.getUniformLocation(program, u);

    const texture = (unit: number, wrap: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };
    texture(1, gl.REPEAT);
    const lumps = noise(256, [[8, 0.62], [19, 0.38]]);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, Uint8Array.from(lumps, (v) => v * 255));
    texture(2, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, footprints(sheet));
    texture(0, gl.CLAMP_TO_EDGE); // left active: the one that changes
    gl.uniform1i(this.at.uSnow, 0);
    gl.uniform1i(this.at.uGrain, 1);
    gl.uniform1i(this.at.uThings, 2);
  }

  fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.el.width = Math.round(this.el.clientWidth * dpr);
    this.el.height = Math.round(this.el.clientHeight * dpr);
    this.gl.viewport(0, 0, this.el.width, this.el.height);
    this.draw();
  }

  // is there snow on the desk to play with right now?
  get open() {
    return this.shown && deskView.p < 0.06;
  }

  // the spot on the desk behind a point on the screen
  private spot(x: number, y: number) {
    const m = deskView.back;
    const nx = (x / this.el.clientWidth) * 2 - 1;
    const ny = 1 - (y / this.el.clientHeight) * 2;
    const see = (z: number) => {
      const w = m[3] * nx + m[7] * ny + m[11] * z + m[15];
      return [0, 1, 2].map((i) => (m[i] * nx + m[i + 4] * ny + m[i + 8] * z + m[i + 12]) / w);
    };
    const a = see(-1);
    const b = see(1);
    const t = a[1] / (a[1] - b[1]);
    return { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t };
  }

  sweep(x: number, y: number) {
    const to = this.spot(x, y);
    const from = this.hand ?? to;
    this.hand = to;
    if (Math.hypot(to.x - from.x, to.z - from.z) < 0.004) return;
    this.snow.sweep(from.x, from.z, to.x, to.z);
    this.stale = true;
  }
  puff(x: number, y: number) {
    const to = this.spot(x, y);
    this.snow.puff(to.x, to.z);
    this.stale = true;
  }
  land(x: number, y: number) {
    const to = this.spot(x, y);
    this.snow.land(to.x, to.z);
    this.stale = true;
  }
  letGo() {
    this.hand = null;
  }
  // called by the weather, once a frame at most
  refresh() {
    if (this.stale && this.shown) this.draw();
  }

  draw() {
    const { gl, at } = this;
    const { p, night, back } = deskView;
    if (!back[15]) return; // the desk hasn't drawn yet
    const clear = Math.min(1, Math.max(0, (p - 0.012) / 0.07));
    this.el.style.visibility = clear < 1 ? "visible" : "hidden";
    if (clear >= 1) return;
    if (this.stale) gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, this.snow.picture);
    this.stale = false;
    gl.uniformMatrix4fv(at.uBack, false, back);
    gl.uniform1f(at.uClear, clear * clear * (3 - 2 * clear));
    gl.uniform1f(at.uNight, night ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
