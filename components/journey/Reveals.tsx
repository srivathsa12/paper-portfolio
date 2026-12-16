"use client";

// Scroll animations for the rest of the home page:
//   [data-sheet]   project sheets drop onto the desk one by one
//   [data-reveal]  headings and paragraphs rise in
//   [data-letter]  the contact letter unfolds from its middle third
// Everything is already visible without JavaScript; these only add motion.

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function Reveals() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // 1. Sheets drop in, each with its own little spin
      ScrollTrigger.batch("[data-sheet]", {
        start: "top 88%",
        once: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { autoAlpha: 0, y: -90, rotation: () => gsap.utils.random(-9, 9) },
            { autoAlpha: 1, y: 0, rotation: 0, duration: 0.9, ease: "power3.out", stagger: 0.09 },
          ),
      });
      gsap.set("[data-sheet]", { autoAlpha: 0 });

      // 2. Text rises in
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 28,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      // 3. The letter unfolds: middle third first, then the top and bottom thirds
      const letter = document.querySelector("[data-letter]");
      if (letter) {
        gsap.fromTo(
          letter,
          { clipPath: "inset(33.3% 0% 33.3% 0%)", rotationX: 18, y: 60, transformPerspective: 1200 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            rotationX: 0,
            y: 0,
            ease: "none",
            scrollTrigger: { trigger: letter, start: "top 95%", end: "top 35%", scrub: 0.6 },
          },
        );
      }
    });

    return () => ctx.revert();
  }, []);

  return null;
}
