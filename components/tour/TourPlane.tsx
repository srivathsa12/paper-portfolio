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
    const curve = (keys: Pt[], per = 24): Pt[] => {
      const out: Pt[] = [];
      for (let i = 0; i < keys.length - 1; i++) {
        const p0 = keys[i - 1] ?? keys[i];
        const p1 = keys[i];
        const p2 = keys[i + 1];
        const p3 = keys[i + 2] ?? p2;
        for (let k = 0; k < per; k++) {
          const t = k / per;
          out.push({ ...cr(p0, p1, p2, p3, t), h: p1.h + (p2.h - p1.h) * t });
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

    // A route through key points, each pinned to a moment (anchor, 0-1): the
    // plane is at key k exactly at moment anchor[k], and in between it moves
    // along the curve at the pace that takes.
    type Key = Pt & { a: number };
    const keyed = (keys: Key[], t: number): Pt => {
      const line = curve(keys);
      const per = 24;
      const k = Math.max(0, keys.findIndex((key, i) => i > 0 && t <= key.a) - 1);
      if (t <= keys[0].a) return keys[0];
      if (t >= keys[keys.length - 1].a) return keys[keys.length - 1];
      const u = (t - keys[k].a) / (keys[k + 1].a - keys[k].a || 1);
      const seg = line.slice(k * per, (k + 1) * per + 1);
      return along(seg, u);
    };

    // INTRO: it comes back in from the top right (where the 3D plane left) and
    // flies down through the statement, passing over each highlighted phrase in
    // reading order. Each phrase is painted as the plane crosses it, so the
    // last one is finished just as the plane leaves, heading down to the work.
    // (Nothing is left drawn behind it: its dots fade.)
    const marks = () => Array.from(document.querySelectorAll<HTMLElement>("[data-hl]"));
    const MARK_AT = [0.38, 0.58, 0.78];
    const introAt = (el: Element, t: number): Pt => {
      const r = el.getBoundingClientRect();
      const keys: Key[] = [
        { x: vw() + 60, y: vh() * 0.1, h: 1, a: 0 },
        { x: Math.min(r.right + 80, vw() - 60), y: Math.max(r.top - 50, 100), h: 0.9, a: 0.2 },
      ];
      marks().forEach((m, i) => {
        const b = m.getBoundingClientRect();
        keys.push({ x: b.left + b.width / 2, y: b.top + b.height / 2, h: 0.55, a: MARK_AT[i] ?? 0.3 + i * 0.22 });
      });
      keys.push({ x: r.left + r.width * 0.78, y: r.bottom + 70, h: 0.7, a: 1 });
      return keyed(keys, t);
    };
    // how much of each phrase is painted, for intro progress t
    let paintKey = "";
    const paint = (t: number) => {
      const ms = marks();
      const vals = ms.map((_, i) => clamp((t - ((MARK_AT[i] ?? 0.3 + i * 0.22) - 0.09)) / 0.17, 0, 1));
      const key = vals.map((v) => v.toFixed(3)).join("|");
      if (key === paintKey) return;
      paintKey = key;
      ms.forEach((m, i) => m.style.setProperty("--paint", vals[i].toFixed(3)));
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

    // DESK: down the left side of the desk in a gentle wave, high, its shadow
    // on the things below, to exactly where the flight section's plane starts.
    // About as far as the page scrolls, so it moves at the page's own pace.
    const deskAt = (el: Element, t: number): Pt => {
      const b = el.getBoundingClientRect();
      const keys: Pt[] = [
        { x: b.left + b.width * 0.1, y: b.top + 30, h: 0.9 },
        { x: b.left + b.width * 0.24, y: b.top + b.height * 0.28, h: 1 },
        { x: b.left + b.width * 0.06, y: b.top + b.height * 0.55, h: 0.95 },
        { x: b.left + b.width * 0.16, y: b.top + b.height * 0.8, h: 0.9 },
      ];
      const flight = q("[data-tour-flight]")?.getBoundingClientRect();
      if (flight) {
        // the last stretch already points the way the flight plane sets off (down
        // and to the right), so the handover has no turn in it
        keys.push({ x: flight.left - 175, y: flight.top - 170, h: 0.95 });
        keys.push({ x: flight.left - 90, y: flight.top - 70, h: 1 });
      } else keys.push({ x: b.left - 60, y: b.bottom + 20, h: 0.9 });
      return along(curve(keys), t);
    };

    const flightReport = (): FlightReport => window.__flight ?? { flying: false, x: 0, y: 0 };

    const stops: Stop[] = [
      {
        name: "intro",
        phone: true,
        el: () => q("[data-hl]")?.closest("p") ?? null,
        window: () => [heroAt(0.835), heroAt(0.97)],
        at: (el, t) => introAt(el, t),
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
      },
      {
        name: "desk",
        el: () => q("[data-tour-desk]"),
        // runs right up to the moment the flight section's plane takes off
        window: (el) => {
          const f = q("[data-tour-flight]");
          return [pageTop(el) - vh() * 0.55, f ? pageTop(f) - vh() * 0.8 : pageTop(el) + (el as HTMLElement).offsetHeight];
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
          return [pageTop(el) - vh() * 0.8, pageTop(el) - vh() * 0.8 + h + vh() * 0.35];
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

    type Where = { want: Pt | null; visible: number; stop?: string; dots?: boolean };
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
          return { want: st.at(el, t, S), visible: hide ? 0 : 1, stop: st.name, dots };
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
            const P0 = atS(0.92);
            const P1 = atS(1);
            const P2 = next.at(nel, 0, na);
            const P3 = next.at(nel, 0.08, na + span * 0.08);
            const p = cr(P0, P1, P2, P3, ease(t) * 0.3 + t * 0.7);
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
      if ((e.target as HTMLElement).closest("a, button, input, textarea, [data-tour-flight]")) return;
      const dx = shownAt.x - e.clientX;
      const dy = shownAt.y - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const f = 1 / (1 + d / 260);
      push.vx += (dx / d) * 800 * f;
      push.vy += (dy / d) * 800 * f;
    };
    window.addEventListener("pointerdown", gust);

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
    const dropDot = (x: number, y: number, stop?: string) => {
      const L = layerFor(stop);
      const px = x + L.dx;
      const py = y + L.dy;
      if (L.el === lastDot.layer && Math.hypot(px - lastDot.x, py - lastDot.y) < 15) return;
      lastDot = { x: px, y: py, layer: L.el };
      const m = matTop();
      const onMat = !!m && y > m.top && y < m.bottom;
      const dot = document.createElement("i");
      dot.className = onMat ? `${s.dot} ${s.light}` : s.dot;
      dot.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      L.el.appendChild(dot);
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

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const S = window.scrollY;
      // the intro's highlights are painted by the plane as it crosses them
      const ia = heroAt(0.835);
      const ib = heroAt(0.97);
      paint(ib > ia ? (S - ia) / (ib - ia) : 1);
      const here = where(S);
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
      if (here.stop === "letter") heading = -0.5;
      else if (here.stop === "work") {
        // nose pointing left at the name; dipping as it glides down to the next
        const a2 = where(S + 10).want;
        const b2 = where(S - 10).want;
        const dy = a2 && b2 ? a2.y - b2.y : 0;
        heading = Math.PI - clamp(Math.atan2(dy, 24), -1.1, 1.1);
      } else if (here.want) {
        const ahead = where(S + 10).want;
        const behind = where(S - 10).want;
        if (ahead && behind) {
          const dx = ahead.x - behind.x;
          const dy = ahead.y - behind.y;
          if (Math.hypot(dx, dy) > 0.8) heading = Math.atan2(dy, dx);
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
      }
      shown += ((landed ? 0 : here.visible) - shown) * (1 - Math.exp(-10 * dt));

      const h = clamp(want.h, 0, 1.3);
      const size = (phone() ? 0.7 : 1) * (0.9 + 0.4 * h) * landing;
      const x = want.x + corr.x + push.x;
      const y = want.y + corr.y + push.y;
      shownAt = { x, y };
      const deg = (angle * 180) / Math.PI;
      // it rolls into a turn about its own long axis
      const roll = clamp(turn * 2.2, -0.7, 0.7) * (180 / Math.PI);
      pl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${deg.toFixed(2)}deg) perspective(400px) rotateX(${roll.toFixed(1)}deg) scale(${size.toFixed(3)})`;
      pl.style.opacity = shown.toFixed(3);
      sh.style.transform = `translate(${(x + 6 + h * 26).toFixed(1)}px, ${(y + 10 + h * 40).toFixed(1)}px) rotate(${deg.toFixed(2)}deg) scale(${size.toFixed(3)})`;
      sh.style.opacity = (shown * (0.3 - h * 0.12)).toFixed(3);
      if (shown > 0.5 && !landed && here.want && here.dots) dropDot(x, y, here.stop);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      pageLayer.remove();
      stageLayer?.remove();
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
