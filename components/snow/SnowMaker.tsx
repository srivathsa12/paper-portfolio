"use client";

// "Cut a snowflake": the dialog with the cutting mat. Drag across the folded
// paper to snip it, unfold it, and let it snow. Every step also has a button,
// so it works from a keyboard.

import { useEffect, useRef, useState } from "react";
import { cuttingTable, type Flake } from "./cuttingTable";
import s from "./Snow.module.css";

const NOTES = {
  nothing: "Cut all the way through: in from one edge and out again.",
  apart: "That cut would make it fall apart. Leave some paper on both folds.",
  small: "That's nearly all the paper. Try a smaller piece.",
  cut: "",
};

export default function SnowMaker({ onClose, onSnow }: { onClose: () => void; onSnow: (flake: Flake) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const table = useRef<ReturnType<typeof cuttingTable> | null>(null);
  const [cuts, setCuts] = useState(0);
  const [note, setNote] = useState("");
  const [flake, setFlake] = useState<Flake | null>(null);

  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>("[data-first]")?.focus();
    lenis?.stop();
    table.current = cuttingTable(view.current!, (t) => {
      if (t.cuts !== undefined) {
        setCuts(t.cuts);
        setFlake(null);
      }
      if (t.opened) setFlake(t.opened);
      setNote(t.note ? NOTES[t.note] : "");
    });
    return () => {
      table.current?.destroy();
      lenis?.start();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={s.maker}
      aria-labelledby="snow-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close(); // a click outside the mat
      }}
    >
      <div className={s.mat}>
        <button type="button" className={s.close} aria-label="Close" onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className={s.words}>
          <h2 id="snow-title">{flake ? "One of a kind." : "Cut a snowflake."}</h2>
          <p>
            {flake
              ? "Nobody else has this one. Let it snow, then try to touch it."
              : "This sheet is folded into twelve. Drag across it to snip pieces out, then unfold it."}
          </p>
          <p className={`pen ${s.note}`} role="status">
            {note || (!flake && cuts > 0 ? `${cuts} ${cuts === 1 ? "snip" : "snips"} so far` : "")}
          </p>
          <div className={s.buttons}>
            {flake ? (
              <>
                <button
                  key="snow"
                  type="button"
                  className={s.main}
                  autoFocus
                  onClick={() => {
                    onSnow(flake);
                    dialog.current?.close();
                  }}
                >
                  Let it snow
                </button>
                <button key="again" type="button" className={s.quiet} onClick={() => table.current?.fresh()}>
                  Cut another
                </button>
              </>
            ) : (
              <>
                <button key="open" type="button" className={s.main} disabled={!cuts} onClick={() => table.current?.unfold()}>
                  Unfold it
                </button>
                <button key="snip" type="button" data-first className={s.quiet} onClick={() => table.current?.snipOne()}>
                  Snip for me
                </button>
                {cuts > 0 ? (
                  <button key="new" type="button" className={s.quiet} onClick={() => table.current?.fresh()}>
                    New sheet
                  </button>
                ) : null}
              </>
            )}
          </div>
        </div>
        <canvas ref={view} className={s.table} data-open={flake ? "" : undefined} aria-hidden="true" />
      </div>
    </dialog>
  );
}
