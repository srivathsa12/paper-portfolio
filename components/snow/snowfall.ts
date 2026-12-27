// Your snowflake, falling. One see-through canvas over the page, a few dozen
// copies of one small picture: cheap enough to run while you scroll.
// The flakes tumble like paper, drift off the pointer, and a click is a gust of
// wind, the same as it is for the plane. After a while it stops by itself.

import type { Flake } from "./cuttingTable";

const LASTS = 45; // seconds of new flakes

type Falling = { x: number; y: number; z: number; size: number; spin: number; turn: number; tip: number; sway: number; vx: number; vy: number };

export function snowfall(view: HTMLCanvasElement, { big, small }: Flake, onEnd: () => void) {
  const g = view.getContext("2d")!;
  let w = 0;
  let h = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const fit = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    view.width = Math.round(w * dpr);
    view.height = Math.round(h * dpr);
  };
  fit();

  const make = (y: number): Falling => {
    const z = Math.random() ** 1.6; // most are far away and small
    return {
      x: Math.random() * w,
      y,
      z,
      size: 20 + z * 58,
      spin: Math.random() * 6.3,
      turn: (Math.random() - 0.5) * 0.9,
      tip: Math.random() * 6.3,
      sway: Math.random() * 6.3,
      vx: 0,
      vy: 0,
    };
  };
  const count = Math.round(Math.min(42, Math.max(14, (w * h) / 34000)));
  const flakes = Array.from({ length: count }, () => make(-40 - Math.random() * h * 1.1));

  let pointer = { x: -999, y: -999 };
  const onMove = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY };
  };
  const onGust = (e: PointerEvent) => {
    for (const f of flakes) {
      const dx = f.x - e.clientX;
      const dy = f.y - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const push = 620 / (1 + (d / 170) ** 2);
      f.vx += (dx / d) * push;
      f.vy += (dy / d) * push;
    }
  };
  let scroll = window.scrollY;
  let raf = 0;
  let last = performance.now();
  let age = 0;
  let leaving = 0; // > 0 once it has been told to stop: seconds left to fade

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    age += dt;
    // near flakes pass by faster than far ones when you scroll
    const moved = Math.max(-h, Math.min(h, window.scrollY - scroll));
    scroll = window.scrollY;

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (leaving) {
      leaving -= dt;
      if (leaving <= 0) return end();
    }
    let left = 0;
    for (const f of flakes) {
      const dx = f.x - pointer.x;
      const dy = f.y - pointer.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 130) {
        f.vx += (dx / d) * (130 - d) * 5 * dt;
        f.vy += (dy / d) * (130 - d) * 2.5 * dt;
      }
      const calm = Math.exp(-dt * 1.7);
      f.vx *= calm;
      f.vy *= calm;
      f.sway += dt * (0.7 + f.z * 0.4);
      f.x += (Math.sin(f.sway) * (14 + f.z * 20) + f.vx) * dt;
      f.y += (26 + f.z * 46 + Math.cos(f.sway * 2) * 6 + f.vy) * dt - moved * (0.12 + f.z * 0.3);
      f.spin += (f.turn + f.vx * 0.004) * dt;
      f.tip += dt * (0.5 + Math.abs(f.turn));
      if (f.x < -60) f.x = w + 50;
      if (f.x > w + 60) f.x = -50;
      if (f.y > h + 50) {
        if (age > LASTS) continue; // no new ones: this flake has landed
        Object.assign(f, make(-50 - Math.random() * 120));
      }
      left++;
      if (f.y < -50) continue;
      g.save();
      g.globalAlpha = (0.72 + f.z * 0.28) * (leaving ? Math.min(1, leaving / 0.6) : 1);
      g.translate(f.x, f.y);
      g.rotate(Math.sin(f.sway) * 0.35);
      g.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(f.tip))); // it tips as it falls
      g.rotate(f.spin);
      g.drawImage(f.size * dpr > small.width ? big : small, -f.size / 2, -f.size / 2, f.size, f.size);
      g.restore();
    }
    if (!left) return end();
    raf = requestAnimationFrame(frame);
  };
  let over = false;
  const end = () => {
    if (over) return;
    destroy();
    onEnd();
  };
  const destroy = () => {
    over = true;
    cancelAnimationFrame(raf);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, view.width, view.height);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onGust);
    window.removeEventListener("resize", fit);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onGust, { passive: true });
  window.addEventListener("resize", fit);
  raf = requestAnimationFrame(frame);

  return {
    stop: () => {
      if (!leaving) leaving = 0.6;
    },
    destroy,
  };
}
