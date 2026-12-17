"use client";

// The milestones as index cards scattered on the mat, with the paper plane's
// route weaving through them: over some cards and under others, like a thread.
// The route is drawn in two layers (one under the cards, one over them). As you
// scroll, the plane flies it, the dots behind it turn yellow, and each card is
// stamped once the plane has crossed it.

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import a from "./About.module.css";

gsap.registerPlugin(ScrollTrigger);

const COLORS = ["var(--sticky)", "var(--sky)", "var(--tangerine)", "var(--sticky-mint)", "var(--sticky-pink)"];
// where each card lies on the mat (left %, top px, tilt) and whether the route
// passes over it ("over") or slips under it ("under")
// The cards lie in a loose row, a little up and down; the route is woven
// through them like a ribbon: over one, under the next.
const LAYOUT = [
  { x: 0, y: 70, r: -3, layer: "over" },
  { x: 20, y: 120, r: 2.5, layer: "under" },
  { x: 40.5, y: 56, r: -1.5, layer: "over" },
  { x: 61, y: 126, r: 3, layer: "under" },
  { x: 81.5, y: 80, r: -2.5, layer: "over" },
] as const;

type Pt = { x: number; y: number };
type Zone = { d: string; len: number; start: number; layer: "over" | "under" };

// a smooth curve through the points (Catmull-Rom), sampled into short steps
function sample(points: Pt[], perSeg = 26) {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a0: number, a1: number, a2: number, a3: number) =>
        0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export default function FlightCards() {
  const area = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState<{ w: number; h: number; zones: Zone[]; crossings: number[] }>({
    w: 0,
    h: 0,
    zones: [],
    crossings: [],
  });
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const inks = useRef<(SVGPathElement | null)[]>([]);
  const planes = useRef<(SVGGElement | null)[]>([]);

  // work out the route from where the cards really are
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const measure = () => {
      if (!window.matchMedia("(min-width: 861px)").matches) return setRoute({ w: 0, h: 0, zones: [], crossings: [] });
      const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      // The route runs along each card at the height of its coloured tape strip,
      // following the card's tilt: on "over" cards it lies on the tape (never on
      // the words); on "under" cards the same line is hidden beneath the card
      // and comes out of the far edge, like a thread woven through paper.
      const boxes = cards.map((c) => ({ l: c.offsetLeft, t: c.offsetTop, r: c.offsetLeft + c.offsetWidth, b: c.offsetTop + c.offsetHeight }));
      const tilt = (bx: (typeof boxes)[number], i: number, x: number, y: number): Pt => {
        const cx = (bx.l + bx.r) / 2;
        const cy = (bx.t + bx.b) / 2;
        const a = ((LAYOUT[i]?.r ?? 0) * Math.PI) / 180;
        return { x: cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), y: cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a) };
      };
      const pts: Pt[] = [{ x: -60, y: boxes[0].t - 60 }];
      const exits: number[] = [];
      boxes.forEach((bx, i) => {
        const y = bx.t + 7;
        pts.push(tilt(bx, i, bx.l + bx.r * 0 + (bx.r - bx.l) * 0.18, y), tilt(bx, i, bx.l + (bx.r - bx.l) * 0.82, y));
        exits.push(pts.length - 1);
      });
      // after the last card it climbs away, up and out to the right
      pts.push({ x: w + 60, y: boxes[boxes.length - 1].t - 90 });
      const per = 30;
      const line = sample(pts, per);
      // which layer each step of the route is in: hidden under an "under" card, otherwise on top
      const under = (p: Pt) =>
        boxes.some((bx, i) => {
          if (LAYOUT[i]?.layer !== "under") return false;
          // undo the card's tilt, then test against its box
          const cx = (bx.l + bx.r) / 2;
          const cy = (bx.t + bx.b) / 2;
          const a = (-(LAYOUT[i]?.r ?? 0) * Math.PI) / 180;
          const x = cx + (p.x - cx) * Math.cos(a) - (p.y - cy) * Math.sin(a);
          const y = cy + (p.x - cx) * Math.sin(a) + (p.y - cy) * Math.cos(a);
          return x > bx.l + 1 && x < bx.r - 1 && y > bx.t - 1 && y < bx.b - 1;
        });
      const zones: Zone[] = [];
      let cur: Pt[] = [line[0]];
      let curLayer: "over" | "under" = under(line[0]) ? "under" : "over";
      let run = 0;
      let start = 0;
      const lengthAt: number[] = [0];
      for (let i = 1; i < line.length; i++) {
        run += Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
        lengthAt.push(run);
      }
      const flush = (endIdx: number) => {
        if (cur.length < 2) return;
        const len = lengthAt[endIdx] - start;
        const d = cur.map((p, k) => `${k ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
        zones.push({ d, len, start, layer: curLayer });
        start = lengthAt[endIdx];
      };
      for (let i = 1; i < line.length; i++) {
        const layerHere = under(line[i]) ? "under" : "over";
        cur.push(line[i]);
        if (layerHere !== curLayer) {
          flush(i);
          cur = [line[i]];
          curLayer = layerHere;
        }
      }
      flush(line.length - 1);
      // a card is stamped once the plane has flown out of its far side
      const crossings = exits.map((e) => lengthAt[Math.min(e * per, lengthAt.length - 1)]);
      setRoute({ w, h, zones, crossings });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // fly the route with the scroll
  useEffect(() => {
    const el = area.current;
    const { zones } = route;
    if (!el || zones.length === 0) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const total = zones.reduce((s, z) => s + z.len, 0);

    const place = (p: number) => {
      const at = Math.max(0.5, p * total);
      zones.forEach((z, i) => {
        const ink = inks.current[i];
        if (ink) ink.style.strokeDasharray = `${Math.min(Math.max(at - z.start, 0), z.len)} 100000`;
        const plane = planes.current[i];
        const path = paths.current[i];
        const here = at >= z.start && (at < z.start + z.len || i === zones.length - 1);
        if (!plane || !path) return;
        plane.style.visibility = here ? "visible" : "hidden";
        if (!here) return;
        const local = Math.min(at - z.start, z.len);
        const pt = path.getPointAtLength(local);
        // look a little ahead along the route so turns are smooth, not twitchy
        const ahead = path.getPointAtLength(Math.min(z.len, local + 10));
        const behind = path.getPointAtLength(Math.max(0, local - 10));
        const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
        plane.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${angle}) scale(1.3)`);
      });
      cards.forEach((c, i) => {
        if (at >= (route.crossings[i] ?? Infinity)) c.dataset.passed = "";
        else delete c.dataset.passed;
      });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(1);
      return;
    }
    place(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 72%",
      end: "bottom 50%",
      scrub: 1.2,
      onUpdate: (self) => place(self.progress),
    });
    return () => st.kill();
  }, [route]);

  const layer = (which: "over" | "under") =>
    route.w > 0 && (
      <svg
        className={`${a.route} ${which === "over" ? a.routeOver : a.routeUnder}`}
        width={route.w}
        height={route.h}
        viewBox={`0 0 ${route.w} ${route.h}`}
        aria-hidden="true"
      >
        {route.zones.map((z, i) =>
          z.layer === which ? (
            <g key={i}>
              <path ref={(n) => void (paths.current[i] = n)} d={z.d} className={a.waveDots} />
              <path ref={(n) => void (inks.current[i] = n)} d={z.d} className={a.waveInk} />
              <g ref={(n) => void (planes.current[i] = n)} style={{ visibility: "hidden" }} className={a.routePlane}>
                {/* a paper plane seen from above: two wings and the centre fold */}
                <path d="M18 0 L-14 -12 L-6 0 Z" fill="#ffffff" />
                <path d="M18 0 L-14 12 L-6 0 Z" fill="#e9e6dc" />
                <path d="M18 0 L-14 -12 L-6 0 L-14 12 Z M18 0 L-6 0" fill="none" stroke="#2b2c30" strokeWidth="1.3" strokeLinejoin="round" />
              </g>
            </g>
          ) : null,
        )}
      </svg>
    );

  return (
    <div className={a.flight}>
      <h3 className={a.flightTitle}>The flight so far</h3>
      <div ref={area} className={a.scatter}>
        {layer("under")}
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
        {layer("over")}
      </div>
    </div>
  );
}
