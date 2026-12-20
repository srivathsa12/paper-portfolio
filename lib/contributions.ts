// Srivathsa's GitHub contribution calendar, read from the public page that
// draws the green squares on his profile (no token needed). Cached and refreshed
// every few hours. If GitHub can't be reached, it returns nothing and the
// squares simply aren't drawn.

import { cacheLife } from "next/cache";

export type Day = { date: string; count: number; level: number };

// GitHub's page: one <td data-date data-level id> per day, and a <tool-tip for=id>
// with the words ("3 contributions on December 12th.", "No contributions on ...").
export function parseContributions(html: string): Day[] {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^\s*(\d[\d,]*)\s+contribution/);
    counts.set(m[1], n ? Number(n[1].replace(/,/g, "")) : 0);
  }
  const days: Day[] = [];
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = m[0];
    const level = Number(tag.match(/\bdata-level="(\d)"/)?.[1] ?? 0);
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const count = id && counts.has(id) ? (counts.get(id) as number) : level;
    days.push({ date: m[1], count, level });
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export async function getContributions(user: string): Promise<Day[]> {
  "use cache";
  cacheLife("hours");
  try {
    const res = await fetch(`https://github.com/users/${user}/contributions`, {
      headers: { "User-Agent": "paper-portfolio", Accept: "text/html" },
    });
    if (!res.ok) return [];
    return parseContributions(await res.text());
  } catch {
    return [];
  }
}
