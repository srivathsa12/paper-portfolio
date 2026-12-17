// The picture shown when a link to the site is shared (WhatsApp, LinkedIn, X…):
// a sheet of graph paper with the title printed on it and a blue pen plane.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const cardSize = { width: 1200, height: 630 };

// Inter Tight, the same type as the site (share images can't use woff2).
export async function cardFonts() {
  const dir = join(process.cwd(), "lib/og-fonts");
  const [regular, bold] = await Promise.all([
    readFile(join(dir, "inter-tight-latin-400-normal.woff")),
    readFile(join(dir, "inter-tight-latin-700-normal.woff")),
  ]);
  return [
    { name: "Inter Tight", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Inter Tight", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

export function ShareCard({ top, title, line }: { top: string; title: string; line: string }) {
  const grid = "rgba(36,69,219,0.13)";
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#17161a",
        padding: 44,
        fontFamily: "Inter Tight",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#fbf9f4",
          backgroundImage: `linear-gradient(${grid} 1px, transparent 1px), linear-gradient(90deg, ${grid} 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
          transform: "rotate(-1.2deg)",
          boxShadow: "0 30px 60px rgba(0,0,0,.45)",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#74767e" }}>{top}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: -4, color: "#121317", lineHeight: 1 }}>{title}</div>
          <div style={{ width: 300, height: 6, background: "#2445db", borderRadius: 6, marginTop: 18 }} />
          <div style={{ fontSize: 34, color: "#45474f", marginTop: 26 }}>{line}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <svg width="90" height="90" viewBox="0 0 24 24" fill="none" stroke="#2445db" strokeWidth="1.4" strokeLinejoin="round">
            <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
            <path d="M11 13.2 21.5 3" />
          </svg>
        </div>
      </div>
    </div>
  );
}
