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
export function PlaneMark({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
      <path d="M11 13.2 21.5 3" stroke="var(--pen)" />
      <path d="M11 13.2 9.6 18.6 12.6 15.6" />
    </svg>
  );
}

// "Lay it flat": a flat sheet with ruled lines.
export function FlatIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="1.2" />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" />
    </svg>
  );
}

// "Fold it back": a sheet folded like a map.
export function FoldIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 6 9 4l6 2 5.5-2v14L15 20l-6-2-5.5 2Z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  );
}

export function MenuIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M4 9h16M4 15h11" />
    </svg>
  );
}

export function CloseIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
