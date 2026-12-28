// The snow on the desk, seen from above, as one grey picture: white is deep.
// Sweeping paints it black with a white ridge on either side; every flake that
// lands paints a little of the first snowfall back.

import { DESK } from "@/lib/deskView";

const W = 1024;
export const PX = W / DESK.w; // pixels for one unit of desk
const H = Math.round(DESK.h * PX);

// soft, repeating noise: a few layers of blurred dots
export function noise(size: number, layers: [number, number][]) {
  const n = new Float32Array(size * size);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [cells, amount] of layers) {
    const g = Array.from({ length: cells * cells }, rand);
    const at = (a: number, b: number) => g[(a % cells) + (b % cells) * cells];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const v = (y / size) * cells;
        const i = Math.floor(u);
        const j = Math.floor(v);
        const s = (u - i) ** 2 * (3 - 2 * (u - i));
        const t = (v - j) ** 2 * (3 - 2 * (v - j));
        n[x + y * size] += amount * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
      }
  }
  return n;
}

function blank(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function brush(size: number, stops: [number, string][]) {
  const c = blank(size, size);
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) r.addColorStop(at, colour);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return c;
}

export function drifts() {
  // the first snowfall, made at a quarter size and stretched: it's all soft shapes
  const q = 4;
  const w = W / q;
  const h = Math.round(H / q);
  const n = noise(256, [[5, 0.72], [10, 0.28]]);
  const small = blank(w, h);
  const sg = small.getContext("2d")!;
  const img = sg.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const wx = DESK.x + (x * q) / PX;
      const wz = DESK.z + (y * q) / PX;
      const out = Math.hypot((wx + 0.1) / 3.9, (wz - 0.25) / 2.7);
      const drift = n[(((x * 1.7) | 0) & 255) + ((((y * 1.7) | 0) & 255) << 8)];
      const v = Math.max(0.05, Math.min(0.92, 0.46 + (out * 0.56 + (drift - 0.5) * 0.9 - 0.3) * 3));
      img.data.fill(v * 255, (x + y * w) * 4, (x + y * w) * 4 + 3);
      img.data[(x + y * w) * 4 + 3] = 255;
    }
  sg.putImageData(img, 0, 0);
  const first = blank(W, H);
  const fg = first.getContext("2d")!;
  fg.imageSmoothingQuality = "high";
  fg.filter = "blur(5px)";
  fg.drawImage(small, -8, -8, W + 16, H + 16);
  const live = blank(W, H);
  const g = live.getContext("2d")!;
  g.drawImage(first, 0, 0);
  const hand = brush(64, [[0, "rgba(0,0,0,.95)"], [0.55, "rgba(0,0,0,.8)"], [1, "rgba(0,0,0,0)"]]);
  const ridge = brush(96, [[0, "rgba(255,255,255,0)"], [0.52, "rgba(255,255,255,0)"], [0.7, "rgba(255,255,255,.2)"], [1, "rgba(255,255,255,0)"]]);
  const at = (what: HTMLCanvasElement, x: number, z: number, r: number) => g.drawImage(what, (x - r - DESK.x) * PX, (z - r - DESK.z) * PX, r * 2 * PX, r * 2 * PX);

  return {
    picture: live,
    sweep(x0: number, z0: number, x1: number, z1: number) {
      const far = Math.hypot(x1 - x0, z1 - z0) || 1;
      const steps = Math.min(70, Math.ceil(far / 0.06));
      const ax = ((x1 - x0) / far) * 0.05;
      const az = ((z1 - z0) / far) * 0.05;
      // first the ridges it pushes up, then the clean path through them
      for (const what of [ridge, hand])
        for (let i = 0; i <= steps; i++) {
          const x = x0 + ((x1 - x0) * i) / steps;
          const z = z0 + ((z1 - z0) * i) / steps;
          if (what === hand) at(hand, x, z, 0.26);
          else at(ridge, x + ax, z + az, 0.34 + Math.random() * 0.09);
        }
    },
    puff(x: number, z: number) {
      for (let k = 0; k < 5; k++) at(ridge, x, z, 0.72);
      for (let k = 0; k < 3; k++) at(hand, x, z, 0.52);
    },
    land(x: number, z: number) {
      const r = 0.2 + Math.random() * 0.24;
      const sx = (x - r - DESK.x) * PX;
      const sz = (z - r - DESK.z) * PX;
      const d = r * 2 * PX;
      g.save();
      g.globalAlpha = 0.24;
      g.beginPath();
      g.arc(sx + d / 2, sz + d / 2, d / 2, 0, 6.3);
      g.clip();
      g.drawImage(first, sx, sz, d, d, sx, sz, d, d);
      g.restore();
    },
  };
}
