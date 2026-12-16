// ------------------------------------------------------------
// PAPER FOLDING MATH
// The sheet is a grid of points. A fold is a straight crease line.
// Every point on one side of the crease swings around the crease,
// like a door on a hinge. Points very close to the crease swing a
// little less, so the fold looks soft and round like real paper.
//
// Folds happen in "stages", one after another. A stage only starts
// when the stage before it is fully folded, so each stage can be
// described on the flat (already folded) paper.
// ------------------------------------------------------------

export const SHEET_W = 2; // width of the sheet
export const SHEET_H = 2 * Math.SQRT2; // A4 shape: height = width × 1.414
const HALF_W = SHEET_W / 2;
const HALF_H = SHEET_H / 2;

// One crease.
//   a     : a point on the crease line (x, y)
//   b     : another point on the crease line
//   side  : which side moves: +1 = left of the line a→b, -1 = right
//   angle : how far it swings when the stage is done (Math.PI = folded flat)
//   up    : +1 swings towards the viewer, -1 away from the viewer
//   layer : "top" or "bottom" limits the crease to one layer (used for the wings)
export type Crease = {
  a: [number, number];
  b: [number, number];
  side: 1 | -1;
  angle: number;
  up: 1 | -1;
  layer?: "top" | "bottom";
};

export type Stage = { name: string; creases: Crease[] };

// Where the wing crease sits, measured from the spine of the plane.
const WING = -0.24; // the paper ends up on the left of the spine (x < 0)
// Where the second folds meet the edge (a 22.5 degree line from the nose).
const LOW = HALF_H - HALF_W / Math.tan(Math.PI / 8);

// The classic paper plane, as 4 stages.
export const PLANE: Stage[] = [
  {
    name: "Top corners to the middle",
    creases: [
      { a: [0, HALF_H], b: [-HALF_W, HALF_H - HALF_W], side: -1, angle: Math.PI, up: 1 },
      { a: [0, HALF_H], b: [HALF_W, HALF_H - HALF_W], side: 1, angle: Math.PI, up: 1 },
    ],
  },
  {
    name: "Edges to the middle again",
    creases: [
      { a: [0, HALF_H], b: [-HALF_W, LOW], side: -1, angle: Math.PI, up: 1 },
      { a: [0, HALF_H], b: [HALF_W, LOW], side: 1, angle: Math.PI, up: 1 },
    ],
  },
  {
    name: "Fold in half",
    creases: [{ a: [0, HALF_H], b: [0, -HALF_H], side: 1, angle: Math.PI, up: -1 }],
  },
  {
    name: "Wings down",
    creases: [
      { a: [WING, HALF_H], b: [WING, -HALF_H], side: -1, angle: Math.PI / 2, up: 1, layer: "top" },
      { a: [WING, HALF_H], b: [WING, -HALF_H], side: -1, angle: Math.PI / 2, up: -1, layer: "bottom" },
    ],
  },
];

const BEND = 0.065; // how round the crease is (bigger = softer)
const LIFT = 0.004; // tiny gap so stacked layers never flicker

// Signed distance from point (x, y) to the line a→b.
// Positive = left of the line, negative = right.
function sideOf(c: Crease, x: number, y: number) {
  const dx = c.b[0] - c.a[0];
  const dy = c.b[1] - c.a[1];
  const len = Math.hypot(dx, dy);
  return (dx * (y - c.a[1]) - dy * (x - c.a[0])) / len;
}

// Swing one point around a crease by angle `turn` (0 = not folded).
// p is [x, y, z] and is changed in place.
function swing(c: Crease, p: number[], turn: number, stageIndex: number) {
  const dx = c.b[0] - c.a[0];
  const dy = c.b[1] - c.a[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len; // direction along the crease
  const uy = dy / len;

  const rx = p[0] - c.a[0];
  const ry = p[1] - c.a[1];
  const along = rx * ux + ry * uy; // how far along the crease
  const nx = rx - along * ux; // the part pointing away from the crease
  const ny = ry - along * uy;
  const d = Math.hypot(nx, ny); // distance from the crease
  if (d < 1e-6) return;

  // Soft crease: points near the line turn less.
  const soft = Math.min(1, d / BEND);
  const t = turn * (soft * soft * (3 - 2 * soft));

  const cos = Math.cos(t);
  const sin = Math.sin(t) * c.up;
  const h = p[2]; // height above the paper (from earlier folds)

  // Rotate (distance, height) in the plane that stands on the crease.
  const newD = d * cos - h * sin;
  const newH = d * sin + h * cos;

  p[0] = c.a[0] + along * ux + (nx / d) * newD;
  p[1] = c.a[1] + along * uy + (ny / d) * newD;
  p[2] = newH + c.up * LIFT * (stageIndex + 1) * (turn / Math.PI);
}

// For every point, decide once which crease (if any) moves it in each stage.
// We do this on the flat paper after each finished stage.
export function planFolds(stages: Stage[], flatXY: Float32Array) {
  const count = flatXY.length / 2;
  const moves: Int8Array[] = stages.map(() => new Int8Array(count).fill(-1));
  const p = [0, 0, 0];

  for (let i = 0; i < count; i++) {
    p[0] = flatXY[i * 2];
    p[1] = flatXY[i * 2 + 1];
    p[2] = 0;
    const isTop = flatXY[i * 2] <= 0; // the left half stays in front after folding in half

    for (let s = 0; s < stages.length; s++) {
      const stage = stages[s];
      for (let k = 0; k < stage.creases.length; k++) {
        const c = stage.creases[k];
        if (c.layer === "top" && !isTop) continue;
        if (c.layer === "bottom" && isTop) continue;
        if (sideOf(c, p[0], p[1]) * c.side > 0) {
          moves[s][i] = k;
          break;
        }
      }
      // finish this stage so the next stage sees the folded paper
      const k = moves[s][i];
      if (k >= 0) swing(stage.creases[k], p, stage.creases[k].angle, s);
    }
  }
  return moves;
}

// Fill `out` (x, y, z per point) with the paper folded to `progress`.
// progress goes from 0 (flat) to stages.length (all stages done).
export function foldPaper(
  stages: Stage[],
  moves: Int8Array[],
  flatXY: Float32Array,
  progress: number,
  out: Float32Array,
) {
  const count = flatXY.length / 2;
  const p = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    p[0] = flatXY[i * 2];
    p[1] = flatXY[i * 2 + 1];
    p[2] = 0;
    for (let s = 0; s < stages.length; s++) {
      const amount = Math.min(1, Math.max(0, progress - s)); // 0..1 for this stage
      if (amount <= 0) break;
      const k = moves[s][i];
      if (k >= 0) {
        const c = stages[s].creases[k];
        swing(c, p, c.angle * amount, s);
      }
    }
    out[i * 3] = p[0];
    out[i * 3 + 1] = p[1];
    out[i * 3 + 2] = p[2];
  }
}
