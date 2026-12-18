"use client";

// A working slice of LLM Pipeline Explorer, on its sheet.
// Type a sentence and it is split into tokens. Like the real tool, the
// vocabulary is built from your own words in the order they first appear, so
// every token gets the number of its place in that vocabulary, and a word that
// comes back gets the same number (and colour) again.

import { useMemo, useState } from "react";
import s from "./Live.module.css";

const TINTS = ["#ffe27a", "#bfe0ff", "#ffc2d8", "#b8efd6", "#ffc9a8", "#d9ccff", "#f3e3b0", "#c7e9f0"];

function tokenize(text: string) {
  return text.toLowerCase().match(/[a-z0-9']+|[^\sa-z0-9']/g) ?? [];
}

export default function TokenChips() {
  const [text, setText] = useState("the plane flew over the desk and the paper");
  const { tokens, vocab } = useMemo(() => {
    const vocab = new Map<string, number>();
    const tokens = tokenize(text).slice(0, 24).map((t) => {
      if (!vocab.has(t)) vocab.set(t, vocab.size);
      return { t, id: vocab.get(t) as number };
    });
    return { tokens, vocab };
  }, [text]);

  return (
    <div className={s.live} data-live>
      <label className={s.field}>
        <span className="sr-only">Type a sentence to split into tokens</span>
        <input
          className={s.input}
          value={text}
          maxLength={90}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <ol className={s.chips} aria-label="Tokens and their numbers in the vocabulary">
        {tokens.map((tok, i) => (
          <li key={`${i}-${tok.t}`} className={s.chip} style={{ "--tint": TINTS[tok.id % TINTS.length], "--i": i } as React.CSSProperties}>
            <span className={s.word}>{tok.t}</span>
            <span className={s.num}>{tok.id}</span>
          </li>
        ))}
      </ol>
      <p className={`pen ${s.note}`}>
        {tokens.length} tokens, {vocab.size} words in its vocabulary
      </p>
    </div>
  );
}
