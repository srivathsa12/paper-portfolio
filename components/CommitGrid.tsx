"use client";

// The shaded squares themselves (see Commits.tsx). Hover a square to read its day.

import { useState } from "react";
import type { Day } from "@/lib/contributions";
import s from "./CommitGrid.module.css";

const CELL = 11;

// a small, steady wobble so every square looks shaded by hand (same each time)
const wob = (seed: string, i: number) => {
  let h = i * 374761393;
  for (let k = 0; k < seed.length; k++)
    h = Math.imul(h ^ seed.charCodeAt(k), 2654435761);
  return ((h >>> 0) % 1000) / 1000 - 0.5;
};

// pen strokes for one square: parallel diagonal hatching, more lines the busier
// the day; the busiest days are cross-hatched the other way too
function strokes(d: Day, x: number, y: number) {
  const n = [0, 2, 3, 4, 5][d.level] ?? 0;
  const p = 2.5; // keep the strokes inside the square's lines
  const q = CELL - p;
  const lines: string[] = [];
  const seg = (x1: number, y1: number, x2: number, y2: number, k: number) => {
    const j = wob(d.date, k) * 0.9;
    lines.push(
      `M${(x + x1).toFixed(1)} ${(y + y1 + j).toFixed(1)}L${(x + x2 + j).toFixed(1)} ${(y + y2).toFixed(1)}`,
    );
  };
  // "/" strokes: x + y = c
  for (let i = 0; i < n; i++) {
    const c = 2 * p + ((i + 0.5) / n) * 2 * (q - p);
    const xa = Math.max(p, c - q);
    const xb = Math.min(q, c - p);
    seg(xa, c - xa, xb, c - xb, i);
  }
  // "\" strokes on the busiest days: x - y = c
  const m = d.level >= 4 ? 3 : 0;
  for (let i = 0; i < m; i++) {
    const c = -(q - p) + ((i + 0.5) / m) * 2 * (q - p);
    const xa = Math.max(p, p + c);
    const xb = Math.min(q, q + c);
    seg(xa, xa - c, xb, xb - c, 10 + i);
  }
  return lines.join("");
}

const fmt = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

export default function CommitGrid({
  days,
  href,
}: {
  days: Day[];
  href: string;
}) {
  const [hover, setHover] = useState<Day | null>(null);
  const cols = Math.ceil(days.length / 7);
  const W = cols * CELL;
  const H = 7 * CELL;
  const total = days.reduce((a, d) => a + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  const ink = days
    .map((d, i) => strokes(d, Math.floor(i / 7) * CELL, (i % 7) * CELL))
    .join("");
  const label = `${total} contributions on GitHub in the last ${cols} weeks, on ${active} different days`;

  return (
    // the outer box takes no room, so the Work list below doesn't move
    <div className={s.slot}>
      <a
        className={s.wrap}
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`${label}. Opens GitHub.`}
      >
        <svg
          className={s.grid}
          viewBox={`-1 -1 ${W + 2} ${H + 2}`}
          width={W + 2}
          height={H + 2}
          aria-hidden="true"
        >
          {/* the paper's own squares */}
          <path
            className={s.lines}
            d={
              Array.from(
                { length: cols + 1 },
                (_, c) => `M${c * CELL} 0V${H}`,
              ).join("") +
              Array.from({ length: 8 }, (_, r) => `M0 ${r * CELL}H${W}`).join(
                "",
              )
            }
          />
          <path className={s.ink} d={ink} />
          {/* invisible squares to hover */}
          {days.map((d, i) => (
            <rect
              key={d.date}
              x={Math.floor(i / 7) * CELL}
              y={(i % 7) * CELL}
              width={CELL}
              height={CELL}
              className={hover?.date === d.date ? s.on : s.hit}
              onPointerEnter={() => setHover(d)}
              onPointerLeave={() =>
                setHover((h) => (h?.date === d.date ? null : h))
              }
            />
          ))}
        </svg>
        <span className={`pen ${s.caption}`} aria-hidden="true">
          {hover
            ? `${fmt(hover.date)}: ${hover.count === 0 ? "nothing pushed" : `${hover.count} contribution${hover.count === 1 ? "" : "s"}`}`
            : `${total} contributions on GitHub in ${cols} weeks`}
        </span>
      </a>
    </div>
  );
}
