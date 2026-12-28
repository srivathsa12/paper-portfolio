"use client";

// "The flight so far": milestone cards lie scattered on the mat, and a paper
// plane flies through them as you scroll. Storyboard:
//   0%   it glides in from the top left, high: bigger, shadow far below it
//        then a long, even wave: it skims OVER one card and slips UNDER the next
//   50%  over the middle card it does one slow barrel roll
//   100% it banks away down to the right, on towards the letter, leaving a faint
//        dotted trail on the mat
// Over or under is fixed per card (the cards sit in two layers, the plane between
// them), so the plane never pops from one layer to the other mid-card.
// It rolls into its turns for real (a 3D roll about its own long axis), and each
// card flutters once in the plane's wash as it goes by.
// Click anywhere on the mat and a gust of wind blows out from that point: the
// cards sway on springs and the plane is knocked off its line for a moment.
//
// One loop (requestAnimationFrame, only while the section is on screen) moves
// everything from a single smoothed scroll value, so nothing drifts out of step.

import { useEffect, useRef } from "react";
import type { FlightReport } from "@/components/tour/TourPlane";
import { site } from "@/content/site";
import SnowCap from "@/components/snow/SnowCap";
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

// a smooth curve through the waypoints: centripetal Catmull-Rom, which never
// overshoots into hooks or loops however unevenly the points are spaced.
// Height h eases between them.
function sampleRoute(pts: Pt[], per = 48) {
  const out: Pt[] = [];
  const knot = (p: Pt, q: Pt) => Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y)) || 1e-4;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p0 = pts[i - 1] ?? { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y, h: p1.h };
    const p3 = pts[i + 2] ?? { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y, h: p2.h };
    const t0 = 0;
    const t1 = t0 + knot(p0, p1);
    const t2 = t1 + knot(p1, p2);
    const t3 = t2 + knot(p2, p3);
    const lerp = (A: Pt, B: Pt, ta: number, tb: number, t: number) => {
      const u = (t - ta) / (tb - ta);
      return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, h: 0 };
    };
    for (let k = 0; k < per; k++) {
      const t = t1 + ((t2 - t1) * k) / per;
      const A1 = lerp(p0, p1, t0, t1, t);
      const A2 = lerp(p1, p2, t1, t2, t);
      const A3 = lerp(p2, p3, t2, t3, t);
      const B1 = lerp(A1, A2, t0, t2, t);
      const B2 = lerp(A2, A3, t1, t3, t);
      const C = lerp(B1, B2, t1, t2, t);
      out.push({ x: C.x, y: C.y, h: p1.h + (p2.h - p1.h) * smooth(k / per) });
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
    const passed = cards.map(() => false); // so each card flutters once as the plane goes by

    // ----- the route, rebuilt whenever the size changes -----
    let route: Pt[] = [];
    let lengths: number[] = [];
    let total = 1;
    let passAt: number[] = [];
    let centres: { x: number; y: number }[] = [];
    const build = () => {
      const w = el.offsetWidth;
      const box = cards.map((c) => ({ cx: c.offsetLeft + c.offsetWidth / 2, cy: c.offsetTop + c.offsetHeight / 2, t: c.offsetTop, r: c.offsetLeft + c.offsetWidth }));
      // measured once here, never inside the animation loop (reading layout there,
      // right after writing styles, forces the browser to lay the page out again)
      centres = box.map((b) => ({ x: b.cx, y: b.cy }));
      // one even wave: high over the "over" cards, low under the "under" ones
      const pts: Pt[] = [{ x: -90, y: -70, h: 1 }];
      box.forEach((b, i) => {
        const over = LAYOUT[i].pass === "over";
        pts.push({ x: b.cx, y: over ? b.cy - 14 : b.cy + 18, h: over ? 0.6 : -0.7 });
      });
      // out past the last card, down to the right: on towards the letter below
      pts.push({ x: w + 60, y: el.offsetHeight + 60, h: 1 });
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
      // from the cards' top entering the screen to their bottom near the top of it:
      // a long stretch of scroll, so the plane takes its time
      target.p = clamp((vh * 0.95 - b.top) / (b.height + vh * 0.8), 0, 1);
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
    let wasFlying: boolean | null = null;
    const report: FlightReport = { flying: false, x: 0, y: 0 };
    window.__flight = report;
    const written = cards.map(() => "");

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      readScroll();
      // locked to the scroll (Lenis already smooths it): no extra lag behind the page
      target.s = target.p;
      const d = target.s * total;
      const here = at(d);
      const ahead = at(d + 26);
      const behind = at(d - 26);

      // heading follows the route a little ahead
      const want = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
      let diff = want - angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      angle += diff * (1 - Math.exp(-10 * dt));
      // it rolls into a turn: how sharply the route bends just ahead of it
      const far = at(d + 90);
      const turn = Math.atan2(far.y - ahead.y, far.x - ahead.x) - want;
      const bend = Math.atan2(Math.sin(turn), Math.cos(turn));
      bank += (clamp(bend * 1.3, -0.95, 0.95) - bank) * (1 - Math.exp(-5 * dt));
      // one slow barrel roll over the middle card, lifting a little as it goes round
      const mid = passAt[Math.floor(passAt.length / 2)] ?? total / 2;
      const rollT = still ? 0 : clamp((d - mid + 150) / 300, 0, 1);
      const roll = Math.PI * 2 * smooth(smooth(rollT));
      const rollLift = Math.sin(rollT * Math.PI) * 0.35;

      // wind on the plane: a spring back to its line
      push.vx += (-push.x * 40 - push.vx * 6) * dt;
      push.vy += (-push.y * 40 - push.vy * 6) * dt;
      push.x += push.vx * dt;
      push.y += push.vy * dt;

      const x = here.x + push.x;
      const y = here.y + push.y;
      const h = here.h + rollLift;
      const under = h < 0;
      const size = 1.05 + 0.45 * clamp(h, -0.6, 1.3);
      const deg = (angle * 180) / Math.PI;
      const rollDeg = ((bank + roll) * 180) / Math.PI;
      // a real roll about its own long axis (the nose points along x)
      pl.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg) perspective(400px) rotateX(${rollDeg}deg) scale(${size})`;
      // only while it's actually flying; before and after, the tour plane has the controls
      const flying = target.s > 0.003 && target.s < 0.997;
      // tell the tour plane where this plane is, so they hand over without a jump
      report.flying = flying;
      report.x = x;
      report.y = y;
      if (flying !== wasFlying) {
        wasFlying = flying;
        pl.style.opacity = flying ? "1" : "0";
        sh.style.visibility = flying ? "visible" : "hidden";
      }
      // the shadow falls further from a higher plane, and softens
      const lift = clamp(h, 0, 1);
      // the shadow is the plane squashed flat on the paper, so it thins as the plane rolls
      const thin = Math.abs(Math.cos(bank + roll));
      sh.style.transform = `translate(${x + 8 + lift * 30}px, ${y + 12 + lift * 46}px) rotate(${deg}deg) scale(${size}, ${size * Math.max(thin, 0.08)})`;
      sh.style.opacity = String((under ? 0.5 : 0.42 - lift * 0.22).toFixed(3));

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
        const cx = centres[i]?.x ?? 0;
        const cy = centres[i]?.y ?? 0;
        const near = clamp(1 - Math.hypot(x - cx, (y - cy) * 0.8) / 190, 0, 1);
        // under: the paper's edge lifts as air pushes up beneath it
        const isUnder = LAYOUT[i].pass === "under";
        const raise = isUnder ? smooth(near) : 0;
        // over: the paper stirs in the plane's wash
        const stir = !isUnder && !still ? Math.sin(now / 70 + i) * 1.4 * smooth(near) : 0;
        // only touch the card's style when something visibly changed
        const wx = b.x.toFixed(1);
        const wy = (b.y - raise * 10).toFixed(1);
        const wr = (b.r + stir).toFixed(2);
        const lf = raise.toFixed(2);
        const key = `${wx}|${wy}|${wr}|${lf}`;
        if (key !== written[i]) {
          written[i] = key;
          c.style.setProperty("--wx", `${wx}px`);
          c.style.setProperty("--wy", `${wy}px`);
          c.style.setProperty("--wr", `${wr}deg`);
          c.style.setProperty("--lift", lf);
        }
        if (d >= passAt[i]) {
          if (!passed[i]) c.dataset.passed = "";
          // the first time it goes by, the card flutters in its wash
          if (!passed[i] && !still) {
            b.vr += (LAYOUT[i].pass === "over" ? 1 : -1) * 26;
            b.vy += LAYOUT[i].pass === "over" ? 60 : -60;
          }
          passed[i] = true;
        } else if (passed[i]) {
          delete c.dataset.passed;
          passed[i] = false;
        }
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
      report.flying = false;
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
                data-pass={at.pass}
                style={{ "--c": COLORS[i % COLORS.length], "--r": `${at.r}deg`, "--x": `${at.x}%`, "--y": `${at.y}px` } as React.CSSProperties}
              >
                <SnowCap depth={13} />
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
        <div ref={plane} className={a.plane} aria-hidden="true" data-flight-plane>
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
