"use client";

// The milestones as index cards pinned along a dashed flight path.
// Scroll past them and the paper plane flies along the line; each card it
// passes gets stamped.

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import a from "./About.module.css";

gsap.registerPlugin(ScrollTrigger);

const COLORS = ["var(--sticky)", "var(--sky)", "var(--tangerine)", "var(--sticky-mint)", "var(--sticky-pink)"];

export default function FlightCards() {
  const row = useRef<HTMLDivElement>(null);
  const plane = useRef<SVGSVGElement>(null);
  const ink = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = row.current;
    if (!el || !plane.current || !ink.current) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cards.forEach((c) => (c.dataset.passed = ""));
      gsap.set(ink.current, { scaleX: 1 });
      return;
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 75%",
      end: "bottom 45%",
      scrub: 0.6,
      onUpdate: (self) => {
        const w = el.offsetWidth;
        const p = self.progress;
        gsap.set(plane.current, { x: p * (w - 40), y: Math.sin(p * Math.PI * 3) * -14, rotation: Math.cos(p * Math.PI * 3) * -14 });
        gsap.set(ink.current, { scaleX: p });
        for (const c of cards) {
          if (c.offsetLeft + c.offsetWidth * 0.4 <= p * w) c.dataset.passed = "";
          else delete c.dataset.passed;
        }
      },
    });
    return () => st.kill();
  }, []);

  return (
    <div className={a.flight}>
      <h3 className={a.flightTitle}>The flight so far</h3>
      <div ref={row} className={a.cards}>
        <div className={a.path} aria-hidden="true" />
        <div ref={ink} className={a.pathInk} aria-hidden="true" />
        <svg ref={plane} className={a.flightPlane} viewBox="-20 -16 40 32" width="40" height="32" aria-hidden="true">
          <path d="M18 0 L-16 -13 L-8 0 L-16 13 Z M18 0 L-8 0" fill="#fff" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <ol className={a.cardList}>
          {site.milestones.map((m, i) => (
            <li key={m.title} className={a.card} data-card style={{ "--c": COLORS[i % COLORS.length], "--r": `${[-2, 1.5, -1, 2, -1.5][i % 5]}deg` } as React.CSSProperties}>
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
