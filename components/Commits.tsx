// Beside the "Work" heading: the last 26 weeks of Srivathsa's GitHub activity,
// shaded into graph-paper squares in ballpoint, the way you shade squares in a
// notebook margin. One square a day; the more he pushed, the more strokes.
// The data comes from GitHub (cached for a few hours). If it can't be read,
// nothing is drawn.

import { Suspense } from "react";
import { getContributions } from "@/lib/contributions";
import CommitGrid from "./CommitGrid";
import { site } from "@/content/site";

const WEEKS = 26;

async function Grid() {
  const user = site.links.find((l) => l.label === "GitHub")?.href.split("/").pop() ?? "";
  const days = user ? await getContributions(user) : [];
  if (days.length < 7) return null;
  // whole weeks, Sunday to Saturday (GitHub's weeks), ending with this week
  const dow = (d: { date: string }) => new Date(`${d.date}T00:00:00Z`).getUTCDay();
  let lastSunday = days.length - 1;
  while (lastSunday > 0 && dow(days[lastSunday]) !== 0) lastSunday--;
  const weeks = days.slice(Math.max(0, lastSunday - (WEEKS - 1) * 7));
  if (!weeks.some((d) => d.count > 0)) return null;
  return <CommitGrid days={weeks} href={`https://github.com/${user}`} />;
}

export default function Commits() {
  return (
    <Suspense fallback={null}>
      <Grid />
    </Suspense>
  );
}
