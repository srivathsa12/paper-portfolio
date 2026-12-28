"use client";

// Winter: it snows over the whole site. See sky.ts.

import { useEffect, useRef } from "react";
import { Sky } from "./sky";
import { useWinter } from "./SnowCap";
import s from "./Snow.module.css";

export default function Weather() {
  const winter = useWinter();
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const sky = new Sky(el.current, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => sky.dispose();
  }, [winter]);
  if (!winter) return null;
  return <canvas ref={el} className={s.sky} aria-hidden="true" />;
}
