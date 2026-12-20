"use client";

// A working slice of LLM Playground, written on its sheet in pen.
// A model scores every possible next word, and the temperature decides how
// those scores become chances. Low: it nearly always picks the favourite.
// High: the long shots get a real chance. "pick a word" samples one: it's
// written into the blank and circled in its row, like marking an answer.
// (A toy with five made-up scores; the real tool calls a live model.)

import { useMemo, useState } from "react";
import s from "./Live.module.css";

const WORDS: [string, number][] = [
  ["desk", 2.4],
  ["letter", 1.9],
  ["roof", 1.1],
  ["moon", 0.4],
  ["cat", 0.1],
];

// a pen ring round a word: an ellipse drawn as one stroke that overshoots its start
const RING =
  "M6 14 C 6 4, 58 2, 64 10 C 70 18, 46 25, 22 24 C 6 23, 2 16, 10 8";

export default function TemperatureBars() {
  const [temp, setTemp] = useState(0.7);
  const [picked, setPicked] = useState<{ word: string; n: number } | null>(
    null,
  );
  const probs = useMemo(() => {
    const e = WORDS.map(([, l]) => Math.exp(l / temp));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  }, [temp]);

  const pick = () => {
    let r = Math.random();
    let word = WORDS[WORDS.length - 1][0];
    for (let i = 0; i < WORDS.length; i++) {
      r -= probs[i];
      if (r <= 0) {
        word = WORDS[i][0];
        break;
      }
    }
    setPicked((p) => ({ word, n: (p?.n ?? 0) + 1 }));
  };

  return (
    <div className={`${s.live} ${s.penSheet}`} data-live>
      <p className={s.sentence}>
        the plane landed on the{" "}
        <span className={s.gap}>
          {/* key: each pick writes the word in again */}
          {picked ? (
            <span key={picked.n} className={s.written}>
              {picked.word}
            </span>
          ) : null}
        </span>
      </p>

      <ul className={s.chart} aria-label="Chance of each next word">
        {WORDS.map(([w], i) => {
          const pct = Math.round(probs[i] * 100);
          const on = picked?.word === w;
          return (
            <li key={w} className={s.row} aria-label={`${w}: ${pct} percent`}>
              <span className={s.rowWord}>
                {w}
                {on ? (
                  <svg
                    key={picked?.n}
                    className={s.ring}
                    viewBox="0 0 70 28"
                    aria-hidden="true"
                  >
                    <path d={RING} pathLength={1} />
                  </svg>
                ) : null}
              </span>
              <span className={s.hatchBox} aria-hidden="true">
                <span
                  className={s.hatch}
                  style={{
                    clipPath: `inset(0 ${(100 - probs[i] * 100).toFixed(2)}% 0 0)`,
                  }}
                />
              </span>
              <span className={s.rowPct} aria-hidden="true">
                {pct}%
              </span>
            </li>
          );
        })}
      </ul>

      <div className={s.penControls}>
        <label className={s.scale}>
          <span className={s.scaleHead}>
            temperature <b>{temp.toFixed(1)}</b>
          </span>
          <input
            type="range"
            min={0.1}
            max={2}
            step={0.05}
            value={temp}
            aria-valuetext={`temperature ${temp.toFixed(2)}`}
            onChange={(e) => setTemp(Number(e.target.value))}
          />
          <span className={s.scaleEnds} aria-hidden="true">
            <span>careful</span>
            <span>wild</span>
          </span>
        </label>
        <button type="button" className={s.penBtn} onClick={pick}>
          pick a word
        </button>
      </div>
    </div>
  );
}
