// The words that travel with the fold, set out like a page of origami
// instructions: for each fold, a small diagram (dashed fold line, the flap,
// a curved arrow) and one line of text. The diagram draws itself in step
// with the real paper folding behind it; the hero's scroll timeline drives it.

import { site } from "@/content/site";
import s from "./Journey.module.css";

// Diagrams on a 100 × 140 sheet. Each step: the paper's outline before the
// fold, the dashed fold line(s), the flap that moves, and the arrow showing how.
const STEPS = [
  {
    outline: "M10 10 H90 V130 H10 Z",
    folds: ["M50 10 L10 50", "M50 10 L90 50"],
    flap: "M10 10 L50 10 L10 50 Z M90 10 L50 10 L90 50 Z",
    after: "M50 10 L10 50 L50 50 Z M50 10 L90 50 L50 50 Z",
    arrows: ["M16 18 C 18 34, 28 40, 36 40", "M84 18 C 82 34, 72 40, 64 40"],
  },
  {
    outline: "M50 10 L10 50 V130 H90 V50 Z",
    folds: ["M50 10 L30 130", "M50 10 L70 130"],
    flap: "M50 10 L10 50 L10 130 L30 130 Z M50 10 L90 50 L90 130 L70 130 Z",
    after: "M50 10 L30 130 L50 130 Z M50 10 L70 130 L50 130 Z",
    arrows: ["M14 92 C 22 100, 34 100, 42 94", "M86 92 C 78 100, 66 100, 58 94"],
  },
  {
    outline: "M50 10 L30 130 H70 Z",
    folds: ["M50 10 V130"],
    flap: "M50 10 L70 130 H50 Z",
    after: "M50 10 L30 130 H50 Z",
    arrows: ["M66 100 C 70 70, 36 66, 34 96"],
  },
  {
    outline: "M50 10 L30 130 H50 Z",
    folds: ["M50 10 L44 130"],
    flap: "M50 10 L44 130 L30 130 Z",
    after: "M50 10 L44 130 L84 130 Z",
    arrows: ["M38 112 C 52 126, 70 128, 84 118"],
  },
];

export default function FoldStory() {
  const lines = site.foldStory;
  return (
    <div className={s.story} aria-hidden="true">
      {lines.map((line, i) => {
        const step = STEPS[i] ?? STEPS[0];
        return (
          <div key={line} className={s.storyLine} data-story-line={i}>
            <div className={s.step}>
              <svg className={s.diagram} viewBox="0 0 100 140" width="96" height="134">
                <path d={step.outline} className={s.dOutline} />
                <path d={step.flap} className={s.dFlap} data-d-flap />
                <path d={step.after} className={s.dAfter} data-d-after />
                {step.folds.map((d) => (
                  <path key={d} d={d} className={s.dFold} />
                ))}
                {step.arrows.map((d) => (
                  <path key={d} d={d} className={s.dArrow} pathLength={1} data-d-arrow />
                ))}
              </svg>
              <p className={`pen ${s.storyCount}`}>
                fold {i + 1} of {lines.length}
              </p>
            </div>
            <p className={s.storyText}>
              {line.split(" ").map((word, w) => (
                <span key={w}>
                  <span className={s.storyMask}>
                    <span className={s.storyWord} data-story-word>
                      {word}
                    </span>
                  </span>{" "}
                </span>
              ))}
            </p>
          </div>
        );
      })}
    </div>
  );
}
