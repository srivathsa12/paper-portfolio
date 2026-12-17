"use client";

// "The flight so far": milestone cards lie scattered on the mat, and a paper
// plane flies through them as you scroll. Storyboard:
//   0%   it glides in from the top left, high: bigger, shadow far below it
//   25%  it dives low and slips UNDER a card; that card's edge lifts as it passes
//   60%  it skims OVER a card; its shadow slides across the paper, the card stirs
//   100% it climbs away to the top right, leaving a faint dotted trail on the mat
// Click anywhere on the mat and a gust of wind blows out from that point: the
// cards sway on springs and the plane is knocked off its line for a moment.
//
// One loop (requestAnimationFrame, only while the section is on screen) moves
// everything from a single smoothed scroll value, so nothing drifts out of step.

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import a from "./About.module.css";

const COLORS = ["var(--sticky)", "var(--sky)", "var(--tangerine)", "var(--sticky-mint)", "var(--sticky-pink)"];
// where each card lies (left %, top px, tilt) and whether the plane passes over or under it
const LAYOUT = [
  { x: 1, y: 70, r: -4, pass: "over" },
  { x: 21, y: 250, r: 3, pass: "under" },
  { x: 41, y: 40, r: -2, pass: "over" },
  { x: 61, y: 236, r: 4, pass: "under" },
  { x: 81, y: 84, r: -3, pass: "over" },
] as const;

type Pt = { x: number; y: number; h: number };
type Body = { x: number; y: number; r: number; vx: number; vy: number; vr: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

// a smooth curve through the waypoints (Catmull-Rom); height h eases between them
function sampleRoute(pts: Pt[], per = 40) {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a0: number, a1: number, a2: number, a3: number) =>
        0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), h: p1.h + (p2.h - p1.h) * smooth(t) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export default function FlightCards() {
  const area = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const gusts = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = area.current;
    const pl = plane.current;
    const sh = shadow.current;
    const tr = trail.current;
    if (!el || !pl || !sh || !tr) return;
    const wide = () => window.matchMedia("(min-width: 861px)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const bodies: Body[] = cards.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }));
    const push = { x: 0, y: 0, vx: 0, vy: 0 }; // wind knocking the plane off its line

    // ----- the route, rebuilt whenever the size changes -----
    let route: Pt[] = [];
    let lengths: number[] = [];
    let total = 1;
    let passAt: number[] = [];
    const build = () => {
      const w = el.offsetWidth;
      const box = cards.map((c) => ({ cx: c.offsetLeft + c.offsetWidth / 2, cy: c.offsetTop + c.offsetHeight / 2, t: c.offsetTop, r: c.offsetLeft + c.offsetWidth }));
      const pts: Pt[] = [{ x: -90, y: -70, h: 1 }];
      box.forEach((b, i) => {
        const over = LAYOUT[i].pass === "over";
        pts.push({ x: b.cx, y: over ? b.cy - 30 : b.cy, h: over ? 0.55 : -1 });
        const next = box[i + 1];
        if (next) pts.push({ x: (b.r + next.cx - 40) / 2 + 20, y: (b.cy + next.cy) / 2 - 40, h: 0.3 });
      });
      pts.push({ x: w + 100, y: -80, h: 1 });
      route = sampleRoute(pts);
      lengths = [0];
      for (let i = 1; i < route.length; i++) lengths.push(lengths[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y));
      total = lengths[lengths.length - 1];
      // the plane has "passed" a card once it reaches the waypoint on that card
      passAt = box.map((b) => {
        let best = 0;
        let bd = Infinity;
        route.forEach((p, k) => {
          const d = Math.abs(p.x - b.cx) + Math.abs(p.y - b.cy) * 0.5;
          if (d < bd) {
            bd = d;
            best = k;
          }
        });
        return lengths[best];
      });
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(el);

    // where along the route (0-1) we should be, from the scroll position
    const target = { p: 0, s: 0 };
    const readScroll = () => {
      const b = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // start when the mat's top is 80% down the screen, finish when its bottom is 45% down
      target.p = clamp((vh * 0.8 - b.top) / (b.height + vh * 0.35), 0, 1);
    };

    // a point on the route at distance d
    const at = (d: number) => {
      d = clamp(d, 0, total);
      let lo = 0;
      let hi = lengths.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (lengths[mid] < d) lo = mid;
        else hi = mid;
      }
      const span = lengths[hi] - lengths[lo] || 1;
      const t = (d - lengths[lo]) / span;
      const A = route[lo];
      const B = route[hi];
      return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, h: A.h + (B.h - A.h) * t, i: lo };
    };

    let angle = 0;
    let bank = 0;
    let last = performance.now();
    let raf = 0;
    let running = false;
    let trailFor = -1;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      readScroll();
      target.s = still ? target.p : target.s + (target.p - target.s) * (1 - Math.exp(-3.2 * dt));
      const d = target.s * total;
      const here = at(d);
      const ahead = at(d + 26);
      const behind = at(d - 26);

      // heading follows the route a little ahead; banking leans into turns
      const want = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
      let diff = want - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle += diff * (1 - Math.exp(-10 * dt));
      bank += (clamp(diff * 3, -0.6, 0.6) - bank) * (1 - Math.exp(-6 * dt));

      // wind on the plane: a spring back to its line
      push.vx += (-push.x * 40 - push.vx * 6) * dt;
      push.vy += (-push.y * 40 - push.vy * 6) * dt;
      push.x += push.vx * dt;
      push.y += push.vy * dt;

      const x = here.x + push.x;
      const y = here.y + push.y;
      const h = here.h;
      const under = h < 0;
      const size = 1.05 + 0.45 * clamp(h, -0.5, 1);
      const deg = (angle * 180) / Math.PI;
      pl.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg) scale(${size}, ${size * (1 - Math.abs(bank) * 0.45)})`;
      pl.style.zIndex = under ? "0" : "4";
      // only while it's actually flying; before and after, the tour plane has the controls
      const flying = target.s > 0.003 && target.s < 0.997 ? "1" : "0";
      // tell the tour plane where this plane is, so they hand over without a jump
      el.dataset.flying = flying;
      el.dataset.px = x.toFixed(1);
      el.dataset.py = y.toFixed(1);
      pl.style.opacity = flying;
      sh.style.visibility = flying === "1" ? "visible" : "hidden";
      // the shadow falls further from a higher plane, and softens
      const lift = clamp(h, 0, 1);
      sh.style.transform = `translate(${x + 8 + lift * 30}px, ${y + 12 + lift * 46}px) rotate(${deg}deg) scale(${size})`;
      sh.style.opacity = under ? "0" : String(0.42 - lift * 0.22);
      sh.style.filter = `blur(${2 + lift * 5}px)`;

      // the dotted trail on the mat: only where the plane has already flown
      const idx = here.i;
      if (idx !== trailFor) {
        trailFor = idx;
        let path = "";
        for (let k = 0; k <= idx; k += 2) path += `${k ? "L" : "M"}${route[k].x.toFixed(1)} ${route[k].y.toFixed(1)}`;
        tr.setAttribute("d", path + ` L${here.x.toFixed(1)} ${here.y.toFixed(1)}`);
      }

      // cards: springs (for the wind) plus a reaction to the passing plane
      cards.forEach((c, i) => {
        const b = bodies[i];
        b.vx += (-b.x * 50 - b.vx * 7) * dt;
        b.vy += (-b.y * 50 - b.vy * 7) * dt;
        b.vr += (-b.r * 60 - b.vr * 6) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.r += b.vr * dt;
        const cx = c.offsetLeft + c.offsetWidth / 2;
        const cy = c.offsetTop + c.offsetHeight / 2;
        const near = clamp(1 - Math.hypot(x - cx, (y - cy) * 0.8) / 190, 0, 1);
        // under: the paper's edge lifts as air pushes up beneath it
        const raise = under ? smooth(near) : 0;
        // over: the paper stirs in the plane's wash
        const stir = !under && h < 0.9 && !still ? Math.sin(now / 70 + i) * 1.4 * smooth(near) : 0;
        c.style.setProperty("--wx", `${b.x.toFixed(2)}px`);
        c.style.setProperty("--wy", `${(b.y - raise * 10).toFixed(2)}px`);
        c.style.setProperty("--wr", `${(b.r + stir).toFixed(2)}deg`);
        c.style.setProperty("--lift", raise.toFixed(3));
        if (d >= passAt[i]) c.dataset.passed = "";
        else delete c.dataset.passed;
      });

      if (running) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !wide()) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: "200px" });
    io.observe(el);

    // ----- wind: click (or tap) on the mat -----
    const gust = (e: PointerEvent) => {
      if (still || !wide()) return;
      if ((e.target as HTMLElement).closest("a, button")) return;
      const b = el.getBoundingClientRect();
      const gx = e.clientX - b.left;
      const gy = e.clientY - b.top;
      cards.forEach((c, i) => {
        const dx = c.offsetLeft + c.offsetWidth / 2 - gx;
        const dy = c.offsetTop + c.offsetHeight / 2 - gy;
        const dist = Math.hypot(dx, dy) || 1;
        const f = 1 / (1 + dist / 220);
        bodies[i].vx += (dx / dist) * 520 * f;
        bodies[i].vy += (dy / dist) * 360 * f;
        bodies[i].vr += (dx >= 0 ? 1 : -1) * 70 * f;
      });
      const here = at(target.s * total);
      const pdx = here.x - gx;
      const pdy = here.y - gy;
      const pd = Math.hypot(pdx, pdy) || 1;
      const pf = 1 / (1 + pd / 260);
      push.vx += (pdx / pd) * 700 * pf;
      push.vy += (pdy / pd) * 700 * pf;
      // draw the gust: a ring and a few curling wind lines blowing outwards
      const svg = gusts.current;
      if (!svg) return;
      const ns = "http://www.w3.org/2000/svg";
      const g = document.createElementNS(ns, "g");
      g.setAttribute("transform", `translate(${gx} ${gy})`);
      g.setAttribute("class", a.gust);
      const ring = document.createElementNS(ns, "circle");
      ring.setAttribute("r", "26");
      ring.setAttribute("class", a.gustRing);
      g.appendChild(ring);
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2 + Math.random() * 0.5;
        const r0 = 22;
        const r1 = 90 + Math.random() * 60;
        const curl = (Math.random() - 0.5) * 60;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const p = document.createElementNS(ns, "path");
        const mx = ((r0 + r1) / 2) * ca - curl * sa;
        const my = ((r0 + r1) / 2) * sa + curl * ca;
        p.setAttribute("d", `M${r0 * ca} ${r0 * sa} Q${mx} ${my} ${r1 * ca} ${r1 * sa}`);
        p.setAttribute("pathLength", "1");
        p.setAttribute("class", a.gustLine);
        p.style.animationDelay = `${k * 18}ms`;
        g.appendChild(p);
      }
      svg.appendChild(g);
      setTimeout(() => g.remove(), 1100);
    };
    el.addEventListener("pointerdown", gust);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerdown", gust);
    };
  }, []);

  return (
    <div className={a.flight}>
      <div className={a.flightHead}>
        <h3 className={a.flightTitle}>The flight so far</h3>
        <p className={`pen ${a.flightHint}`} aria-hidden="true">
          click the mat to make some wind
        </p>
      </div>
      <div ref={area} className={a.scatter} data-no-crease data-tour-flight>
        <svg className={a.trailLayer} aria-hidden="true">
          <path ref={trail} className={a.trail} />
        </svg>
        <div ref={shadow} className={a.planeShadow} aria-hidden="true">
          <svg viewBox="-20 -14 40 28" width="56" height="40">
            <path d="M18 0 L-14 -12 L-6 0 L-14 12 Z" fill="#000" />
          </svg>
        </div>
        <ol className={a.cardList}>
          {site.milestones.map((m, i) => {
            const at = LAYOUT[i % LAYOUT.length];
            return (
              <li
                key={m.title}
                className={a.card}
                data-card
                style={{ "--c": COLORS[i % COLORS.length], "--r": `${at.r}deg`, "--x": `${at.x}%`, "--y": `${at.y}px` } as React.CSSProperties}
              >
                <p className={`pen ${a.cardWhen}`}>{m.when}</p>
                <h4 className={a.cardTitle}>{m.title}</h4>
                <p className={a.cardText}>{m.text}</p>
                <span className={a.stamp} aria-hidden="true">
                  {i === site.milestones.length - 1 ? "next" : "done"}
                </span>
              </li>
            );
          })}
        </ol>
        <div ref={plane} className={a.plane} aria-hidden="true">
          {/* a paper plane from above: two wings and the centre fold */}
          <svg viewBox="-20 -14 40 28" width="56" height="40">
            <path d="M18 0 L-14 -12 L-6 0 Z" fill="#ffffff" />
            <path d="M18 0 L-14 12 L-6 0 Z" fill="#dcd8cc" />
            <path d="M18 0 L-14 -12 L-6 0 L-14 12 Z M18 0 L-6 0" fill="none" stroke="#2b2c30" strokeWidth="1" strokeLinejoin="round" />
          </svg>
        </div>
        <svg ref={gusts} className={a.gustLayer} aria-hidden="true" />
      </div>
    </div>
  );
}
