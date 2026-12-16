"use client";

// The drafting frame around the screen: a hairline border, ruler ticks,
// corner registration marks, and a live readout of where your cursor is,
// in millimetres, like a drawing on a drafting table.

import { useEffect, useRef } from "react";

const PX_TO_MM = 25.4 / 96; // one CSS pixel is 0.2646 mm

export default function Frame() {
  const xMark = useRef<HTMLSpanElement>(null);
  const yMark = useRef<HTMLSpanElement>(null);
  const xText = useRef<HTMLSpanElement>(null);
  const yText = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // only on devices with a real mouse
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      if (xMark.current) xMark.current.style.transform = `translateX(${x - 10}px)`;
      if (yMark.current) yMark.current.style.transform = `translateY(${y - 10}px)`;
      if (xText.current) xText.current.textContent = `x ${Math.round(x * PX_TO_MM)}`;
      if (yText.current) yText.current.textContent = `y ${Math.round(y * PX_TO_MM)}`;
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      document.documentElement.dataset.pointer = "on";
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      document.documentElement.dataset.pointer = "off";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="frame" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <span ref={xMark} className="frame-x">
        <span ref={xText} className="frame-tag" />
      </span>
      <span ref={yMark} className="frame-y">
        <span ref={yText} className="frame-tag" />
      </span>
    </div>
  );
}
