"use client";

// The tour: the paper plane folded on the first screen keeps flying and
// guides the visitor through the whole page, then lands on the letter.
//
// Stops, in order:
//   intro   flies down through the statement, painting each highlight as it
//           crosses it
//   work    rides the rail beside the pinned project list, pointing at the
//           project you're on, gliding to the next one
//   desk    a gentle wave down the left of the About desk
//   flight  hands over to the plane inside "The flight so far" (it weaves
//           over and under those cards), then takes the controls back
//   letter  lands into the stamp and becomes its picture; flies off when sent
//
// How it moves (this is what keeps it smooth):
// - Where it is comes straight from the scroll position: the route is a fixed
//   function of scroll, read off the page as it is right now. No spring chasing a
//   moving target, so it never lags behind the page or drifts across it.
//   (Lenis already smooths the scroll itself.)
// - Which way it points comes from the route, not from how it moved on screen.
//   Scrolling moves everything up or down the screen; if the nose followed that,
//   it would point up whenever you scroll down. It follows the route instead
//   (a little ahead of where it is), so it always faces the way it's flying.
// - Between stops it flies a Catmull-Rom curve that leaves each stop the way it
//   was going and arrives the way the next one continues: no corners.
// - If the route ever does jump (a page resize, a jump link), it eases across.
// A click anywhere is a gust of wind that knocks it off course for a moment.

import { useEffect, useRef } from "react";
import s from "./TourPlane.module.css";
import { heroR } from "@/lib/heroTime";

type Pt = { x: number; y: number; h: number };
type Stop = {
  name: string;
  el: () => Element | null;
  // the page-scroll range (px) where the plane is at this stop
  window: (el: Element) => [number, number];
  // where on screen it is at this stop: t = 0..1 through the window, S = the scroll it's for
  at: (el: Element, t: number, S: number) => Pt;
  hidden?: boolean; // another plane is flying here (the flight section)
  phone?: boolean; // also used on phones
  // how far the page has carried this stop's element up the screen by scroll Y.
  // Plain page content: Y itself. Pinned content stops moving while it's pinned.
  moved?: (Y: number) => number;
};

// the flight section's plane reports where it is here (no DOM writes every frame)
export type FlightReport = { flying: boolean; x: number; y: number };
declare global {
  interface Window {
    __flight?: FlightReport;
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
const centre = (el: Element): Pt => {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, h: 0 };
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// Catmull-Rom through four points, at t (0..1 between p1 and p2)
const cr = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a0: number, a1: number, a2: number, a3: number) =>
    0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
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

    // elements are looked up once and kept while they're still on the page
    const found = new Map<string, Element | null>();
    const q = (sel: string) => {
      const hit = found.get(sel);
      if (hit && hit.isConnected) return hit;
      const el = document.querySelector(sel);
      found.set(sel, el);
      return el;
    };

    const hero = () => q("[data-tour-hero]") as HTMLElement | null;
    // the hero's own scroll timeline: p (0-1) to page scroll
    const heroAt = (p: number) => {
      const h = hero();
      return h ? pageTop(h) + heroR(p) * (h.offsetHeight - vh()) : 0;
    };

    // ----- keyframed routes: a smooth curve through key points -----
    // a smooth curve through key points: centripetal Catmull-Rom, which never
    // kinks or overshoots into hooks however unevenly the points are spaced,
    // sampled every ~10px so it stays smooth on long stretches
    const curve = (keys: Pt[]): Pt[] => {
      const out: Pt[] = [];
      const knot = (p: Pt, q: Pt) => Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y)) || 1e-4;
      const lerp = (A: { x: number; y: number }, B: { x: number; y: number }, ta: number, tb: number, t: number) => {
        const u = (t - ta) / (tb - ta);
        return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u };
      };
      for (let i = 0; i < keys.length - 1; i++) {
        const p1 = keys[i];
        const p2 = keys[i + 1];
        const p0 = keys[i - 1] ?? { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y, h: p1.h };
        const p3 = keys[i + 2] ?? { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y, h: p2.h };
        const t1 = knot(p0, p1);
        const t2 = t1 + knot(p1, p2);
        const t3 = t2 + knot(p2, p3);
        const per = Math.max(6, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 10));
        for (let k = 0; k < per; k++) {
          const t = t1 + ((t2 - t1) * k) / per;
          const A1 = lerp(p0, p1, 0, t1, t);
          const A2 = lerp(p1, p2, t1, t2, t);
          const A3 = lerp(p2, p3, t2, t3, t);
          const B1 = lerp(A1, A2, 0, t2, t);
          const B2 = lerp(A2, A3, t1, t3, t);
          const C = lerp(B1, B2, t1, t2, t);
          const u = k / per;
          out.push({ x: C.x, y: C.y, h: p1.h + (p2.h - p1.h) * ease(u) });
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

    // where along a route (0-1, by distance) each key point falls
    const keyFractions = (keys: Pt[]): number[] => {
      const d = [0];
      for (let i = 1; i < keys.length; i++) d.push(d[i - 1] + Math.hypot(keys[i].x - keys[i - 1].x, keys[i].y - keys[i - 1].y));
      const total = d[d.length - 1] || 1;
      return d.map((v) => v / total);
    };

    // INTRO: it comes back in from the top right (where the 3D plane left) and
    // flies the route drawn below, round the statement and through two loops on
    // the right. It never crosses the words. Its trail is dots that fade, so no old path is left lying about.
    const marks = () => Array.from(document.querySelectorAll<HTMLElement>("[data-hl]"));
    // The intro's points are measured from the pinned hero stage (not the
    // window), so they stay attached to it after it lets go and scrolls away.
    const introKeys = (el: Element): Pt[] => {
      const r = el.getBoundingClientRect();
      const st = (q("[data-stage]") as HTMLElement | null)?.getBoundingClientRect();
      const ox = st?.left ?? 0;
      const oy = st?.top ?? 0;
      const W = st?.width ?? vw();
      const H = Math.min(st?.height ?? vh(), vh());
      const X = (f: number) => ox + W * f;
      const Y = (f: number) => oy + H * f;
      // on a phone the words fill the width: round the statement and away, no loop
      if (W < 700)
        return [
          { x: X(1) + 50, y: Y(0.05), h: 1 },
          { x: X(0.7), y: Math.max(r.top - H * 0.1, oy + 90), h: 0.95 },
          { x: X(0.3), y: Math.max(r.top - H * 0.07, oy + 96), h: 0.9 },
          { x: ox + 24, y: r.top + r.height * 0.2, h: 0.85 },
          { x: ox + 22, y: r.top + r.height * 0.6, h: 0.8 },
          { x: X(0.2), y: r.bottom + H * 0.05, h: 0.75 },
          { x: X(0.5), y: r.bottom + H * 0.09, h: 0.75 },
          { x: X(0.8), y: r.bottom + H * 0.08, h: 0.8 },
          { x: X(1) - 26, y: r.bottom + H * 0.16, h: 0.85 },
          { x: X(0.8), y: Y(0.95), h: 0.85 },
          { x: X(0.6), y: Y(1.1), h: 0.85 },
        ];
      // The route Srivathsa drew (as fractions of the screen): in from the top
      // right, a long sweep left across the top, down the far left side, along
      // the bottom under the words, up to the right into a small loop, then one
      // big loop round the right side and out at the bottom. It stays clear of
      // the words the whole way.
      // On any screen the words sit somewhere a little different, so a point that
      // would land on them is pushed out to the nearest clear side (28px away).
      const pad = 28;
      const P = (fx: number, fy: number, h: number): Pt => {
        const x = X(fx);
        const y = Y(fy);
        if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return { x, y, h };
        const out = [
          { d: x - (r.left - pad), x: Math.max(r.left - pad, ox + 30), y },
          { d: r.right + pad - x, x: r.right + pad, y },
          { d: y - (r.top - pad), x, y: r.top - pad },
          { d: r.bottom + pad - y, x, y: r.bottom + pad },
        ].sort((a, b) => a.d - b.d)[0];
        return { x: out.x, y: out.y, h };
      };
      return [
        P(1.03, 0.02, 1),
        P(0.89, 0.1, 1),
        P(0.82, 0.15, 0.95),
        P(0.66, 0.25, 0.9),
        P(0.55, 0.24, 0.9),
        P(0.44, 0.19, 0.9),
        P(0.33, 0.18, 0.9),
        P(0.22, 0.17, 0.88),
        P(0.13, 0.21, 0.86),
        P(0.085, 0.31, 0.84),
        P(0.066, 0.5, 0.82),
        P(0.066, 0.67, 0.8),
        P(0.085, 0.81, 0.78),
        P(0.13, 0.885, 0.76),
        P(0.2, 0.91, 0.75),
        P(0.29, 0.885, 0.75),
        P(0.38, 0.83, 0.76),
        P(0.47, 0.745, 0.78),
        P(0.56, 0.67, 0.8),
        // the small loop, clockwise
        P(0.64, 0.585, 0.82),
        P(0.7, 0.57, 0.84),
        P(0.725, 0.63, 0.85),
        P(0.69, 0.72, 0.85),
        P(0.645, 0.76, 0.84),
        P(0.598, 0.72, 0.84),
        P(0.583, 0.63, 0.86),
        // up into the big loop, round the right side and down
        P(0.6, 0.48, 0.9),
        P(0.655, 0.39, 0.94),
        P(0.74, 0.35, 0.97),
        P(0.825, 0.385, 1),
        P(0.887, 0.47, 1),
        P(0.912, 0.6, 1),
        P(0.912, 0.745, 0.98),
        P(0.89, 0.87, 0.95),
        P(0.84, 0.935, 0.92),
        P(0.76, 0.955, 0.88),
      ];
    };
    const introAt = (el: Element, t: number): Pt => along(curve(introKeys(el)), ease(t) * 0.12 + t * 0.88);
    // when each phrase paints: the first along the top, the second down the
    // left side, the third ("pages you can poke at") along the bottom.
    const PAINT_KEYS: [number, number][] = [
      [3, 8],
      [8, 12],
      [12, 17],
    ];
    let paintKey = "";
    const drafts = () => Array.from(document.querySelectorAll<HTMLElement>("[data-draft]"));
    // the drafts sit just under the sweep along the top: struck one after the other
    // (the plane flies right to left above them; these keys are where it's over each)
    const DRAFT_KEYS: [number, number][] = [
      [5, 8],
      [6, 8],
    ];
    const paint = (el: Element | null, t: number) => {
      const ms = marks();
      if (!el || !ms.length) return;
      const f = keyFractions(introKeys(el));
      const d = ease(clamp(t, 0, 1)) * 0.12 + clamp(t, 0, 1) * 0.88;
      const vals = ms.map((_, i) => {
        const phoneKeys: [number, number][] = [
          [1, 4],
          [4, 6],
          [6, 8],
        ];
        const [a, b] = (vw() < 700 ? phoneKeys[i] : PAINT_KEYS[i]) ?? [2, 8];
        return clamp((d - f[a]) / (f[b] - f[a] || 1), 0, 1);
      });
      // the crossed-out drafts above the statement are struck as it sweeps over them
      const ds = drafts();
      const strikes = ds.map((_, i) => {
        const [a, b] = (vw() < 700 ? [[0, 1], [1, 2]] : DRAFT_KEYS)[i] ?? [1, 3];
        return clamp((d - f[a]) / (f[b] - f[a] || 1), 0, 1);
      });
      const key = [...vals, ...strikes].map((v) => v.toFixed(3)).join("|");
      if (key === paintKey) return;
      paintKey = key;
      ms.forEach((m, i) => m.style.setProperty("--paint", vals[i].toFixed(3)));
      // set on the line (not just the words) so its pen note can follow the strike
      ds.forEach((m, i) => (m.parentElement ?? m).style.setProperty("--cross", strikes[i].toFixed(3)));
    };

    // WORK: the section is pinned and each project gets the same stretch of
    // scroll. The plane rides the dotted rail between the names and the stack,
    // nose pointing at the project you're on. Near the end of each stretch it
    // glides down the rail to the next name, arriving just as that project's
    // sheet is laid on top. Calm: one name per 60% of a screen.
    const workAt = (el: Element, t: number): Pt => {
      const rail = el.getBoundingClientRect();
      const rows = Array.from(document.querySelectorAll("li[data-row]"));
      if (!rows.length) return { x: rail.left, y: rail.top, h: 0.25 };
      const ys = rows.map((row) => {
        const b = (row.querySelector("a > span") ?? row).getBoundingClientRect();
        return b.top + b.height / 2;
      });
      const n = ys.length;
      const seg = clamp(t, 0, 1) * n;
      const k = Math.min(n - 1, Math.floor(seg));
      const u = seg - k;
      const g = k < n - 1 ? ease(clamp((u - 0.62) / 0.38, 0, 1)) : 0;
      const y = ys[k] + (ys[Math.min(k + 1, n - 1)] - ys[k]) * g;
      return { x: rail.left + rail.width / 2 + 2, y, h: 0.25 + Math.sin(g * Math.PI) * 0.2 };
    };

    // DESK: it comes down past the "About me" heading on the left, swings in
    // and flies right across the top of the desk, makes one wide turn down by
    // the right edge, flies back left lower down, and slips down the left side to
    // exactly where the flight section's plane takes off. High over the desk,
    // its shadow passing over the things on it.
    const deskAt = (el: Element, t: number): Pt => {
      const b = el.getBoundingClientRect();
      const L = b.left;
      const W = b.width;
      const T = b.top;
      const edge = (x: number) => clamp(x, 34, vw() - 34);
      const rail = q("[data-tour-marker]");
      const fromWork = rail ? workAt(rail, 1) : null;
      const keys: Pt[] = [
        ...(fromWork ? [fromWork] : []),
        { x: edge(L - W * 0.03), y: T - 60, h: 1 },
        { x: edge(L + W * 0.04), y: T + 70, h: 0.9 },
        { x: L + W * 0.4, y: T + 120, h: 0.95 },
        { x: L + W * 0.78, y: T + 190, h: 1 },
        { x: edge(L + W * 0.93), y: T + 300, h: 1 },
        { x: L + W * 0.78, y: T + 395, h: 0.95 },
        { x: L + W * 0.45, y: T + 400, h: 0.9 },
        { x: edge(L + W * 0.12), y: T + 530, h: 0.95 },
      ];
      const flight = q("[data-tour-flight]")?.getBoundingClientRect();
      if (flight) {
        // the last stretch already points the way the flight plane sets off (down
        // and to the right), so the handover has no turn in it
        keys.push({ x: edge(flight.left - 160), y: flight.top - 190, h: 0.95 });
        keys.push({ x: flight.left - 90, y: flight.top - 70, h: 1 });
      } else keys.push({ x: L - 60, y: b.bottom + 20, h: 0.9 });
      return along(curve(keys), t);
    };

    // the letter's approach: from the end of the flight section (or, on phones,
    // a screen above the stamp) to the moment the stamp is 62% down the screen
    const approachFrom = (stampEl: Element) => {
      const land = pageTop(stampEl) - vh() * 0.62;
      const fl = q("[data-tour-flight]") as HTMLElement | null;
      if (fl && !phone()) return { start: pageTop(fl) - vh() * 0.95 + fl.offsetHeight + vh() * 0.8, land };
      return { start: land - vh() * 1.2, land };
    };

    const flightReport = (): FlightReport => window.__flight ?? { flying: false, x: 0, y: 0 };

    const stops: Stop[] = [
      {
        name: "intro",
        phone: true,
        el: () => q("[data-hl]")?.closest("p")?.parentElement ?? null,
        window: () => [heroAt(0.835), heroAt(0.99)],
        at: (el, t) => introAt(el, t),
        // pinned until the hero's track ends
        moved: (Y) => Math.max(Y, heroAt(1)),
      },
      {
        name: "work",
        el: () => q("[data-tour-marker]"),
        // exactly the stretch the Work section is pinned for
        window: () => {
          const tr = q("[data-work-track]") as HTMLElement | null;
          if (!tr) return [0, 0];
          const top = pageTop(tr) - 76;
          return [top, top + tr.offsetHeight - (vh() - 76)];
        },
        at: (el, t) => workAt(el, t),
        // pinned while its stretch of scroll lasts
        moved: (Y) => {
          const tr = q("[data-work-track]") as HTMLElement | null;
          if (!tr) return Y;
          const ps = pageTop(tr) - 76;
          const pe = ps + tr.offsetHeight - (vh() - 76);
          return Y - (clamp(Y, ps, pe) - ps);
        },
      },
      {
        name: "desk",
        el: () => q("[data-tour-desk]"),
        // runs right up to the moment the flight section's plane takes off
        window: (el) => {
          const f = q("[data-tour-flight]");
          // from the moment the work section lets go, so there's no gap to jump
          const tr = q("[data-work-track]") as HTMLElement | null;
          const start = tr ? pageTop(tr) + tr.offsetHeight - vh() : pageTop(el) - vh() * 0.55;
          return [start, f ? pageTop(f) - vh() * 0.95 : pageTop(el) + (el as HTMLElement).offsetHeight];
        },
        at: deskAt,
      },
      {
        name: "flight",
        hidden: true,
        el: () => q("[data-tour-flight]"),
        // the same range the flight section's own plane uses, so they hand over cleanly
        window: (el) => {
          const h = (el as HTMLElement).offsetHeight;
          return [pageTop(el) - vh() * 0.95, pageTop(el) - vh() * 0.95 + h + vh() * 0.8];
        },
        at: (el, t) => {
          const b = el.getBoundingClientRect();
          const f = flightReport();
          // while the flight section's own plane is flying, follow it exactly (invisibly)
          if (f.flying) return { x: b.left + f.x, y: b.top + f.y, h: 0.6 };
          return t < 0.5 ? { x: b.left - 90, y: b.top - 70, h: 1 } : { x: b.right + 60, y: b.bottom + 60, h: 1 };
        },
      },
      {
        name: "letter",
        phone: true,
        el: () => q("[data-tour-stamp]"),
        // it picks up straight from the flight section (no gap between them), flies
        // down the right-hand side of the page in an easy S, and lands on the stamp
        window: (el) => [approachFrom(el).start, Number.POSITIVE_INFINITY],
        at: (el, _t, S) => {
          const c = centre(el);
          const stamp = { x: c.x - 6, y: c.y - 4, h: 0 };
          const { start, land } = approachFrom(el);
          const u = clamp((S - start) / (land - start || 1), 0, 1);
          if (u >= 1) return stamp;
          const fl = q("[data-tour-flight]");
          const from = fl && !phone() ? fl.getBoundingClientRect() : null;
          const a = from ? { x: from.right + 60, y: from.bottom + 60, h: 1 } : { x: vw() + 50, y: c.y - vh() * 0.9, h: 1 };
          const W = vw();
          const dy = stamp.y - a.y;
          const keys: Pt[] = [
            a,
            { x: Math.min(W - 36, Math.max(a.x, W * 0.88) + W * 0.04), y: a.y + dy * 0.35, h: 0.9 },
            { x: W * 0.89, y: a.y + dy * 0.6, h: 0.75 },
            { x: Math.min(W * 0.92, W - 40), y: a.y + dy * 0.78, h: 0.55 },
            { x: stamp.x + (W * 0.9 - stamp.x) * 0.45, y: a.y + dy * 0.9, h: 0.3 },
            stamp,
          ];
          return along(curve(keys), ease(u) * 0.35 + u * 0.65);
        },
      },
    ];

    const phone = () => !window.matchMedia("(min-width: 861px)").matches;
    let sent = false;
    const onSent = () => (sent = true);
    const onReset = () => (sent = false);
    window.addEventListener("tour:letter-sent", onSent);
    window.addEventListener("tour:letter-reset", onReset);

    // ----- your turn: a route drawn on the contact page (see RouteDoodle) -----
    // The plane lifts off the stamp, flies to the start of your line, flies your
    // line, and comes home to the stamp. The route is kept in page coordinates,
    // so it stays on your ink while you scroll.
    let doodle: { line: Pt[]; len: number; start: number } | null = null;
    const DOODLE_SPEED = 430; // px a second along the line
    const onDoodle = (e: Event) => {
      const drawn = (e as CustomEvent<{ x: number; y: number }[]>).detail;
      const stampEl = q("[data-tour-stamp]");
      if (doodle || sent || !stampEl || drawn.length < 2) return;
      const c = centre(stampEl);
      const home: Pt = { x: c.x - 6 + window.scrollX, y: c.y - 4 + window.scrollY, h: 0 };
      // thin the hand-drawn points out (the curve smooths between them)
      const ink: Pt[] = [];
      for (const p of drawn) {
        const last = ink[ink.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 22) ink.push({ x: p.x, y: p.y, h: 0.8 });
      }
      const end = drawn[drawn.length - 1];
      if (Math.hypot(end.x - ink[ink.length - 1].x, end.y - ink[ink.length - 1].y) > 6) ink.push({ ...end, h: 0.8 });
      const first = ink[0];
      const last = ink[ink.length - 1];
      // a short climb off the stamp, and a wide easy turn back to it at the end
      const lift: Pt = { x: home.x + (first.x - home.x) * 0.3, y: Math.min(home.y, first.y) - 70, h: 1 };
      const back: Pt = { x: last.x + (home.x - last.x) * 0.55, y: Math.min(last.y, home.y) - 90, h: 1 };
      const line = curve([home, lift, ...ink, back, home]);
      let len = 0;
      for (let i = 1; i < line.length; i++) len += Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
      doodle = { line, len, start: performance.now() };
    };
    window.addEventListener("tour:doodle", onDoodle);
    // where it is on the drawn route at time `now` (screen coordinates), or null when done
    const doodleAt = (now: number): Pt | null => {
      if (!doodle) return null;
      const T = doodle.len / DOODLE_SPEED + 0.5; // a little extra time to ease in and out
      const t = (now - doodle.start) / 1000 / T;
      if (t >= 1) return null;
      const u = ease(t) * 0.5 + t * 0.5;
      const p = along(doodle.line, u);
      // high in the middle, settling down as it comes home
      const h = Math.min(p.h, 0.25 + Math.sin(Math.PI * t) * 0.9);
      return { x: p.x - window.scrollX, y: p.y - window.scrollY, h };
    };

    // ink: 1 = a normal trail; less while the pen is running dry (see dryInk)
    type Where = { want: Pt | null; visible: number; stop?: string; dots?: boolean; ink?: number; t?: number };

    // ----- the pen runs dry, once -----
    // Just after Work, coming down to the desk, the trail thins out and stops, as if
    // the pen were out of ink. Then the plane gives itself a quick shake, a
    // scribbled note says so, and the ink comes back. Once per visit.
    // (fractions of the desk stretch: starts fading, runs out, ink back)
    const DRY = [0.37, 0.45, 0.53];
    let dryDone = false;
    let shakeAt = -1;
    const dryInk = (t: number) => {
      if (dryDone) return 1;
      if (t < DRY[0]) return 1;
      if (t < DRY[1]) return 1 - ((t - DRY[0]) / (DRY[1] - DRY[0])) * 0.8; // fading, more and more sparse
      if (t < DRY[2]) return 0; // dry
      return 1;
    };
    // where the plane is for scroll position S (read off the page as it is now)
    const where = (S: number): Where => {
      const list = stops.filter((st) => (!phone() || st.phone) && st.el());
      if (list.length === 0 || S < heroAt(0.835)) return { want: null, visible: 0 };
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        const el = st.el() as Element;
        const [a, b] = st.window(el);
        const atS = (t: number) => st.at(el, t, a + t * (b - a));
        if (i === 0 && S < a) return { want: atS(0), visible: 0 };
        if (S >= a && S <= b) {
          if (b === Number.POSITIVE_INFINITY) return { want: st.at(el, 0, S), visible: 1, stop: st.name };
          const t = clamp((S - a) / (b - a), 0, 1);
          const hide = st.hidden && flightReport().flying;
          // it leaves fading dots behind it, except on the work rail (the rail is its path)
          const dots = st.name === "desk" || st.name === "intro";
          const ink = st.name === "desk" ? dryInk(t) : 1;
          return { want: st.at(el, t, S), visible: hide ? 0 : 1, stop: st.name, dots, ink, t };
        }
        const next = list[i + 1];
        if (next && S > b) {
          const nel = next.el() as Element;
          const [na, nb] = next.window(nel);
          if (S < na) {
            // between two stops: leave the way it was going, arrive the way the next
            // stop continues (Catmull-Rom through the points either side): no corners
            const t = clamp((S - b) / (na - b), 0, 1);
            const span = nb === Number.POSITIVE_INFINITY ? vh() : nb - na;
            // Each end is taken where it will be on screen at its own moment (the
            // page carries things up the screen as you scroll, pinned ones aside),
            // so the plane flies one fixed curve across the screen while the page
            // slides beneath it: no drop and no climb, and it lands exactly on its
            // next spot the moment that stop begins.
            const at = (stp: Stop, e: Element, t2: number, X: number): Pt => {
              const p = stp.at(e, t2, X);
              const mv = stp.moved ?? ((Y: number) => Y);
              // (the page is measured as it is now, at the real scroll position)
              return { ...p, y: p.y + mv(window.scrollY) - mv(X) };
            };
            const P0 = at(st, el, 0.92, a + 0.92 * (b - a));
            const P1 = at(st, el, 1, b);
            const P2 = at(next, nel, 0, na);
            const P3 = at(next, nel, 0.08, na + span * 0.08);
            // from the intro into the work, it keeps flying the whole way (never
            // parked): a wide arc up the right side that comes in to the rail
            // from the right, already pointing at the first project's name
            const p =
              st.name === "intro" && next.name === "work"
                ? along(
                    curve([
                      P1,
                      { x: P1.x - vw() * 0.05, y: P1.y - vh() * 0.02, h: 0.8 },
                      { x: P2.x + vw() * 0.2, y: (P1.y + P2.y) / 2, h: 0.7 },
                      { x: P2.x + vw() * 0.1, y: P2.y - 4, h: 0.5 },
                      P2,
                    ]),
                    t,
                  )
                : cr(P0, P1, P2, P3, ease(t) * 0.3 + t * 0.7);
            return {
              want: { ...p, h: P1.h + (P2.h - P1.h) * t + Math.sin(t * Math.PI) * 0.35 },
              visible: 1,
              stop: "transit",
              dots: true,
            };
          }
        }
      }
      return { want: null, visible: 1 };
    };

    // wind: a click anywhere knocks the plane away from the click
    const push = { x: 0, y: 0, vx: 0, vy: 0 };
    let shownAt = { x: vw() + 100, y: -100 };
    const gust = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a, button, input, textarea, [data-tour-flight], [data-live], #contact[data-doodle]")) return;
      const dx = shownAt.x - e.clientX;
      const dy = shownAt.y - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const f = 1 / (1 + d / 260);
      push.vx += (dx / d) * 800 * f;
      push.vy += (dy / d) * 800 * f;
    };
    window.addEventListener("pointerdown", gust);
    const tellLanded = () => window.dispatchEvent(new CustomEvent("tour:landed", { detail: landedState }));
    window.addEventListener("tour:ask-landed", tellLanded);

    // ----- the trail: dots left on the page behind the plane, fading out -----
    // Each dot is a tiny element placed ON the page (or on the pinned hero, while
    // that's where it's flying), so dots scroll with the paper for free: nothing
    // is redrawn as you scroll. They fade with a CSS animation and remove themselves.
    const pageLayer = document.createElement("div");
    pageLayer.className = s.dots;
    document.body.appendChild(pageLayer);
    let stageLayer: HTMLDivElement | null = null;
    const layerFor = (stop?: string): { el: HTMLElement; dx: number; dy: number } => {
      const stage = stop === "intro" ? (q("[data-stage]") as HTMLElement | null) : null;
      if (stage) {
        if (!stageLayer || !stageLayer.isConnected) {
          stageLayer = document.createElement("div");
          stageLayer.className = s.dots;
          stage.appendChild(stageLayer);
        }
        const b = stage.getBoundingClientRect();
        return { el: stageLayer, dx: -b.left, dy: -b.top };
      }
      return { el: pageLayer, dx: window.scrollX, dy: window.scrollY };
    };
    const matTop = () => q("#about")?.getBoundingClientRect() ?? null;
    let lastDot: { x: number; y: number; layer: HTMLElement | null } = { x: -999, y: -999, layer: null };
    const dropDot = (x: number, y: number, stop?: string, ink = 1) => {
      if (ink <= 0.02) return;
      const L = layerFor(stop);
      const px = x + L.dx;
      const py = y + L.dy;
      // a drying pen skips: the dots get further apart as well as fainter
      if (L.el === lastDot.layer && Math.hypot(px - lastDot.x, py - lastDot.y) < 15 / Math.max(ink, 0.25)) return;
      lastDot = { x: px, y: py, layer: L.el };
      const m = matTop();
      const onMat = !!m && y > m.top && y < m.bottom;
      const dot = document.createElement("i");
      dot.className = onMat ? `${s.dot} ${s.light}` : s.dot;
      dot.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      if (ink < 1) dot.style.setProperty("--a", (0.75 * ink).toFixed(2));
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      L.el.appendChild(dot);
    };

    // the note written beside the plane when it shakes its pen
    const scribble = (x: number, y: number) => {
      const n = document.createElement("span");
      const m = matTop();
      const onMat = !!m && y > m.top && y < m.bottom;
      n.className = onMat ? `${s.scribble} ${s.light}` : s.scribble;
      n.textContent = "*shakes pen*";
      // just under the plane (clear of the notes on the desk), kept on screen
      const nx = clamp(x - 70, 16, vw() - 150);
      n.style.transform = `translate(${(nx + window.scrollX).toFixed(0)}px, ${(y + window.scrollY + 30).toFixed(0)}px) rotate(-4deg)`;
      n.addEventListener("animationend", () => n.remove(), { once: true });
      pageLayer.appendChild(n);
    };

    let angle = -0.6;
    let shown = 0;
    let last = performance.now();
    let raf = 0;
    let away = 0; // flying off with a sent letter
    const corr = { x: 0, y: 0 }; // eases out any sudden jump in the route
    let lastWant: Pt | null = null;
    let lastScroll = window.scrollY;
    let landedState = false;
    let wasDry = false;
    let noted = false;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const S = window.scrollY;
      // the intro's highlights are painted by the plane as it crosses them
      const ia = heroAt(0.835);
      const ib = heroAt(0.99);
      paint(q("[data-hl]")?.closest("p")?.parentElement ?? null, ib > ia ? (S - ia) / (ib - ia) : 1);
      let here = where(S);
      const drawn = doodleAt(now);
      if (doodle && !drawn) {
        doodle = null;
        window.dispatchEvent(new Event("tour:doodle-done"));
      }
      if (drawn) here = { want: drawn, visible: 1, stop: "doodle", dots: true };
      // the pen just ran dry and the ink is back: shake it (once)
      if (!dryDone && here.stop === "desk" && wasDry && (here.t ?? 0) >= DRY[2]) {
        dryDone = true;
        shakeAt = now;
      }
      wasDry = here.stop === "desk" && here.ink === 0 ? true : here.stop === "desk" ? wasDry : false;
      let want = here.want ?? (lastWant ? { ...lastWant } : { x: vw() + 100, y: -100, h: 1 });
      const resting = here.stop === "letter";
      if (sent && resting) {
        away = Math.min(1, away + dt * 0.9);
        want = { x: want.x + away * away * vw(), y: want.y - away * away * vh() * 1.1, h: 1 };
      } else if (!sent) away = 0;

      // a jump the scroll can't explain (resize, jump link): ease across it
      if (lastWant) {
        const scrolled = Math.abs(S - lastScroll);
        const jump = Math.hypot(want.x - lastWant.x, want.y - lastWant.y);
        if (jump > 80 + scrolled * 1.5) {
          corr.x += lastWant.x - want.x;
          corr.y += lastWant.y - want.y;
        }
      }
      lastWant = { ...want };
      lastScroll = S;
      const k = 1 - Math.exp(-7 * dt);
      corr.x -= corr.x * k;
      corr.y -= corr.y * k;

      // which way it faces: along the route a little ahead, not the way the screen moved
      let heading = angle;
      if (here.stop === "work") {
        // nose pointing left at the name; dipping as it glides down to the next
        const a2 = where(S + 10).want;
        const b2 = where(S - 10).want;
        const dy = a2 && b2 ? a2.y - b2.y : 0;
        heading = Math.PI - clamp(Math.atan2(dy, 24), -1.1, 1.1);
      } else if (drawn) {
        const a2 = doodleAt(now + 30);
        const b2 = doodleAt(now - 30);
        if (a2 && b2 && Math.hypot(a2.x - b2.x, a2.y - b2.y) > 0.8) heading = Math.atan2(a2.y - b2.y, a2.x - b2.x);
      } else if (here.want) {
        const ahead = where(S + 10).want;
        const behind = where(S - 10).want;
        if (ahead && behind) {
          const dx = ahead.x - behind.x;
          const dy = ahead.y - behind.y;
          if (Math.hypot(dx, dy) > 0.8) heading = Math.atan2(dy, dx);
          // settled on the stamp: it rests at a jaunty angle
          else if (here.stop === "letter") heading = -0.5;
        }
      }
      const turn = wrap(heading - angle);
      // big swings (settling beside a project name, leaving it) turn more gently
      const rate = Math.abs(turn) > 1 ? 6 : 12;
      angle += turn * (1 - Math.exp(-rate * dt));

      push.vx += (-push.x * 40 - push.vx * 6) * dt;
      push.vy += (-push.y * 40 - push.vy * 6) * dt;
      push.x += push.vx * dt;
      push.y += push.vy * dt;

      // LETTER: as it reaches the stamp it shrinks into it and becomes the stamp's picture
      const stampEl = q("[data-tour-stamp]") as HTMLElement | null;
      let landing = 1;
      let landed = false;
      if (resting && stampEl && !sent) {
        const c = centre(stampEl);
        const dist = Math.hypot(want.x + corr.x - c.x, want.y + corr.y - c.y);
        landing = clamp(dist / 140, 0.35, 1);
        landed = dist < 10;
      }
      if (stampEl && landed !== landedState) {
        landedState = landed;
        if (landed) stampEl.dataset.landed = "";
        else delete stampEl.dataset.landed;
        // tells the drawing layer it's your turn (or not any more)
        if (!doodle) window.dispatchEvent(new CustomEvent("tour:landed", { detail: landed }));
      }
      shown += ((landed ? 0 : here.visible) - shown) * (1 - Math.exp(-10 * dt));

      const h = clamp(want.h, 0, 1.3);
      const size = (phone() ? 0.7 : 1) * (0.9 + 0.4 * h) * landing;
      const x = want.x + corr.x + push.x;
      const y = want.y + corr.y + push.y;
      shownAt = { x, y };
      // a quick shake of the pen, dying away over about two thirds of a second
      let shake = 0;
      if (shakeAt >= 0) {
        const st = (now - shakeAt) / 1000;
        if (st < 0.7) shake = Math.sin(st * 46) * Math.exp(-st * 5) * 22;
        if (!noted && st > 0.05) {
          noted = true;
          scribble(x, y);
        }
      }
      const deg = (angle * 180) / Math.PI + shake;
      // it rolls into a turn about its own long axis
      const roll = clamp(turn * 2.2, -0.7, 0.7) * (180 / Math.PI);
      pl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${deg.toFixed(2)}deg) perspective(400px) rotateX(${roll.toFixed(1)}deg) scale(${size.toFixed(3)})`;
      pl.style.opacity = shown.toFixed(3);
      sh.style.transform = `translate(${(x + 6 + h * 26).toFixed(1)}px, ${(y + 10 + h * 40).toFixed(1)}px) rotate(${deg.toFixed(2)}deg) scale(${size.toFixed(3)})`;
      sh.style.opacity = (shown * (0.3 - h * 0.12)).toFixed(3);
      if (shown > 0.5 && !landed && here.want && here.dots) dropDot(x, y, here.stop, here.ink ?? 1);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      pageLayer.remove();
      stageLayer?.remove();
      delete document.documentElement.dataset.tour;
      window.removeEventListener("pointerdown", gust);
      window.removeEventListener("tour:ask-landed", tellLanded);
      window.removeEventListener("tour:doodle", onDoodle);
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
