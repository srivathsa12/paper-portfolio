"use client";

// A working slice of LLM Playground, on its sheet: the temperature slider.
// A model scores every possible next word, and the temperature decides how
// those scores become chances. Low: it nearly always picks the favourite.
// High: the long shots get a real chance. Pick a word to sample one.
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

export default function TemperatureBars() {
  const [temp, setTemp] = useState(0.7);
  const [picked, setPicked] = useState<string | null>(null);
  const probs = useMemo(() => {
    const e = WORDS.map(([, l]) => Math.exp(l / temp));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  }, [temp]);

  const pick = () => {
    let r = Math.random();
    for (let i = 0; i < WORDS.length; i++) {
      r -= probs[i];
      if (r <= 0) return setPicked(WORDS[i][0]);
    }
    setPicked(WORDS[WORDS.length - 1][0]);
  };

  return (
    <div className={s.live} data-live>
      <p className={s.prompt}>
        The paper plane landed on the{" "}
        <span key={picked ?? "blank"} className={picked ? s.filled : s.blank}>
          {picked ?? "…"}
        </span>
      </p>
      <ul className={s.bars} aria-label="Chance of each next word">
        {WORDS.map(([w], i) => (
          <li key={w} className={s.bar}>
            <span className={s.barWord}>{w}</span>
            <span className={s.track}>
              <span className={s.fill} style={{ transform: `scaleX(${probs[i].toFixed(4)})` }} />
            </span>
            <span className={s.pct}>{Math.round(probs[i] * 100)}%</span>
          </li>
        ))}
      </ul>
      <div className={s.controls}>
        <label className={s.slider}>
          <span className="pen">temperature {temp.toFixed(2)}</span>
          <input
            type="range"
            min={0.1}
            max={2}
            step={0.05}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
          />
        </label>
        <button type="button" className={s.btn} onClick={pick}>
          Pick the next word
        </button>
      </div>
    </div>
  );
}
