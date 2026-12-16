"use client";

// The About milestones sit on a dotted pen line. As you scroll, a small paper
// plane flies down the line and inks it in behind itself; each stop it passes
// gets a blue dot.

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s from "./Sections.module.css";

gsap.registerPlugin(ScrollTrigger);

export default function AboutFlight({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !ink.current || !plane.current) return;
    const stops = Array.from(el.querySelectorAll<HTMLElement>("[data-stop]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stops.forEach((st) => (st.dataset.passed = ""));
      gsap.set(ink.current, { scaleY: 1 });
      gsap.set(plane.current, { autoAlpha: 0 });
      return;
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 60%",
      end: "bottom 60%",
      scrub: 0.6,
      onUpdate: (self) => {
        const h = el.offsetHeight;
        const y = self.progress * h;
        gsap.set(ink.current, { scaleY: self.progress });
        gsap.set(plane.current, { y });
        for (const stop of stops) {
          if (stop.offsetTop + 8 <= y) stop.dataset.passed = "";
          else delete stop.dataset.passed;
        }
      },
    });
    return () => st.kill();
  }, []);

  return (
    <div ref={box} className={s.flightBox}>
      <div className={s.track} aria-hidden="true" />
      <div ref={ink} className={s.ink} aria-hidden="true" />
      <div ref={plane} className={s.plane} aria-hidden="true">
        <svg viewBox="-20 -34 40 56" width="26" height="36">
          <path d="M0 22 L-16 -26 L0 -14 L16 -26 Z M0 22 L0 -14" fill="var(--paper-hi)" stroke="var(--pen)" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      </div>
      {children}
    </div>
  );
}
