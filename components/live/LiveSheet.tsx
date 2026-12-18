"use client";

// The art on the top sheet of the Work stack. For the projects you can try in
// a few seconds, it's a small working piece of the project itself; for the
// rest, the pen drawing with the real screenshot under it.
// Only the sheet on top is ever live, and each piece stops when it's put away.

import ScreenReveal from "../ScreenReveal";
import TokenChips from "./TokenChips";
import TemperatureBars from "./TemperatureBars";
import BounceMini from "./BounceMini";
import DotPortrait from "./DotPortrait";

export default function LiveSheet({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const stop = (e: React.SyntheticEvent) => e.stopPropagation(); // using it doesn't open the project
  const live =
    slug === "llm-pipeline-explorer" ? (
      <TokenChips />
    ) : slug === "llm-playground" ? (
      <TemperatureBars />
    ) : slug === "bounce-back" ? (
      <BounceMini />
    ) : slug === "particle-portfolio" ? (
      <DotPortrait />
    ) : null;
  if (!live) return <ScreenReveal slug={slug} title={title} className={className} />;
  return (
    <div className={className} onClick={stop} onPointerDown={stop} onKeyDown={stop}>
      {live}
    </div>
  );
}
