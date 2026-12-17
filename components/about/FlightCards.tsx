"use client";

// The milestones as index cards under a wavy, dotted flight path.
// As you scroll, the paper plane flies along the wave; the dots behind it are
// inked in yellow, and every card it passes gets stamped.

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import a from "./About.module.css";

gsap.registerPlugin(ScrollTrigger);

const COLORS = ["var(--sticky)", "var(--sky)", "var(--tangerine)", "var(--sticky-mint)", "var(--sticky-pink)"];
const H = 64; // height of the strip the wave lives in
const WAVES = 2.5; // how many ups and downs across the row

function wave(w: number) {
  const pts: string[] = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    const y = H / 2 - Math.sin((i / steps) * Math.PI * 2 * WAVES) * (H / 2 - 8);
    pts.push(`${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export default function FlightCards() {
  const row = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const plane = useRef<SVGGElement>(null);
  const reveal = useRef<SVGRectElement>(null);
  const [w, setW] = useState(0);

  // keep the wave as wide as the row
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = row.current;
    const line = path.current;
    if (!el || !line || !plane.current || !reveal.current || !w) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const total = line.getTotalLength();

    const place = (p: number) => {
      const at = Math.max(0.5, p * total);
      const pt = line.getPointAtLength(at);
      const ahead = line.getPointAtLength(Math.min(total, at + 2));
      const behind = line.getPointAtLength(Math.max(0, at - 2));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      plane.current!.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${angle})`);
      reveal.current!.setAttribute("width", String(pt.x));
      for (const c of cards) {
        if (c.offsetLeft + c.offsetWidth * 0.45 <= pt.x) c.dataset.passed = "";
        else delete c.dataset.passed;
      }
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(1);
      return;
    }
    place(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 78%",
      end: "bottom 40%",
      scrub: 0.6,
      onUpdate: (self) => place(self.progress),
    });
    return () => st.kill();
  }, [w]);

  return (
    <div className={a.flight}>
      <h3 className={a.flightTitle}>The flight so far</h3>
      <div ref={row} className={a.cards}>
        {w > 0 && (
          <svg className={a.wave} width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true">
            <defs>
              <clipPath id="flown">
                <rect ref={reveal} x="0" y="0" width="0" height={H} />
              </clipPath>
            </defs>
            {/* the route still to fly: white dots */}
            <path ref={path} d={wave(w)} className={a.waveDots} />
            {/* the route already flown: yellow dashes, revealed behind the plane */}
            <path d={wave(w)} className={a.waveInk} clipPath="url(#flown)" />
            <g ref={plane}>
              <path d="M16 0 L-14 -11 L-7 0 L-14 11 Z M16 0 L-7 0" fill="#fff" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
          </svg>
        )}
        <ol className={a.cardList}>
          {site.milestones.map((m, i) => (
            <li
              key={m.title}
              className={a.card}
              data-card
              style={{ "--c": COLORS[i % COLORS.length], "--r": `${[-2, 1.5, -1, 2, -1.5][i % 5]}deg` } as React.CSSProperties}
            >
              <p className={`pen ${a.cardWhen}`}>{m.when}</p>
              <h4 className={a.cardTitle}>{m.title}</h4>
              <p className={a.cardText}>{m.text}</p>
              <span className={a.stamp} aria-hidden="true">
                {i === site.milestones.length - 1 ? "next" : "done"}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
