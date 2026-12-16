// Blue-ballpoint drawings, one per project, drawn on graph paper.
// They're plain SVG, so they stay sharp at any size and weigh almost nothing.

import { useId } from "react";

const PEN = "var(--pen)";
const SOFT = "var(--pen-soft)";
const PAPER = "var(--paper-hi)";
const penFont = { fontFamily: "var(--font-pen)" };

// Shared stroke settings for a ballpoint line.
const line = {
  fill: "none",
  stroke: PEN,
  strokeWidth: 3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Playground() {
  return (
    <>
      <rect x="40" y="30" width="320" height="232" rx="14" {...line} />
      <path d="M40 60 H360" {...line} />
      <circle cx="60" cy="45" r="4.5" fill={PEN} />
      <circle cx="76" cy="45" r="4.5" {...line} strokeWidth={2.5} />
      <circle cx="92" cy="45" r="4.5" {...line} strokeWidth={2.5} />
      {/* your prompt */}
      <rect x="196" y="78" width="144" height="40" rx="12" {...line} fill={SOFT} />
      <path d="M212 93 H322 M212 105 H286" {...line} strokeWidth={2.5} />
      {/* the reply, still streaming */}
      <path d="M62 140 H300 M62 160 H326 M62 180 H268 M62 200 H222" {...line} strokeWidth={2.5} />
      <rect x="230" y="192" width="9" height="16" rx="1.5" fill={PEN} />
      {/* temperature slider */}
      <path d="M62 238 H250" {...line} />
      <circle cx="178" cy="238" r="8" {...line} fill={PAPER} />
      <text x="264" y="245" fill={PEN} fontSize="22" style={penFont}>
        temp 0.7
      </text>
    </>
  );
}

function Pipeline() {
  const words = ["the", "cat", "sat"];
  const near = [
    [292, 112], [306, 98], [318, 120], [300, 130], [322, 104], [288, 96], [312, 136],
  ];
  const far = [
    [330, 190], [346, 178], [338, 204], [352, 196], [322, 182], [344, 214],
  ];
  return (
    <>
      {words.map((w, i) => (
        <g key={w}>
          <rect x="30" y={64 + i * 50} width="66" height="32" rx="9" {...line} fill={i === 1 ? SOFT : "none"} />
          <text x="63" y={87 + i * 50} textAnchor="middle" fill={PEN} fontSize="22" style={penFont}>
            {w}
          </text>
          <path d={`M104 ${80 + i * 50} C 150 ${80 + i * 50}, 150 150, 190 154`} {...line} strokeWidth={2.2} />
        </g>
      ))}
      <path d="M182 146 L192 154 L181 161" {...line} strokeWidth={2.2} />
      {/* x, y and z axes */}
      <path d="M232 232 H372 M232 232 V56 M232 232 L186 270" {...line} />
      <path d="M364 226 L372 232 L364 238 M226 64 L232 56 L238 64" {...line} strokeWidth={2.5} />
      {near.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="4.5" fill={PEN} />
      ))}
      {far.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="4.5" {...line} strokeWidth={2.5} />
      ))}
      <circle cx="306" cy="116" r="22" {...line} strokeWidth={2} strokeDasharray="1 7" />
    </>
  );
}

function Bounce() {
  return (
    <>
      <path d="M48 252 H130 M168 204 H242 M262 156 H336 M112 108 H186" {...line} strokeWidth={4} />
      {/* the path the ball took: down, up, up again */}
      <path d="M88 244 Q 130 140 205 196 Q 250 70 302 118" {...line} strokeWidth={2.5} strokeDasharray="1 11" />
      <circle cx="302" cy="98" r="16" {...line} fill={SOFT} />
      <path d="M293 90 Q 298 84 305 85" {...line} strokeWidth={2.2} />
      <path d="M266 84 L250 78 M264 100 L246 100 M268 114 L254 120" {...line} strokeWidth={2.5} />
      <text x="324" y="66" fill={PEN} fontSize="24" style={penFont}>
        boing
      </text>
    </>
  );
}

function Particles() {
  // dots inside an oval, pushed away from the cursor
  const dots: [number, number][] = [];
  const cursor = [246, 162];
  for (let y = 40; y <= 262; y += 12) {
    for (let x = 100; x <= 300; x += 12) {
      const ox = (x - 200) / 92;
      const oy = (y - 152) / 112;
      if (ox * ox + oy * oy > 1) continue;
      const dx = x - cursor[0];
      const dy = y - cursor[1];
      const d = Math.hypot(dx, dy);
      if (d < 34) continue;
      const push = d < 62 ? (62 - d) * 0.45 : 0;
      dots.push([x + (dx / d) * push, y + (dy / d) * push]);
    }
  }
  return (
    <>
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.4" fill={PEN} />
      ))}
      <path
        d="M246 162 L246 194 L254 186 L260 200 L266 197 L260 184 L271 184 Z"
        {...line}
        fill={PAPER}
        strokeWidth={2.5}
      />
    </>
  );
}

function Pocket() {
  // the torn, zig-zag bottom edge of the receipt
  const teeth = Array.from({ length: 13 }, (_, i) => `L${270 - i * 12} 252 L${264 - i * 12} 244`).join(" ");
  const items: [string, string][] = [
    ["chai", "₹20"],
    ["notes", "₹45"],
    ["auto", "₹90"],
  ];
  return (
    <>
      <path d={`M120 34 H276 V244 ${teeth} Z`} {...line} fill={PAPER} />
      <text x="138" y="70" fill={PEN} fontSize="26" style={penFont}>
        Pocket
      </text>
      {items.map(([what, cost], i) => (
        <g key={what}>
          <text x="138" y={110 + i * 30} fill={PEN} fontSize="21" style={penFont}>
            {what}
          </text>
          <text x="258" y={110 + i * 30} textAnchor="end" fill={PEN} fontSize="21" style={penFont}>
            {cost}
          </text>
        </g>
      ))}
      <path d="M138 186 H258" {...line} strokeWidth={2} strokeDasharray="2 8" />
      <rect x="138" y="204" width="120" height="12" rx="6" {...line} strokeWidth={2.5} />
      <rect x="138" y="204" width="78" height="12" rx="6" fill={PEN} />
      <text x="138" y="236" fill={PEN} fontSize="18" style={penFont}>
        left this month
      </text>
    </>
  );
}

function Detective({ clip }: { clip: string }) {
  const bits = "01101001";
  const row = (
    <text x="226" y="162" textAnchor="middle" fill={PEN} fontSize="38" letterSpacing="12" style={penFont}>
      {bits}
    </text>
  );
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <circle cx="226" cy="150" r="50" />
        </clipPath>
      </defs>
      <g opacity="0.6">{row}</g>
      {/* under the glass the same digits, made bigger */}
      <g clipPath={`url(#${clip})`}>
        <circle cx="226" cy="150" r="50" fill={PAPER} />
        <g transform="translate(226 150) scale(1.7) translate(-226 -150)">{row}</g>
      </g>
      <circle cx="226" cy="150" r="50" {...line} strokeWidth={4} />
      <path d="M262 186 L318 242" {...line} strokeWidth={11} />
      <path d="M196 124 Q 204 112 218 110" {...line} strokeWidth={2.5} />
    </>
  );
}

export default function ProjectArt({ slug, className }: { slug: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const ink = `ink-${id}`;
  let art = null;
  if (slug === "llm-playground") art = <Playground />;
  else if (slug === "llm-pipeline-explorer") art = <Pipeline />;
  else if (slug === "bounce-back") art = <Bounce />;
  else if (slug === "particle-portfolio") art = <Particles />;
  else if (slug === "pocket") art = <Pocket />;
  else if (slug === "digital-detective") art = <Detective clip={`lens-${id}`} />;

  return (
    <svg className={className} viewBox="0 0 400 300" aria-hidden="true" style={{ display: "block", width: "100%", height: "auto" }}>
      <defs>
        {/* makes every line slightly uneven, like real ballpoint ink */}
        <filter id={ink} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>
      <g filter={`url(#${ink})`}>{art}</g>
    </svg>
  );
}
