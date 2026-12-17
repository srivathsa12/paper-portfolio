"use client";

// Scroll animations for the rest of the home page:
//   [data-layer]   each section is a sheet laid over the one before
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
      // 1. (Sections used to scale and tilt in as they slid over the one before.
      //    That repainted a whole page-sized section on every frame and made
      //    scrolling stutter. Now the overlap, rounded top edge and shadow alone
      //    make each section read as a sheet laid on top, at no cost.)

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
