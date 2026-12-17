"use client";

// Scroll animations for the rest of the home page:
//   [data-unfold]  each section opens along the crease above it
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
      // 1. Each section unfolds into place along the crease above it,
      //    like the next panel of a folded sheet opening towards you.
      gsap.utils.toArray<HTMLElement>("[data-unfold]").forEach((el) => {
        gsap.fromTo(
          el,
          { rotationX: 7, y: 50, transformPerspective: 1800, transformOrigin: "50% 0%" },
          {
            rotationX: 0,
            y: 0,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "top 45%", scrub: 0.5 },
          },
        );
      });

      // 2. The About statement inks in word by word as you read down.
      document.querySelectorAll<HTMLElement>("[data-ink]").forEach((el) => {
        if (!el.dataset.split) {
          el.dataset.split = "1";
          for (const node of Array.from(el.childNodes)) {
            if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
            const frag = document.createDocumentFragment();
            for (const part of node.textContent.split(/(\s+)/)) {
              if (!part) continue;
              if (/^\s+$/.test(part)) frag.append(part);
              else {
                const w = document.createElement("span");
                w.dataset.inkWord = "";
                w.textContent = part;
                frag.append(w);
              }
            }
            node.replaceWith(frag);
          }
        }
        gsap.to(el.querySelectorAll("[data-ink-word]"), {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 42%", scrub: 0.4 },
        });
      });

      // Ticks are drawn on the "learning now" list one after another.
      ScrollTrigger.batch("[data-tick]", {
        start: "top 85%",
        once: true,
        onEnter: (items) => items.forEach((li, i) => setTimeout(() => (li as HTMLElement).setAttribute("data-on", ""), i * 160)),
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
