// The words that travel with the fold. One line per fold of the paper;
// each word sits in its own little window so it can slide in and out.
// The motion itself is driven by the hero's scroll timeline (JourneyHero).

import { site } from "@/content/site";
import s from "./Journey.module.css";

export default function FoldStory() {
  const lines = site.foldStory;
  return (
    <div className={s.story} aria-hidden="true">
      {lines.map((line, i) => (
        <p key={line} className={s.storyLine} data-story-line={i}>
          <span className={`pen ${s.storyCount}`} data-story-count>
            fold {i + 1} of {lines.length}
          </span>
          <span className={s.storyText}>
            {line.split(" ").map((word, w) => (
              <span key={w}>
                <span className={s.storyMask}>
                  <span className={s.storyWord} data-story-word>
                    {word}
                  </span>
                </span>{" "}
              </span>
            ))}
          </span>
        </p>
      ))}
    </div>
  );
}
