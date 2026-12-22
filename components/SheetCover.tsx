"use client";

// The page change from a project sheet to its page.
// Click a sheet: a blank sheet of the same paper grows from it until it covers
// the screen, the new page loads underneath, then the cover lifts away.

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import s from "./SheetCover.module.css";

let cover: HTMLDivElement | null = null;
let busy = false;

/** Grow a sheet from `from` to the full screen, then call `go` (usually router.push). */
export function openSheet(from: HTMLElement, go: () => void) {
  if (!cover || busy || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
  busy = true;
  const b = from.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  gsap.set(cover, {
    display: "block",
    x: b.left,
    y: b.top,
    width: b.width,
    height: b.height,
    rotation: 0,
    autoAlpha: 1,
  });
  gsap.to(cover, {
    x: 0,
    y: 0,
    width: w,
    height: h,
    duration: 0.7,
    ease: "expo.inOut",
    onComplete: go,
  });
}

export default function SheetCover() {
  const el = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const firstPath = useRef(path);

  useEffect(() => {
    cover = el.current;
    return () => {
      cover = null;
    };
  }, []);

  // The new page is in: lift the cover off, up and away like a turned page.
  useEffect(() => {
    if (path === firstPath.current && !busy) return;
    firstPath.current = path;
    if (!el.current || !busy) return;
    window.scrollTo(0, 0);
    gsap.to(el.current, {
      y: -window.innerHeight * 1.05,
      rotation: -3,
      duration: 0.8,
      delay: 0.08,
      ease: "power3.inOut",
      onComplete: () => {
        gsap.set(el.current, { display: "none" });
        busy = false;
      },
    });
  }, [path]);

  return <div ref={el} className={`graph ${s.cover}`} aria-hidden="true" />;
}
