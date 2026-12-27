"use client";

// Winter on the paper. A cut-paper snowflake hangs at the edge of the page from
// December to February. Click it to cut your own; that one then falls as snow
// and hangs there for the rest of the visit.
// Try it out of season with ?snow in the address.

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { snowfall } from "./snowfall";
import type { Flake } from "./cuttingTable";
import s from "./Snow.module.css";

const SnowMaker = dynamic(() => import("./SnowMaker"), { ssr: false });

const noChange = () => () => {};
function isWinter() {
  if (new URLSearchParams(window.location.search).has("snow")) return true;
  const month = new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  return ["12", "1", "2"].includes(String(Number(month)));
}
// the server doesn't know the date you'll read this on, so it says no
const useWinter = () => useSyncExternalStore(noChange, isWinter, () => false);

// For the phone menu and the footer, where there's no room for the hanging one.
export function SnowButton({ className, onOpen }: { className?: string; onOpen?: () => void }) {
  const winter = useWinter();
  if (!winter) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onOpen?.();
        window.dispatchEvent(new Event("snow:open"));
      }}
    >
      Cut a snowflake
    </button>
  );
}

export default function Snow() {
  const winter = useWinter();
  const [making, setMaking] = useState(false);
  const [snowing, setSnowing] = useState(false);
  const [mine, setMine] = useState("");
  const sky = useRef<HTMLCanvasElement>(null);
  const fall = useRef<ReturnType<typeof snowfall> | null>(null);

  useEffect(() => {
    const open = () => setMaking(true);
    window.addEventListener("snow:open", open);
    return () => {
      window.removeEventListener("snow:open", open);
      fall.current?.destroy();
    };
  }, []);

  const close = useCallback(() => setMaking(false), []);
  const start = useCallback((flake: Flake) => {
    setMine(flake.big.toDataURL());
    if (!sky.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    fall.current?.destroy();
    fall.current = snowfall(sky.current, flake, () => {
      fall.current = null;
      setSnowing(false);
    });
    setSnowing(true);
  }, []);

  if (!winter) return null;
  return (
    <>
      <canvas ref={sky} className={s.sky} data-on={snowing ? "" : undefined} aria-hidden="true" />
      <button
        type="button"
        className={s.hanging}
        data-snowing={snowing ? "" : undefined}
        onClick={() => (snowing ? fall.current?.stop() : setMaking(true))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture made in the browser */}
        <img src={mine || "/paper/snowflake.webp"} alt="" width="76" height="76" />
        <span className="pen">{snowing ? "stop the snow" : "cut some snow"}</span>
      </button>
      {making ? <SnowMaker onClose={close} onSnow={start} /> : null}
    </>
  );
}
