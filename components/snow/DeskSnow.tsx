"use client";

// Puts the snow on the desk (see ground.ts), right over the 3D scene and under the words.

import { useEffect, useRef } from "react";
import { deskView } from "@/lib/deskView";
import { SHEET_H, SHEET_W } from "@/lib/fold";
import { Ground } from "./ground";
import { useWinter } from "./SnowCap";
import { desk } from "./store";
import s from "./Snow.module.css";

// the sheet of paper as it lies on the desk (see PaperPlane)
const SHEET = { w: SHEET_W, h: SHEET_H, turn: 0.05 };

export default function DeskSnow({ shown }: { shown: boolean }) {
  const winter = useWinter();
  const el = useRef<HTMLCanvasElement>(null);
  const made = useRef<Ground | null>(null);
  useEffect(() => {
    if (!el.current) return;
    // when you leave and come back, the page (and this canvas) is reused: so is the snow
    const ground = made.current?.el === el.current ? made.current : new Ground(el.current, SHEET);
    made.current = ground;
    desk.ground = ground;
    deskView.drawn = () => ground.draw();
    const size = new ResizeObserver(() => ground.fit());
    size.observe(el.current);
    return () => {
      size.disconnect();
      deskView.drawn = null;
      desk.ground = null;
    };
  }, [winter]);
  useEffect(() => {
    if (desk.ground) desk.ground.shown = shown;
  }, [shown, winter]);
  if (!winter) return null;
  return <canvas ref={el} className={s.ground} style={shown ? undefined : { display: "none" }} aria-hidden="true" />;
}
