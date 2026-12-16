"use client";

// A project's pen drawing that draws itself the first time it comes into view.

import { useEffect, useRef } from "react";
import ProjectArt from "./ProjectArt";
import { drawIn } from "@/lib/drawIn";

export default function DrawnArt({ slug, className }: { slug: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const svg = el?.querySelector("svg");
    if (!el || !svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // hide it until it's on screen, then draw it in
    el.style.visibility = "hidden";
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          watch.disconnect();
          drawIn(svg, 0.1);
          el.style.visibility = "visible";
        }
      },
      { threshold: 0.35 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      el.style.visibility = "visible";
    };
  }, [slug]);

  return (
    <div ref={box} className={className}>
      <ProjectArt slug={slug} />
    </div>
  );
}
