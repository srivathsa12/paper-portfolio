"use client";

// Snow lying along the top of whatever this is put inside (which needs
// position: relative or absolute). Only there in winter. See cap.ts.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isWinter } from "@/lib/season";
import { Cap } from "./cap";
import { caps } from "./store";
import s from "./Snow.module.css";

const never = () => () => {};
// the server doesn't know the date you'll read this on, so it says no
export const useWinter = () => useSyncExternalStore(never, isWinter, () => false);

export default function SnowCap({ depth = 20, floor = false }: { depth?: number; floor?: boolean }) {
  const winter = useWinter();
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const cap = new Cap(el.current, depth, floor);
    cap.draw();
    const size = new ResizeObserver(() => {
      cap.fit();
      if (cap.dirty) cap.draw();
    });
    const eye = new IntersectionObserver(([e]) => {
      cap.seen = e.isIntersecting;
      if (cap.seen) cap.turn();
    });
    size.observe(el.current);
    eye.observe(el.current);
    caps.add(cap);
    return () => {
      caps.delete(cap);
      size.disconnect();
      eye.disconnect();
    };
  }, [winter, depth, floor]);
  if (!winter) return null;
  return <canvas ref={el} className={floor ? `${s.cap} ${s.floor}` : s.cap} style={{ height: depth + 16 + (floor ? 0 : 10) }} aria-hidden="true" />;
}
