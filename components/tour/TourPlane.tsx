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

    const stops: Stop[] = [
      {
        name: "intro",
        phone: true,
        el: () => document.querySelector("[data-trail-plane]"),
        window: () => [heroAt(0.855), heroAt(1.04)],
        at: (el) => ({ ...centre(el), h: 0.55 }),
      },
      {
        name: "work",
        el: () => document.querySelector("[data-tour-marker]"),
        window: (el) => {
          const list = el.parentElement as HTMLElement;
          return [pageTop(list) - vh() * 0.55, pageTop(list) + list.offsetHeight - vh() * 0.45];
        },
        at: (el) => ({ ...centre(el), h: 0.1 }),
      },
      {
        name: "desk",
        el: () => document.querySelector("[data-tour-desk]"),
        window: (el) => [pageTop(el) - vh() * 0.55, pageTop(el) + (el as HTMLElement).offsetHeight - vh() * 0.6],
        at: (el, t) => {
          const b = el.getBoundingClientRect();
          const k = ease(t);
          return { x: b.left + b.width * (0.08 + 0.84 * k), y: b.top + b.height * (0.04 + 0.12 * Math.sin(k * Math.PI)), h: 0.95 };
        },
      },
      {
        name: "flight",
        hidden: true,
        el: () => document.querySelector("[data-tour-flight]"),
        // the same range the flight section's own plane uses
        window: (el) => {
          const h = (el as HTMLElement).offsetHeight;
          return [pageTop(el) - vh() * 0.8, pageTop(el) - vh() * 0.8 + h + vh() * 0.35];
        },
        at: (el, t) => {
          const b = el.getBoundingClientRect();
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

    let angle = -0.6;
    let shown = 0;
    let last = performance.now();
    let raf = 0;
    let away = 0; // flying off with a sent letter

    const target = (S: number): { want: Pt | null; visible: number; resting: boolean } => {
      const list = stops.filter((st) => (!phone() || st.phone) && st.el());
      const heroStart = heroAt(0.835); // once the 3D plane has gone and the fresh sheet has slid up
      if (S < heroStart || list.length === 0) return { want: null, visible: 0, resting: false };
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        const el = st.el() as Element;
        const [a, b] = st.window(el);
        if (i === 0 && S < a) {
          // before the first stop: it comes in from the top right, where the 3D plane left
          const t = ease(clamp((S - heroStart) / (a - heroStart), 0, 1));
          const B = st.at(el, 0);
          return { want: { x: vw() * 1.08 + (B.x - vw() * 1.08) * t, y: -60 + (B.y + 60) * t, h: 1 - 0.45 * t }, visible: 1, resting: false };
        }
        if (S >= a && S <= b) {
          const t = b === Number.POSITIVE_INFINITY ? 0 : clamp((S - a) / (b - a), 0, 1);
          return { want: st.at(el, t), visible: st.hidden ? 0 : 1, resting: st.name === "letter" };
        }
        const next = list[i + 1];
        if (next && S > b) {
          const nel = next.el() as Element;
          const [na] = next.window(nel);
          if (S < na) {
            // between two stops: a curved hop along the side of the screen, a little higher
            const t = ease(clamp((S - b) / (na - b), 0, 1));
            const A = st.at(el, 1);
            const B = next.at(nel, 0);
            const side = (A.x + B.x) / 2 > vw() / 2 ? vw() * 0.94 : vw() * 0.06;
            const C = { x: side, y: (A.y + B.y) / 2 - vh() * 0.08 };
            const u = 1 - t;
            return {
              want: {
                x: u * u * A.x + 2 * u * t * C.x + t * t * B.x,
                y: u * u * A.y + 2 * u * t * C.y + t * t * B.y,
                h: A.h + (B.h - A.h) * t + Math.sin(t * Math.PI) * 0.45,
              },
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
      const { want: found, visible, resting } = target(window.scrollY);
      let want = found ?? { x: pos.x, y: pos.y, h: 0.5 };
      if (sent && resting) {
        away = Math.min(1, away + dt * 0.9);
        want = { x: want.x + away * away * vw(), y: want.y - away * away * vh() * 1.1, h: 1 };
      } else if (!sent) away = 0;

      push.vx += (-push.x * 40 - push.vx * 6) * dt;
      push.vy += (-push.y * 40 - push.vy * 6) * dt;
      push.x += push.vx * dt;
      push.y += push.vy * dt;

      // follow the target smoothly; the heading comes from the direction of travel
      const k = 1 - Math.exp(-9 * dt);
      const nx = pos.x + (want.x - pos.x) * k;
      const ny = pos.y + (want.y - pos.y) * k;
      const vx = nx - pos.x;
      const vy = ny - pos.y;
      pos = { x: nx, y: ny };
      const heading = Math.hypot(vx, vy) > 0.4 ? Math.atan2(vy, vx) : resting ? -0.5 : angle;
      let diff = heading - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle += diff * (1 - Math.exp(-6 * dt));
      const bank = clamp(diff * 2.5, -0.5, 0.5);

      shown += (visible - shown) * (1 - Math.exp(-10 * dt));
      const h = clamp(want.h, 0, 1.3);
      const size = (phone() ? 0.7 : 1) * (0.9 + 0.4 * h);
      const x = pos.x + push.x;
      const y = pos.y + push.y;
      const deg = (angle * 180) / Math.PI;
      pl.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg) scale(${size}, ${size * (1 - Math.abs(bank) * 0.4)})`;
      pl.style.opacity = shown.toFixed(3);
      sh.style.transform = `translate(${x + 6 + h * 26}px, ${y + 10 + h * 40}px) rotate(${deg}deg) scale(${size})`;
      sh.style.opacity = (shown * (0.32 - h * 0.14)).toFixed(3);
      sh.style.filter = `blur(${2 + h * 5}px)`;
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
      <div ref={shadow} className={s.shadow}>
        <svg viewBox="-20 -14 40 28" width="56" height="40">
          <path d="M18 0 L-14 -12 L-6 0 L-14 12 Z" fill="#000" />
        </svg>
      </div>
      <div ref={plane} className={s.plane}>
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
