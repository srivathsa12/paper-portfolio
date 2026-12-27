// A sheet of paper folded into twelve, and what scissors do to it.
//
// Folded, the sheet is a thin wedge (30 degrees). Cutting the wedge cuts all
// twelve layers, so unfolding it gives a six-pointed snowflake.
// Points on the paper use the sheet's own units: the closed corner (the middle of
// the snowflake) is 0,0, y goes up the wedge, and 1 is the length of its long side.

export type Pt = { x: number; y: number };
export type CutResult = "cut" | "nothing" | "apart" | "small";

const R = 900; // pixels for one unit: fine enough to stay sharp when it's shown large
const PAD = 6;
const HALF = Math.sin(Math.PI / 12);
const W = Math.ceil(R * HALF * 2) + PAD * 2;
const H = Math.ceil(R * Math.cos(Math.PI / 12)) + PAD * 2;
const AX = W / 2; // the closed corner, in pixels
const AY = H - PAD;
const SOLID = 110; // see-through values above this count as paper

// The two folded edges. (Canvas angles: y points down, so "up" is minus 90 degrees.)
const LEFT = (-105 * Math.PI) / 180;
const RIGHT = (-75 * Math.PI) / 180;
const LEG = Math.cos(Math.PI / 6); // the outer edge is square to the left side: that makes a hexagon

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d", { willReadFrequently: false })! };
}

export class FoldedPaper {
  private c: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private whole = 0;

  constructor() {
    const { c, g } = canvas(W, H);
    this.c = c;
    this.g = g;
    g.fillStyle = "#fff";
    // a hair wider than the wedge, so no gaps show between the layers when it's open
    const over = 2.5 / R;
    const l = LEFT - over * 4;
    const r = RIGHT + over * 4;
    g.beginPath();
    g.moveTo(AX - 2, AY + 2);
    g.lineTo(AX + Math.cos(l) * R * LEG, AY + Math.sin(l) * R * LEG);
    g.lineTo(AX + Math.cos(r) * R, AY + Math.sin(r) * R);
    g.lineTo(AX + 2, AY + 2);
    g.closePath();
    g.fill();
    const a = g.getImageData(0, 0, W, H).data;
    for (let i = 3; i < a.length; i += 4) if (a[i] > SOLID) this.whole++;
  }

  // Snip along a line. What comes loose is returned, so it can drop off the table.
  cut(line: Pt[]): { result: CutResult; scrap?: HTMLCanvasElement } {
    if (line.length < 2) return { result: "nothing" };
    const before = this.g.getImageData(0, 0, W, H);
    // first as a real cut; if that frees nothing, as an outline (a loop, or a notch that stops short)
    let slit = 0; // how much the blades themselves take away
    for (const closed of [false, true]) {
      this.snip(line, closed);
      const done = this.settle(before, slit);
      if (done.result !== "nothing") {
        if (done.result !== "cut") this.g.putImageData(before, 0, 0);
        return done;
      }
      slit = done.gone ?? 0;
      this.g.putImageData(before, 0, 0);
    }
    return { result: "nothing" };
  }

  private snip(line: Pt[], closed: boolean) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = 3;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    line.forEach((p, i) => (i ? g.lineTo(AX + p.x * R, AY - p.y * R) : g.moveTo(AX + p.x * R, AY - p.y * R)));
    if (closed) {
      g.closePath();
      g.fill();
    }
    g.stroke();
    g.restore();
  }

  // Keep the largest piece; everything else falls away.
  private settle(before: ImageData, slit: number): { result: CutResult; scrap?: HTMLCanvasElement; gone?: number } {
    const now = this.g.getImageData(0, 0, W, H);
    const a = now.data;
    const label = new Int32Array(W * H);
    const stack = new Int32Array(W * H);
    let pieces = 0;
    let best = 0;
    let bestSize = 0;
    let total = 0;
    for (let s = 0; s < label.length; s++) {
      if (label[s] || a[s * 4 + 3] <= SOLID) continue;
      pieces++;
      let n = 0;
      let size = 0;
      stack[n++] = s;
      label[s] = pieces;
      while (n) {
        const i = stack[--n];
        size++;
        const x = i % W;
        if (x > 0) n = push(i - 1, n);
        if (x < W - 1) n = push(i + 1, n);
        if (i >= W) n = push(i - W, n);
        if (i < W * (H - 1)) n = push(i + W, n);
      }
      total += size;
      if (size > bestSize) {
        bestSize = size;
        best = pieces;
      }
    }
    function push(j: number, n: number) {
      if (!label[j] && a[j * 4 + 3] > SOLID) {
        label[j] = pieces;
        stack[n++] = j;
      }
      return n;
    }

    const old = before.data;
    let was = 0;
    for (let i = 3; i < old.length; i += 4) if (old[i] > SOLID) was++;
    const gone = was - total; // cut away by the blades, or by filling in a loop
    if (total - bestSize + (slit ? gone - slit : 0) < 200) return { result: "nothing", gone }; // only a slit
    if (bestSize < this.whole * 0.14) return { result: "small" };
    // it only holds together if the piece still reaches both folds
    let l = false;
    let r = false;
    for (let i = 0; i < label.length; i++) {
      if (label[i] !== best) continue;
      const dx = (i % W) - AX;
      const dy = AY - Math.floor(i / W);
      const lean = dx / Math.max(1, dy);
      if (dy < 40 || lean < -HALF / 0.966 + 3 / dy) l = true;
      if (dy < 40 || lean > HALF / 0.966 - 3 / dy) r = true;
      if (l && r) break;
    }
    if (!l || !r) return { result: "apart" };

    const scrap = canvas(W, H);
    const loose = scrap.g.createImageData(W, H);
    for (let i = 0; i < label.length; i++) {
      const p = i * 4;
      const near =
        label[i] === best ||
        (a[p + 3] > 0 && (label[i - 1] === best || label[i + 1] === best || label[i - W] === best || label[i + W] === best));
      if (near) continue;
      loose.data[p] = loose.data[p + 1] = loose.data[p + 2] = 255;
      loose.data[p + 3] = old[p + 3];
      a[p + 3] = 0;
    }
    this.g.putImageData(now, 0, 0);
    scrap.g.putImageData(loose, 0, 0);
    return { result: "cut", scrap: scrap.c };
  }

  // Draw the wedge (or a scrap of it) with its closed corner at 0,0.
  draw(g: CanvasRenderingContext2D, r: number, picture: HTMLCanvasElement = this.c) {
    const k = r / R;
    g.drawImage(picture, -AX * k, -AY * k, W * k, H * k);
  }
}

// ---------- unfolding ----------
// Opened one fold at a time, the way your hands do it: 30 degrees to 60, to a
// half circle (two flaps), to the whole sheet. Each flap is the shape so far,
// turned over across its fold.
export type Opening = { shape: HTMLCanvasElement; dark: HTMLCanvasElement; folds: number[] };

const OPEN_R = 560;
const deg = Math.PI / 180;

function flip(g: CanvasRenderingContext2D, fold: number, k: number) {
  g.rotate(fold);
  g.scale(1, k);
  g.rotate(-fold);
}

function darken(c: HTMLCanvasElement) {
  const d = canvas(c.width, c.height);
  d.g.drawImage(c, 0, 0);
  d.g.globalCompositeOperation = "source-in";
  d.g.fillStyle = "#3a4a86";
  d.g.fillRect(0, 0, c.width, c.height);
  return d.c;
}

export function openings(paper: FoldedPaper): { steps: Opening[]; whole: HTMLCanvasElement } {
  const size = OPEN_R * 2;
  const first = canvas(size, size);
  first.g.translate(OPEN_R, OPEN_R);
  paper.draw(first.g, OPEN_R);
  let shape = first.c;
  const steps: Opening[] = [];
  for (const folds of [[-105 * deg], [-75 * deg, -135 * deg], [-15 * deg]]) {
    steps.push({ shape, dark: darken(shape), folds });
    const next = canvas(size, size);
    next.g.drawImage(shape, 0, 0);
    next.g.translate(OPEN_R, OPEN_R);
    for (const f of folds) {
      next.g.save();
      flip(next.g, f, -1);
      next.g.drawImage(shape, -OPEN_R, -OPEN_R);
      next.g.restore();
    }
    shape = next.c;
  }
  return { steps, whole: shape };
}

// one step of the unfolding; t runs from 0 (closed) to 1 (open)
export function drawOpening(g: CanvasRenderingContext2D, step: Opening, t: number, r: number) {
  const k = Math.cos(Math.PI * t);
  g.drawImage(step.shape, -r, -r, r * 2, r * 2);
  for (const f of step.folds) {
    g.save();
    flip(g, f, k || 0.001);
    g.drawImage(step.shape, -r, -r, r * 2, r * 2);
    g.globalAlpha = 0.06 + (1 - Math.abs(k)) * 0.34; // the flap is in shade as it stands up
    g.drawImage(step.dark, -r, -r, r * 2, r * 2);
    g.restore();
  }
}

// The opened snowflake as a picture: ruled like the site's graph paper, with a
// soft blue edge, so white paper still shows on a cream page.
export function flakePicture(whole: HTMLCanvasElement, px: number, edge = true): HTMLCanvasElement {
  const pad = edge ? Math.max(3, px * 0.05) : 0;
  const inner = px - pad * 2;
  const p = canvas(px, px);
  p.g.imageSmoothingQuality = "high";
  p.g.drawImage(whole, pad, pad, inner, inner);
  p.g.globalCompositeOperation = "source-atop";
  p.g.fillStyle = "#fffefb";
  p.g.fillRect(0, 0, px, px);
  const cell = inner / 26;
  if (cell >= 2.4) {
    for (let i = -13; i <= 13; i++) {
      p.g.fillStyle = i % 5 ? "rgba(58,96,176,.16)" : "rgba(58,96,176,.36)";
      const at = px / 2 + i * cell;
      const thick = Math.max(0.6, px / 420);
      p.g.fillRect(at, 0, thick, px);
      p.g.fillRect(0, at, px, thick);
    }
  }
  // the creases left by the folds
  p.g.strokeStyle = "rgba(40,55,110,.16)";
  p.g.lineWidth = Math.max(0.6, px / 380);
  p.g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = -15 * deg + i * 30 * deg;
    p.g.moveTo(px / 2 - Math.cos(a) * px, px / 2 - Math.sin(a) * px);
    p.g.lineTo(px / 2 + Math.cos(a) * px, px / 2 + Math.sin(a) * px);
  }
  p.g.stroke();
  if (!edge) return p.c;
  const out = canvas(px, px);
  out.g.shadowColor = "rgba(36,69,219,.8)";
  out.g.shadowBlur = Math.max(1.6, px / 110);
  out.g.drawImage(p.c, 0, 0);
  if (px < 140) out.g.drawImage(p.c, 0, 0); // small ones need a firmer line
  out.g.shadowColor = "rgba(30,34,60,.18)";
  out.g.shadowBlur = px / 40;
  out.g.shadowOffsetY = px / 45;
  out.g.globalCompositeOperation = "destination-over";
  out.g.drawImage(p.c, 0, 0);
  return out.c;
}

// ---------- ready-made cuts ----------
const EDGE = Math.tan(Math.PI / 12);

function notch(side: -1 | 1, y: number, tall: number, deep: number): Pt[] {
  const at = (h: number) => side * (EDGE * h + 0.06);
  const tip = side * EDGE * y - side * deep * EDGE * y * 2;
  return [
    { x: at(y + tall), y: y + tall },
    { x: tip, y: y + tall * 0.15 },
    { x: at(y - tall), y: y - tall },
  ];
}

// one snip the paper chooses for you
export function randomCut(rand: () => number = Math.random): Pt[] {
  const kind = rand();
  const side = rand() > 0.5 ? 1 : -1;
  if (kind < 0.68) return notch(side, 0.22 + rand() * 0.56, 0.045 + rand() * 0.06, 0.4 + rand() * 0.3);
  if (kind < 0.86) {
    // a V in the outer edge
    const x = -0.12 + rand() * 0.26;
    const w = 0.04 + rand() * 0.05;
    return [
      { x: x - w, y: 1.05 },
      { x, y: 0.66 + rand() * 0.14 },
      { x: x + w, y: 1.05 },
    ];
  }
  // a small diamond in the middle
  const y = 0.4 + rand() * 0.35;
  const w = 0.03 + rand() * 0.03;
  return [
    { x: 0, y: y + w * 1.7 },
    { x: w, y },
    { x: 0, y: y - w * 1.7 },
    { x: -w, y },
    { x: 0, y: y + w * 1.7 },
  ];
}
