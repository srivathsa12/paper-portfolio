"use client";

// A working slice of Bounce Back, on its sheet: a vertical jumper where falling
// is the mechanic, not the end. The pumpkin bounces on its own off pen lines;
// steer it with the pointer (or the arrow keys). Miss and fall off the bottom,
// and it bounces back up harder instead of losing.
// It only runs while you're playing it, and stops when you leave.

import { useEffect, useRef, useState } from "react";
import s from "./Live.module.css";

type Ledge = { x: number; y: number; w: number };

export default function BounceMini() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!box || !cv || !g) return;

    const penFont = getComputedStyle(document.documentElement).getPropertyValue("--font-pen").trim() || "cursive";
    const sprite = new window.Image();
    sprite.src = "/me/pumpkin.png";

    let W = 0;
    let H = 0;
    const fit = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);

    // world: y grows downward; the camera follows the pumpkin up
    const R = 15;
    let ledges: Ledge[] = [];
    let p = { x: 0, y: 0, vx: 0, vy: 0 };
    let cam = 0;
    let top = 0; // highest point reached (smaller y is higher)
    let aim = 0.5;
    let keys = 0;
    let flash = 0;
    const reset = () => {
      ledges = [];
      for (let i = 0; i < 9; i++) ledges.push({ x: 20 + Math.random() * (W - 110), y: H - 20 - i * 62, w: 70 + Math.random() * 30 });
      ledges[0] = { x: W / 2 - 50, y: H - 20, w: 100 };
      p = { x: W / 2, y: H - 60, vx: 0, vy: -560 };
      cam = 0;
      top = p.y;
      aim = 0.5;
    };
    reset();

    const draw = () => {
      g.clearRect(0, 0, W, H);
      g.strokeStyle = "#2445db";
      g.lineWidth = 2.2;
      g.lineCap = "round";
      for (const l of ledges) {
        const y = l.y - cam;
        if (y < -10 || y > H + 10) continue;
        // a pen stroke, slightly uneven
        g.beginPath();
        g.moveTo(l.x, y);
        g.quadraticCurveTo(l.x + l.w / 2, y + 1.5, l.x + l.w, y - 0.5);
        g.stroke();
      }
      const py = p.y - cam;
      const squash = Math.min(Math.abs(p.vy) / 1400, 0.18);
      g.save();
      g.translate(p.x, py);
      g.scale(1 - squash * 0.5, 1 + squash);
      if (sprite.complete && sprite.naturalWidth) g.drawImage(sprite, -R - 3, -R - 5, (R + 3) * 2, (R + 3) * 2 * 1.06);
      else {
        g.fillStyle = "#ff6a3d";
        g.beginPath();
        g.arc(0, 0, R, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      if (flash > 0) {
        g.globalAlpha = Math.min(flash, 1);
        g.fillStyle = "#2445db";
        g.font = `400 22px ${penFont}`;
        g.textAlign = "center";
        g.fillText("bounce back!", W / 2, H - 28);
        g.globalAlpha = 1;
      }
    };

    let raf = 0;
    let last = 0;
    let running = false;
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      const want = keys !== 0 ? p.x + keys * 260 * dt * 4 : aim * W;
      p.vx += ((want - p.x) * 9 - p.vx * 3) * dt * 4;
      p.vx = Math.max(-420, Math.min(420, p.vx));
      p.x += p.vx * dt;
      if (p.x < R) p.x = R;
      if (p.x > W - R) p.x = W - R;
      const prevY = p.y;
      p.vy += 1500 * dt;
      p.y += p.vy * dt;
      // land on a ledge only when falling onto it from above
      if (p.vy > 0)
        for (const l of ledges)
          if (prevY + R <= l.y && p.y + R >= l.y && p.x > l.x - 6 && p.x < l.x + l.w + 6) {
            p.y = l.y - R;
            p.vy = -600;
          }
      // the camera only rises
      cam = Math.min(cam, p.y - H * 0.42);
      top = Math.min(top, p.y);
      // new ledges above, old ones below dropped
      while (ledges.length && ledges[0].y - cam > H + 40) ledges.shift();
      let highest = ledges.length ? ledges[ledges.length - 1].y : H;
      while (highest - cam > -80) {
        highest -= 56 + Math.random() * 22;
        ledges.push({ x: 12 + Math.random() * (W - 100), y: highest, w: 58 + Math.random() * 40 });
      }
      // fell off the bottom: it bounces back, harder
      if (p.y - cam > H + R) {
        p.y = cam + H + R;
        p.vy = -1080;
        flash = 1.4;
      }
      flash = Math.max(0, flash - dt);
      const score = Math.round((H - 60 - top) / 10);
      setBest((b) => (score > b ? score : b));
      draw();
      if (running) raf = requestAnimationFrame(step);
    };
    const start = () => {
      if (running) return;
      running = true;
      setPlaying(true);
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      running = false;
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      aim = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      keys = 0;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") keys = -1;
      else if (e.key === "ArrowRight") keys = 1;
      else return;
      e.preventDefault();
      start();
    };
    const keyUp = () => (keys = 0);
    const enter = (e: PointerEvent) => {
      move(e);
      start();
    };
    box.addEventListener("pointerenter", enter);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", stop);
    box.addEventListener("focus", start);
    box.addEventListener("blur", stop);
    box.addEventListener("keydown", key);
    box.addEventListener("keyup", keyUp);
    sprite.onload = draw;
    draw();
    return () => {
      stop();
      ro.disconnect();
      box.removeEventListener("pointerenter", enter);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", stop);
      box.removeEventListener("focus", start);
      box.removeEventListener("blur", stop);
      box.removeEventListener("keydown", key);
      box.removeEventListener("keyup", keyUp);
    };
  }, []);

  return (
    <div
      ref={wrap}
      className={`${s.live} ${s.game}`}
      data-live
      tabIndex={0}
      role="application"
      aria-label="Bounce Back mini game. Use the left and right arrow keys to steer the pumpkin."
    >
      <canvas ref={canvas} className={s.canvas} />
      <p className={`pen ${s.gameNote}`}>{playing ? `height ${best}` : "point here to play"}</p>
    </div>
  );
}
