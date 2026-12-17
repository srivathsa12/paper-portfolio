"use client";

// Lets you pick up anything marked [data-drag] on the About desk and move it.
// The thing you're holding lifts (bigger shadow, slight scale) and comes to the
// top of the pile. Mouse and pen only, and only on wide screens; on phones the
// items simply sit in a tidy column. The words stay readable either way.

import { useEffect, useRef, type ReactNode } from "react";

export default function DeskBoard({ className, children }: { className?: string; children: ReactNode }) {
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = board.current;
    if (!el) return;
    let top = 10;
    let held: { item: HTMLElement; startX: number; startY: number; dx: number; dy: number; id: number } | null = null;

    const wide = () => window.matchMedia("(min-width: 861px)").matches;

    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0 || !wide()) return;
      const item = (e.target as HTMLElement).closest<HTMLElement>("[data-drag]");
      if (!item || !el.contains(item)) return;
      if ((e.target as HTMLElement).closest("a, button")) return;
      e.preventDefault();
      const dx = Number(item.dataset.dx ?? 0);
      const dy = Number(item.dataset.dy ?? 0);
      held = { item, startX: e.clientX - dx, startY: e.clientY - dy, dx, dy, id: e.pointerId };
      item.setPointerCapture(e.pointerId);
      item.style.zIndex = String(++top);
      item.dataset.lifted = "";
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      // keep it on the desk
      const b = el.getBoundingClientRect();
      const r = held.item.getBoundingClientRect();
      let dx = e.clientX - held.startX;
      let dy = e.clientY - held.startY;
      const baseLeft = r.left - held.dx;
      const baseTop = r.top - held.dy;
      dx = Math.min(Math.max(dx, b.left - baseLeft - r.width * 0.3), b.right - baseLeft - r.width * 0.7);
      dy = Math.min(Math.max(dy, b.top - baseTop - r.height * 0.3), b.bottom - baseTop - r.height * 0.7);
      held.dx = dx;
      held.dy = dy;
      held.item.style.setProperty("--dx", `${dx}px`);
      held.item.style.setProperty("--dy", `${dy}px`);
    };
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      held.item.dataset.dx = String(held.dx);
      held.item.dataset.dy = String(held.dy);
      delete held.item.dataset.lifted;
      held = null;
    };
    // Highlighter strokes swipe across the note, and the ticks on the pad are
    // drawn, one after another, the first time the desk comes into view.
    const marks = Array.from(el.querySelectorAll<HTMLElement>("[data-swipe], [data-tick]"));
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        marks.forEach((m, i) => setTimeout(() => m.setAttribute("data-on", ""), 300 + i * 260));
        seen.disconnect();
      },
      { threshold: 0.25 },
    );
    seen.observe(el);

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      seen.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={board} className={className} data-no-crease data-tour-desk>
      {children}
    </div>
  );
}
