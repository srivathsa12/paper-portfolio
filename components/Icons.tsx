// Small hand-tuned icons, drawn on a 24×24 grid with the same 1.6px line.
// They use currentColor, so they take the colour of the text around them.

type P = { className?: string };

const base = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

// The logo: a folded paper plane, its centre fold in blue ink.
// On hover (see Header.module.css) the plane hops forward and leaves a dashed trail.
export function PlaneMark({ className }: P) {
  return (
    <svg {...base} className={className} overflow="visible">
      <path className="mark-trail" d="M-6 24 C -2 18, 2 19, 5 15" stroke="var(--pen)" strokeDasharray="2 3" />
      <g className="mark-plane">
        <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
        <path d="M11 13.2 21.5 3" stroke="var(--pen)" />
        <path d="M11 13.2 9.6 18.6 12.6 15.6" />
      </g>
    </svg>
  );
}

// One icon for "Lay it flat" / "Fold it back": a sheet whose right half
// folds over on hover (flat view) or opens out (folded view).
export function SheetFoldIcon({ className, folded }: P & { folded?: boolean }) {
  return (
    <svg {...base} className={className} data-folded={folded || undefined}>
      <path d="M4.5 3.5h7.5v17H4.5z" />
      <path d="M7 8h3M7 11.5h3M7 15h2" strokeWidth="1.3" />
      <g className="fold-flap">
        <path d="M12 3.5h7.5v17H12z" fill="var(--paper-hi)" />
        <path d="M14.5 8h3M14.5 11.5h3" strokeWidth="1.3" />
      </g>
    </svg>
  );
}

// The time-of-day mark beside the clock: a pen-drawn sun or moon.
export function DaytimeIcon({ className, night }: P & { night: boolean }) {
  return night ? (
    <svg {...base} className={className}>
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
    </svg>
  ) : (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

// Two lines that turn into a cross when the menu opens.
export function MenuToggleIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path className="menu-a" d="M4 9h16" />
      <path className="menu-b" d="M4 15h16" />
    </svg>
  );
}




