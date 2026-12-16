"use client";

// A pen drawing with the real screenshot hidden underneath.
// Point at it and the screenshot paints in from the cursor, like ink soaking
// through paper. Move away and it dries back to the drawing.
// On touch screens a tap toggles it.

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import DrawnArt from "./DrawnArt";
import { shotOf } from "@/content/projects";
import s from "./ScreenReveal.module.css";

export default function ScreenReveal({
  slug,
  title,
  className,
  priority,
}: {
  slug: string;
  title: string;
  className?: string;
  priority?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { r: 0 };
    const paint = () => el.style.setProperty("--r", `${state.r}%`);
    const to = (r: number) =>
      still
        ? ((state.r = r), paint())
        : gsap.to(state, { r, duration: r ? 0.9 : 0.6, ease: r ? "power3.out" : "power2.inOut", onUpdate: paint, overwrite: true });

    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      el.style.setProperty("--x", `${((e.clientX - b.left) / b.width) * 100}%`);
      el.style.setProperty("--y", `${((e.clientY - b.top) / b.height) * 100}%`);
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      move(e);
      to(150);
    };
    const leave = (e: PointerEvent) => e.pointerType === "mouse" && to(0);
    const tap = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      move(e);
      to(state.r > 50 ? 0 : 150);
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerup", tap);
    return () => {
      gsap.killTweensOf(state);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerup", tap);
    };
  }, []);

  return (
    <div ref={box} className={`${s.reveal} ${className ?? ""}`}>
      <DrawnArt slug={slug} className={s.drawing} />
      <div className={s.shot}>
        <Image src={shotOf(slug)} alt={`Screenshot of ${title}`} width={1440} height={900} sizes="(max-width: 860px) 90vw, 460px" priority={priority} />
      </div>
      <span className={`pen ${s.hint}`} aria-hidden="true">
        <span className={s.mouse}>point here to see it for real</span>
        <span className={s.touch}>tap to see it for real</span>
      </span>
    </div>
  );
}
