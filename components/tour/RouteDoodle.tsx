"use client";

// Your turn: once the plane has landed on the stamp, you can draw a line
// anywhere on the contact page's paper and the plane takes off and flies it,
// then comes back to the stamp.
//
// The line is ink on the page: it is stored in page coordinates, so it scrolls
// with the paper. When you let go, the points are handed to the tour plane
// ("tour:doodle"); it says when it's done ("tour:doodle-done") and the ink fades
// away completely. Nothing is kept: the paper is clean for the next line.
// Desktop only (fine pointer): on a phone, dragging a finger scrolls the page.

import { useEffect, useRef, useState } from "react";
import s from "./RouteDoodle.module.css";
import { keep } from "@/lib/keep";

type DoodleState = { ready: boolean; tried: boolean };

type P = { x: number; y: number };

// clicks on these keep their usual job; you can't start a line on them
const BLOCK = "a, button, input, textarea, label, form, [data-live], [data-no-doodle]";
const MIN_LENGTH = 140; // a shorter scribble is treated as a click, not a route
const MAX_POINTS = 600;

const toD = (pts: P[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

export default function RouteDoodle() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    const area = svg.current?.parentElement; // the contact section
    const line = path.current;
    if (!area || !line) return;
    keep("route", null); // earlier versions saved the last line; clear it
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let landed = false;
    let busy = false;
    let pts: P[] = [];
    let drawing = false;
    let fade = 0;
    // the section shows a pen cursor while you can draw (see globals.css)
    let tried = false;
    const cursor = () => {
      area.toggleAttribute("data-doodle", landed && !busy);
      const detail: DoodleState = { ready: landed && !busy, tried };
      window.dispatchEvent(new CustomEvent("tour:doodle-state", { detail }));
    };

    const onLanded = (e: Event) => {
      landed = (e as CustomEvent<boolean>).detail;
      cursor();
    };
    const onDone = () => {
      busy = false;
      tried = true;
      cursor();
      line.dataset.fading = "";
      fade = window.setTimeout(() => {
        line.setAttribute("d", "");
        delete line.dataset.fading;
      }, 1400);
    };
    // hand a route (section coordinates) to the plane
    const fly = (route: P[]) => {
      const b = area.getBoundingClientRect();
      const page = route.map((p) => ({ x: p.x + b.left + window.scrollX, y: p.y + b.top + window.scrollY }));
      busy = true;
      cursor();
      window.dispatchEvent(new CustomEvent("tour:doodle", { detail: page }));
    };

    // page-section coordinates, so the ink stays put on the paper when you scroll
    const local = (e: PointerEvent): P => {
      const b = area.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const d = () => toD(pts);
    const length = () => {
      let L = 0;
      for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      return L;
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !landed || busy) return;
      if ((e.target as HTMLElement).closest(BLOCK)) return;
      clearTimeout(fade);
      delete line.dataset.fading;
      drawing = true;
      pts = [local(e)];
      line.setAttribute("d", d());
      area.setPointerCapture(e.pointerId);
      e.preventDefault(); // no text selection while drawing
    };
    const move = (e: PointerEvent) => {
      if (!drawing) return;
      const p = local(e);
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 4 || pts.length >= MAX_POINTS) return;
      pts.push(p);
      line.setAttribute("d", d());
    };
    const up = (e: PointerEvent) => {
      if (!drawing) return;
      drawing = false;
      if (area.hasPointerCapture(e.pointerId)) area.releasePointerCapture(e.pointerId);
      if (length() < MIN_LENGTH) {
        line.setAttribute("d", "");
        return;
      }
      fly(pts);
    };

    window.addEventListener("tour:landed", onLanded);
    window.addEventListener("tour:doodle-done", onDone);
    area.addEventListener("pointerdown", down);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerup", up);
    area.addEventListener("pointercancel", up);
    // the plane may already be on the stamp when this mounts
    window.dispatchEvent(new Event("tour:ask-landed"));
    return () => {
      clearTimeout(fade);
      window.removeEventListener("tour:landed", onLanded);
      window.removeEventListener("tour:doodle-done", onDone);
      area.removeEventListener("pointerdown", down);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerup", up);
      area.removeEventListener("pointercancel", up);
      area.removeAttribute("data-doodle");
    };
  }, []);

  return (
    <>
      <svg ref={svg} className={s.ink} aria-hidden="true">
        <path ref={path} className={s.line} d="" />
      </svg>
    </>
  );
}

// The note that tells you it's your turn: shown under the contact details while
// the plane waits on the stamp, hidden while it flies your line.
export function DoodleHint({ className }: { className?: string }) {
  const [st, setSt] = useState<DoodleState>({ ready: false, tried: false });
  useEffect(() => {
    const on = (e: Event) => setSt((e as CustomEvent<DoodleState>).detail);
    window.addEventListener("tour:doodle-state", on);
    return () => window.removeEventListener("tour:doodle-state", on);
  }, []);
  return (
    <p className={`pen ${s.hint} ${className ?? ""}`} data-ready={st.ready ? "" : undefined}>
      {st.tried
        ? "again? draw another one."
        : "your turn: draw a line anywhere on this paper, and the plane will fly it."}
    </p>
  );
}
