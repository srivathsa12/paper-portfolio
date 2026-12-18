"use client";

// A working slice of the Particle portfolio, on its sheet: a portrait drawn in
// pen dots that move out of your cursor's way and drift back. (The real one
// uses about 14,600 WebGL particles; this one uses a couple of thousand.)
// It only animates while dots are moving, then sleeps.

import { useEffect, useRef } from "react";
import s from "./Live.module.css";

export default function DotPortrait() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!box || !cv || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; r: number };
    let dots: Dot[] = [];
    let W = 0;
    let H = 0;
    const photo = new window.Image();
    photo.src = "/me/id-photo.webp";

    // sample the photo on a grid: darker spots become bigger dots
    const build = () => {
      if (!photo.complete || !photo.naturalWidth || !W) return;
      const size = Math.min(W, H) * 0.98;
      const step = Math.max(4.2, size / 52);
      const n = Math.floor(size / step);
      const off = document.createElement("canvas");
      off.width = n;
      off.height = n;
      const og = off.getContext("2d", { willReadFrequently: true });
      if (!og) return;
      const s0 = Math.min(photo.naturalWidth, photo.naturalHeight);
      og.drawImage(photo, (photo.naturalWidth - s0) / 2, (photo.naturalHeight - s0) * 0.2, s0, s0, 0, 0, n, n);
      const px = og.getImageData(0, 0, n, n).data;
      const ox = (W - n * step) / 2;
      const oy = (H - n * step) / 2;
      // stretch the photo's own range of light, so the face has full contrast
      const lums: number[] = [];
      for (let k = 0; k < px.length; k += 4) lums.push((px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255);
      const sorted = [...lums].sort((a, b) => a - b);
      const lo = sorted[Math.floor(sorted.length * 0.04)];
      const hi = sorted[Math.floor(sorted.length * 0.96)];
      dots = [];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const lum = Math.min(1, Math.max(0, (lums[j * n + i] - lo) / (hi - lo || 1)));
          // an oval vignette: it's a portrait, not a square of dots
          const ex = (i / n - 0.5) / 0.46;
          const ey = (j / n - 0.47) / 0.52;
          const fade = Math.min(1, Math.max(0, (1 - Math.hypot(ex, ey)) * 5));
          const dark = Math.pow(1 - lum, 1.6) * fade;
          if (dark < 0.1) continue;
          const x = ox + i * step + step / 2;
          const y = oy + j * step + step / 2;
          dots.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, r: Math.max(0.6, dark * step * 0.52) });
        }
      draw();
    };

    const fit = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    };

    const draw = () => {
      g.clearRect(0, 0, W, H);
      g.fillStyle = "#2445db";
      g.beginPath();
      for (const d of dots) {
        g.moveTo(d.x + d.r, d.y);
        g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      }
      g.fill();
    };

    let mx = -9999;
    let my = -9999;
    let raf = 0;
    let awake = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      let energy = 0;
      const R = Math.min(W, H) * 0.16;
      for (const d of dots) {
        const dx = d.x - mx;
        const dy = d.y - my;
        const dist = Math.hypot(dx, dy);
        if (dist < R && dist > 0.01) {
          const f = (1 - dist / R) * 2600;
          d.vx += (dx / dist) * f * dt;
          d.vy += (dy / dist) * f * dt;
        }
        // a spring home, with damping
        d.vx += ((d.hx - d.x) * 60 - d.vx * 9) * dt;
        d.vy += ((d.hy - d.y) * 60 - d.vy * 9) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        energy += Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.hx - d.x) + Math.abs(d.hy - d.y);
      }
      draw();
      if (energy / Math.max(dots.length, 1) < 0.05 && mx < -9000) {
        awake = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (awake || still) return;
      awake = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      wake();
    };
    const leave = () => {
      mx = my = -9999;
      wake();
    };

    photo.onload = build;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={wrap} className={`${s.live} ${s.portrait}`} data-live>
      <canvas ref={canvas} className={s.canvas} role="img" aria-label="A portrait of Srivathsa drawn in dots that move away from the pointer" />
      <p className={`pen ${s.gameNote}`} aria-hidden="true">
        move your pointer through me
      </p>
    </div>
  );
}
