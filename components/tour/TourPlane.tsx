"use client";

// The tour: the paper plane folded on the first screen keeps flying and
// guides the visitor through the whole page, then lands on the letter.
//
// Stops, in order (each is an element on the page, read live every frame, so
// pinned and moving things are followed exactly):
//   intro   follows the pen-drawn loop beside the intro statement
//   work    sits beside the project you're on, hopping row to row
//   desk    glides across the About desk, high, its shadow on the paper
//   flight  hands over to the plane inside "The flight so far" (it weaves
//           over and under those cards), then takes the controls back
//   letter  circles in and lands on the stamp; flies off when the letter is sent
// Between stops it flies a curved path along the side of the screen, a little
// higher, so it doesn't sit on text you're reading. Scroll decides where it is.
// A click anywhere is a gust of wind that knocks it off course for a moment.

import { useEffect, useRef } from "react";
import s from "./TourPlane.module.css";

type Pt = { x: number; y: number; h: number };
type Stop = {
  name: string;
  el: () => Element | null;
  // the page-scroll range (px) where the plane is at this stop
  window: (el: Element) => [number, number];
  // where on screen the plane is at this stop, t = 0..1 through its window
  at: (el: Element, t: number) => Pt;
  hidden?: boolean; // another plane is flying here (the flight section)
  phone?: boolean; // also used on phones
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
const centre = (el: Element): Pt => {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, h: 0 };
};

export default function TourPlane() {
  const plane = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const trailCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const pl = plane.current;
    const sh = shadow.current;
    if (!pl || !sh) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.dataset.tour = "";

    const vh = () => window.innerHeight;
    const vw = () => window.innerWidth;
    const hero = () => document.querySelector<HTMLElement>("[data-tour-hero]");
    // the hero's own scroll timeline: p (0-1) to page scroll
    const heroAt = (p: number) => {
      const h = hero();
      return h ? pageTop(h) + p * (h.offsetHeight - vh()) : 0;
    };

    // ----- helpers for keyframed routes: a smooth curve through key points -----
    const curve = (keys: Pt[], per = 22): Pt[] => {
      const out: Pt[] = [];
      for (let i = 0; i < keys.length - 1; i++) {
        const p0 = keys[i - 1] ?? keys[i];
        const p1 = keys[i];
        const p2 = keys[i + 1];
        const p3 = keys[i + 2] ?? p2;
        for (let k = 0; k < per; k++) {
          const t = k / per;
          const t2 = t * t;
          const t3 = t2 * t;
          const f = (a0: number, a1: number, a2: number, a3: number) =>
            0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
          out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), h: p1.h + (p2.h - p1.h) * t });
        }
      }
      out.push(keys[keys.length - 1]);
      return out;
    };
    const along = (line: Pt[], t: number): Pt => {
      const lens = [0];
      for (let i = 1; i < line.length; i++) lens.push(lens[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
      const d = clamp(t, 0, 1) * lens[lens.length - 1];
      let i = 1;
      while (i < lens.length - 1 && lens[i] < d) i++;
      const span = lens[i] - lens[i - 1] || 1;
      const u = (d - lens[i - 1]) / span;
      const A = line[i - 1];
      const B = line[i];
      return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, h: A.h + (B.h - A.h) * u };
    };

    // INTRO: it comes back in from the top right (where the 3D plane left), sweeps
    // across the top of the statement, loops round its left side and under it
    // while the highlighter swipes in, then flies the dotted pen trail, drawing it.
    const SCENIC = 0.565; // share of the intro spent on the sweep; the rest is the trail
    const introAt = (trail: SVGPathElement, t: number): Pt => {
      const statement = document.querySelector("[data-hl]")?.closest("p");
      const r = statement?.getBoundingClientRect();
      const ctm = trail.getScreenCTM();
      const L = trail.getTotalLength();
      const onTrail = (l: number): Pt => {
        const q = trail.getPointAtLength(l);
        if (!ctm) return { x: q.x, y: q.y, h: 0.5 };
        return { x: ctm.a * q.x + ctm.c * q.y + ctm.e, y: ctm.b * q.x + ctm.d * q.y + ctm.f, h: 0.5 };
      };
      if (t >= SCENIC || !r) {
        const u = r ? (t - SCENIC) / (1 - SCENIC) : t;
        return onTrail(clamp(u, 0, 1) * L);
      }
      const start = onTrail(0);
      const keys: Pt[] = [
        { x: vw() * 1.06, y: vh() * 0.08, h: 1 },
        { x: r.right + 60, y: r.top - 80, h: 0.95 },
        { x: r.left + r.width * 0.4, y: r.top - 96, h: 0.9 },
        { x: r.left - 80, y: r.top + r.height * 0.3, h: 0.8 },
        { x: r.left - 56, y: r.bottom + 14, h: 0.7 },
        { x: r.left + r.width * 0.55, y: r.bottom + 96, h: 0.6 },
        start,
      ];
      return along(curve(keys), t / SCENIC);
    };

    // WORK: it hovers just left of the project you're on, pointing at it, and
    // glides up or down to the next one when you move on.
    const workAt = (): Pt => {
      const title = document.querySelector("[data-row][data-active] a > span");
      if (!title) return { x: 0, y: 0, h: 0.2 };
      const b = title.getBoundingClientRect();
      const bob = Math.sin(performance.now() / 600) * 5;
      return { x: b.left - 46, y: b.top + b.height / 2 + bob, h: 0.2 };
    };

    // DESK: high over the desk from right to left along the top, then down the
    // mat's left margin, ending exactly where the flight section's plane starts.
    const deskAt = (el: Element, t: number): Pt => {
      const b = el.getBoundingClientRect();
      const keys: Pt[] = [
        { x: b.left + b.width * 0.92, y: b.top + b.height * 0.03, h: 0.95 },
        { x: b.left + b.width * 0.5, y: b.top - 10, h: 1 },
        { x: b.left + b.width * 0.08, y: b.top + b.height * 0.06, h: 0.9 },
        { x: b.left - 70, y: b.top + b.height * 0.45, h: 0.85 },
      ];
      const flight = document.querySelector("[data-tour-flight]")?.getBoundingClientRect();
      if (flight) keys.push({ x: flight.left - 90, y: flight.top - 70, h: 1 });
      else keys.push({ x: b.left - 60, y: b.bottom + 20, h: 0.9 });
      return along(curve(keys), ease(t));
    };

    const stops: Stop[] = [
      {
        name: "intro",
        phone: true,
        el: () => document.querySelector("[data-trail]"),
        window: () => [heroAt(0.835), heroAt(0.95)],
        at: (el, t) => introAt(el as SVGPathElement, t),
      },
      {
        name: "work",
        el: () => document.querySelector("[data-tour-marker]"),
        window: (el) => {
          const list = el.parentElement as HTMLElement;
          return [pageTop(list) - vh() * 0.4, pageTop(list) + list.offsetHeight - vh() * 0.45];
        },
        at: () => workAt(),
      },
      {
        name: "desk",
        el: () => document.querySelector("[data-tour-desk]"),
        // runs right up to the moment the flight section's plane takes off
        window: (el) => {
          const f = document.querySelector<HTMLElement>("[data-tour-flight]");
          return [pageTop(el) - vh() * 0.55, f ? pageTop(f) - vh() * 0.8 : pageTop(el) + (el as HTMLElement).offsetHeight];
        },
        at: deskAt,
      },
      {
        name: "flight",
        hidden: true,
        el: () => document.querySelector("[data-tour-flight]"),
        // the same range the flight section's own plane uses, so they hand over cleanly
        window: (el) => {
          const h = (el as HTMLElement).offsetHeight;
          return [pageTop(el) - vh() * 0.8, pageTop(el) - vh() * 0.8 + h + vh() * 0.35];
        },
        at: (el, t) => {
          const b = el.getBoundingClientRect();
          const d = (el as HTMLElement).dataset;
          // while the flight section's own plane is flying, follow it exactly (invisibly)
          if (d.flying === "1") return { x: b.left + Number(d.px), y: b.top + Number(d.py), h: 0.6 };
          return t < 0.5 ? { x: b.left - 90, y: b.top - 70, h: 1 } : { x: b.right + 100, y: b.top - 80, h: 1 };
        },
      },
      {
        name: "letter",
        phone: true,
        el: () => document.querySelector("[data-tour-stamp]"),
        window: (el) => [pageTop(el) - vh() * 0.62, Number.POSITIVE_INFINITY],
        at: (el) => {
          const c = centre(el);
          return { x: c.x - 6, y: c.y - 4, h: 0 };
        },
      },
    ];

    const phone = () => !window.matchMedia("(min-width: 861px)").matches;
    let sent = false;
    const onSent = () => (sent = true);
    const onReset = () => (sent = false);
    window.addEventListener("tour:letter-sent", onSent);
    window.addEventListener("tour:letter-reset", onReset);

    // wind: a click anywhere knocks the plane away from the click
    const push = { x: 0, y: 0, vx: 0, vy: 0 };
    let pos = { x: vw() + 100, y: -100 };
    const gust = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a, button, input, textarea, [data-tour-flight]")) return;
      const dx = pos.x - e.clientX;
      const dy = pos.y - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const f = 1 / (1 + d / 260);
      push.vx += (dx / d) * 800 * f;
      push.vy += (dy / d) * 800 * f;
    };
    window.addEventListener("pointerdown", gust);

    // ----- the trail: dots left on the page behind the plane, fading out -----
    // Points are kept in page coordinates, so the trail stays on the paper as you scroll.
    const cv = trailCanvas.current;
    const ctx = cv?.getContext("2d") ?? null;
    const dots: { x: number; y: number; t: number; light: boolean }[] = [];
    let lastDot = { x: -999, y: -999 };
    const onMat = (y: number) => {
      const about = document.getElementById("about");
      if (!about) return false;
      const b = about.getBoundingClientRect();
      return y > b.top && y < b.bottom;
    };
    const drawTrail = (now: number, x: number, y: number, on: boolean) => {
      if (!cv || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(vw() * dpr) || cv.height !== Math.round(vh() * dpr)) {
        cv.width = Math.round(vw() * dpr);
        cv.height = Math.round(vh() * dpr);
      }
      const sy = window.scrollY;
      if (on && Math.hypot(x - lastDot.x, y + sy - lastDot.y) > 14) {
        lastDot = { x, y: y + sy };
        dots.push({ x, y: y + sy, t: now, light: onMat(y) });
      }
      while (dots.length && now - dots[0].t > 1800) dots.shift();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw(), vh());
      for (const d of dots) {
        const age = (now - d.t) / 1800;
        ctx.globalAlpha = (1 - age) * 0.75;
        ctx.fillStyle = d.light ? "#ffffff" : "#2445db";
        ctx.beginPath();
        ctx.arc(d.x, d.y - sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let angle = -0.6;
    const vel = { x: 0, y: 0 };
    let shown = 0;
    let last = performance.now();
    let raf = 0;
    let away = 0; // flying off with a sent letter

    const target = (S: number): { want: Pt | null; visible: number; resting: boolean; stop?: string } => {
      const list = stops.filter((st) => (!phone() || st.phone) && st.el());
      const heroStart = heroAt(0.835); // once the 3D plane has gone and the fresh sheet has slid up
      void heroStart;
      if (S < heroStart || list.length === 0) return { want: null, visible: 0, resting: false };
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        const el = st.el() as Element;
        const [a, b] = st.window(el);
        if (i === 0 && S < a) return { want: st.at(el, 0), visible: 0, resting: false };
        if (S >= a && S <= b) {
          const t = b === Number.POSITIVE_INFINITY ? 0 : clamp((S - a) / (b - a), 0, 1);
          const hide = st.hidden && (el as HTMLElement).dataset.flying === "1";
          return { want: st.at(el, t), visible: hide ? 0 : 1, resting: st.name === "letter", stop: st.name };
        }
        const next = list[i + 1];
        if (next && S > b) {
          const nel = next.el() as Element;
          const [na] = next.window(nel);
          if (S < na) {
            // between two stops: a curve that leaves in the direction it was flying and
            // arrives in the direction the next stop continues (Catmull-Rom through the
            // points just before and just after), so there's never a sharp turn or flip
            const t = clamp((S - b) / (na - b), 0, 1);
            const P1 = st.at(el, 1);
            const P0 = st.at(el, 0.9);
            const P2 = next.at(nel, 0);
            const P3 = next.at(nel, 0.1);
            const t2 = t * t;
            const t3 = t2 * t;
            const f = (a0: number, a1: number, a2: number, a3: number) =>
              0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
            return {
              want: { x: f(P0.x, P1.x, P2.x, P3.x), y: f(P0.y, P1.y, P2.y, P3.y), h: P1.h + (P2.h - P1.h) * t + Math.sin(t * Math.PI) * 0.35 },
              visible: 1,
              resting: false,
            };
          }
        }
      }
      return { want: null, visible: 1, resting: false };
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const { want: found, visible, resting, stop } = target(window.scrollY);
      let want = found ?? { x: pos.x, y: pos.y, h: 0.5 };
      if (sent && resting) {
        away = Math.min(1, away + dt * 0.9);
        want = { x: want.x + away * away * vw(), y: want.y - away * away * vh() * 1.1, h: 1 };
      } else if (!sent) away = 0;

      push.vx += (-push.x * 40 - push.vx * 6) * dt;
      push.vy += (-push.y * 40 - push.vy * 6) * dt;
      push.x += push.vx * dt;
      push.y += push.vy * dt;

      // follow the target on a critically damped spring, with a top speed,
      // so even a fast scroll or a page change never makes it snap
      const w = 7;
      vel.x += (w * w * (want.x - pos.x) - 2 * w * vel.x) * dt;
      vel.y += (w * w * (want.y - pos.y) - 2 * w * vel.y) * dt;
      const sp = Math.hypot(vel.x, vel.y);
      const max = 2600;
      if (sp > max) {
        vel.x *= max / sp;
        vel.y *= max / sp;
      }
      const vx = vel.x * dt;
      const vy = vel.y * dt;
      pos = { x: pos.x + vx, y: pos.y + vy };
      // facing the way it flies; when hovering, it points along the stop (at the project name, at the stamp)
      const heading = Math.hypot(vx, vy) > 0.6 ? Math.atan2(vy, vx) : stop === "work" ? 0 : resting ? -0.5 : angle;
      let diff = heading - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle += diff * (1 - Math.exp(-6 * dt));
      const bank = clamp(diff * 2.5, -0.5, 0.5);

      // LETTER: as it reaches the stamp it shrinks into it and becomes the stamp's picture
      const stampEl = document.querySelector<HTMLElement>("[data-tour-stamp]");
      let landing = 1;
      if (stop === "letter" && stampEl) {
        const c = centre(stampEl);
        const dist = Math.hypot(pos.x - c.x, pos.y - c.y);
        landing = clamp(dist / 140, 0.35, 1);
        const landed = dist < 10;
        if (landed) stampEl.dataset.landed = "";
        else delete stampEl.dataset.landed;
      } else if (stampEl) delete stampEl.dataset.landed;
      const landedNow = stampEl?.dataset.landed !== undefined;
      shown += ((landedNow ? 0 : visible) - shown) * (1 - Math.exp(-10 * dt));
      const h = clamp(want.h, 0, 1.3);
      const size = (phone() ? 0.7 : 1) * (0.9 + 0.4 * h) * landing;
      const x = pos.x + push.x;
      const y = pos.y + push.y;
      const deg = (angle * 180) / Math.PI;
      pl.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg) scale(${size}, ${size * (1 - Math.abs(bank) * 0.4)})`;
      pl.style.opacity = shown.toFixed(3);
      sh.style.transform = `translate(${x + 6 + h * 26}px, ${y + 10 + h * 40}px) rotate(${deg}deg) scale(${size})`;
      sh.style.opacity = (shown * (0.32 - h * 0.14)).toFixed(3);
      sh.style.filter = `blur(${2 + h * 5}px)`;
      drawTrail(now, x, y, shown > 0.5 && !landedNow);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      delete document.documentElement.dataset.tour;
      window.removeEventListener("pointerdown", gust);
      window.removeEventListener("tour:letter-sent", onSent);
      window.removeEventListener("tour:letter-reset", onReset);
    };
  }, []);

  return (
    <div className={s.layer} aria-hidden="true">
      <canvas ref={trailCanvas} className={s.trail} />
      <div ref={shadow} className={s.shadow}>
        <svg viewBox="-20 -14 40 28" width="56" height="40">
          <path d="M18 0 L-14 -12 L-6 0 L-14 12 Z" fill="#000" />
        </svg>
      </div>
      <div ref={plane} className={s.plane} data-tour-plane>
        <svg viewBox="-20 -14 40 28" width="56" height="40">
          <path d="M18 0 L-14 -12 L-6 0 Z" fill="#ffffff" />
          <path d="M18 0 L-14 12 L-6 0 Z" fill="#dcd8cc" />
          <path
            d="M18 0 L-14 -12 L-6 0 L-14 12 Z M18 0 L-6 0"
            fill="none"
            stroke="#2b2c30"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
