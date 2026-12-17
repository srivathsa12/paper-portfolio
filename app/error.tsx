"use client";

// Shown if something on a page breaks while it runs.

import Link from "next/link";
import s from "./not-found.module.css";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className={s.page} aria-labelledby="err-title">
      <div className={s.ball} aria-hidden="true" />
      <h1 id="err-title" className={s.title}>This sheet tore.</h1>
      <p className={s.text}>Something on this page stopped working. Try it again, or go back to the start.</p>
      <p style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
        <button type="button" className={`pen-link ${s.home}`} onClick={reset} style={{ background: "none", border: 0, font: "inherit", cursor: "pointer" }}>
          Try again
        </button>
        <Link href="/" className={`pen-link ${s.home}`}>
          Back to the first sheet
        </Link>
      </p>
    </section>
  );
}
