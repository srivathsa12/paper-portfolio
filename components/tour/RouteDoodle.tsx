"use client";

// Your turn: once the plane has landed on the stamp, you can draw a line
// anywhere on the contact page's paper and the plane takes off and flies it,
// then comes back to the stamp.
//
// The line is ink on the page: it is stored in page coordinates, so it scrolls
// with the paper. When you let go, the points are handed to the tour plane
// ("tour:doodle"); it says when it's done ("tour:doodle-done") and the ink fades.
// Desktop only (fine pointer): on a phone, dragging a finger scrolls the page.
//
// The paper keeps your last line: once the fresh ink fades, a faint trace of it
// stays, and it's still there when you come back another day. "fly it again"
// sends the plane round it.

import { useEffect, useRef, useState } from "react";
import s from "./RouteDoodle.module.css";
import { keep, kept } from "@/lib/keep";

type DoodleState = { ready: boolean; tried: boolean; old: boolean };
type Saved = { w: number; pts: P[] };

type P = { x: number; y: number };

// clicks on these keep their usual job; you can't start a line on them
const BLOCK = "a, button, input, textarea, label, form, [data-live], [data-no-doodle]";
const MIN_LENGTH = 140; // a shorter scribble is treated as a click, not a route
const MAX_POINTS = 600;

const toD = (pts: P[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

export default function RouteDoodle() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const trace = useRef<SVGPathElement>(null); // the faint line kept from before

  useEffect(() => {
    const area = svg.current?.parentElement; // the contact section
    const line = path.current;
    const faint = trace.current;
    if (!area || !line || !faint) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let landed = false;
    let busy = false;
    let pts: P[] = [];
    let drawing = false;
    let fade = 0;
    // the section shows a pen cursor while you can draw (see globals.css)
    let tried = false;
    // the kept line, scaled to the paper's width now (it may have been drawn on another screen)
    let saved = kept<Saved>("route");
    const scaled = (): P[] => {
      if (!saved || !saved.pts?.length) return [];
      const k = area.clientWidth / (saved.w || area.clientWidth);
      return saved.pts.map((p) => ({ x: p.x * k, y: p.y * k }));
    };
    const showTrace = () => faint.setAttribute("d", toD(scaled()));
    showTrace();
    const cursor = () => {
      area.toggleAttribute("data-doodle", landed && !busy);
      const detail: DoodleState = { ready: landed && !busy, tried, old: scaled().length > 1 };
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
        showTrace(); // the fresh ink fades to the faint trace the paper keeps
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
    const onAgain = () => {
      const route = scaled();
      if (!landed || busy || route.length < 2) return;
      fly(route);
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
      // the paper keeps it (the old trace goes; this one replaces it after the flight)
      saved = { w: area.clientWidth, pts: pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })) };
      keep("route", saved);
      faint.setAttribute("d", "");
      fly(pts);
    };

    window.addEventListener("tour:landed", onLanded);
    window.addEventListener("tour:doodle-done", onDone);
    window.addEventListener("tour:doodle-again", onAgain);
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
      window.removeEventListener("tour:doodle-again", onAgain);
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
        <path ref={trace} className={s.trace} d="" />
        <path ref={path} className={s.line} d="" />
      </svg>
    </>
  );
}

// The note that tells you it's your turn: shown under the contact details while
// the plane waits on the stamp, hidden while it flies your line.
export function DoodleHint({ className }: { className?: string }) {
  const [st, setSt] = useState<DoodleState>({ ready: false, tried: false, old: false });
  useEffect(() => {
    const on = (e: Event) => setSt((e as CustomEvent<DoodleState>).detail);
    window.addEventListener("tour:doodle-state", on);
    return () => window.removeEventListener("tour:doodle-state", on);
  }, []);
  return (
    <p className={`pen ${s.hint} ${className ?? ""}`} data-ready={st.ready ? "" : undefined}>
      {st.tried
        ? "again? draw another one."
        : st.old
          ? "your line from last time is still on the paper."
          : "your turn: draw a line anywhere on this paper, and the plane will fly it."}
      {st.old && !st.tried ? (
        <>
          {" "}
          <button
            type="button"
            className={s.again}
            tabIndex={st.ready ? 0 : -1}
            onClick={() => window.dispatchEvent(new Event("tour:doodle-again"))}
          >
            fly it again
          </button>
        </>
      ) : null}
    </p>
  );
}
