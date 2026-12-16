"use client";

// Paper remembers being touched. Click on an empty part of the page and a
// soft fold line appears where you pressed, then slowly flattens out again.
// Mouse only, never on links, buttons, text or the 3D desk.

import { useEffect } from "react";

const SKIP = "a, button, input, textarea, select, label, canvas, img, svg, p, h1, h2, h3, h4, li, [data-no-crease]";

export default function Creases() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const t = e.target as Element | null;
      if (!t || t.closest(SKIP)) return;
      if (window.getSelection()?.toString()) return;
      const c = document.createElement("i");
      c.className = "crease";
      c.style.left = `${e.clientX}px`;
      c.style.top = `${e.clientY}px`;
      c.style.setProperty("--a", `${Math.round(Math.random() * 180)}deg`);
      document.body.appendChild(c);
      c.addEventListener("animationend", () => c.remove());
    };
    window.addEventListener("pointerdown", down);
    return () => window.removeEventListener("pointerdown", down);
  }, []);
  return null;
}
