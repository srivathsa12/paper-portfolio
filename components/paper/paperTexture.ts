// ------------------------------------------------------------
// THE PRINTED SHEET
// Draws graph paper onto a canvas, and (optionally) prints your
// name on it like a designed poster. Every line of text sits
// exactly on a grid line, so the type and the paper agree.
// ------------------------------------------------------------

import { wake } from "@/lib/wake";
import * as THREE from "three";
import { SHEET_W, SHEET_H } from "@/lib/fold";

export type Print = {
  note: string; // small handwritten note at the top, in blue pen
  name: string; // your name, printed big (one word per line)
  line: string; // one short sentence under the name
  cornerTop: string; // tiny printed label, top right
  cornerBottom: string; // tiny printed label, bottom left
  hint: string; // handwritten, bottom right
};

const W = 2048;
const H = Math.round(W * (SHEET_H / SHEET_W));
const SQ = W / 40; // one grid square, in pixels (40 squares across)

const INK = "#15161a";
const INK_2 = "#4a4c54";
const INK_3 = "#7d7f87";
const PEN = "#2445db";

export function fonts() {
  const css = getComputedStyle(document.documentElement);
  return {
    sans: css.getPropertyValue("--font-sans-face").trim() || "Helvetica Neue, Arial, sans-serif",
    pen: css.getPropertyValue("--font-pen-face").trim() || "cursive",
  };
}

// A tiny repeatable random number generator, so the paper looks the same every time.
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// The ruled area: a bare margin of about two squares all round, like a real pad.
const COL0 = 2;
const COL1 = 38;
const ROW1 = Math.floor(H / SQ) - 2;

// The blank graph paper, drawn once and shared by the front and the back.
let blank: HTMLCanvasElement | null = null;
function graphPaper() {
  if (blank) return blank;
  blank = document.createElement("canvas");
  blank.width = W;
  blank.height = H;
  const g = blank.getContext("2d")!;
  const rand = seeded(11);
  g.fillStyle = "#fcfbf7";
  g.fillRect(0, 0, W, H);

  // held to the light, paper is cloudy: a tiny random picture, blown up soft
  const cloud = document.createElement("canvas");
  cloud.width = 24;
  cloud.height = 34;
  const cg = cloud.getContext("2d")!;
  for (let i = 0; i < 24 * 34; i++) {
    cg.fillStyle = `rgba(110,100,80,${rand() * 0.035})`;
    cg.fillRect(i % 24, Math.floor(i / 24), 1, 1);
  }
  g.imageSmoothingQuality = "high";
  g.drawImage(cloud, 0, 0, W, H);

  // the ruling, printed a square at a time: the ink is never quite even
  const rule = (major: boolean) => {
    const thick = major ? 3.4 : 1.8;
    const ink = major ? 0.4 : 0.2;
    const seg = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = `rgba(48,92,190,${(ink * (0.72 + rand() * 0.4)).toFixed(3)})`;
      g.fillRect(x, y, w, h);
    };
    for (let i = COL0; i <= COL1; i++) {
      if ((i % 5 === 0 || i === COL0 || i === COL1) !== major) continue;
      for (let j = COL0; j < ROW1; j++) seg(i * SQ - thick / 2, j * SQ, thick, SQ);
    }
    for (let j = COL0; j <= ROW1; j++) {
      if ((j % 5 === 0 || j === COL0 || j === ROW1) !== major) continue;
      for (let i = COL0; i < COL1; i++) seg(i * SQ, j * SQ - thick / 2, SQ, thick);
    }
  };
  rule(false);
  rule(true);

  // fibres over the ink: mostly pale ones that break the lines, a few brown ones
  g.lineCap = "round";
  for (let i = 0; i < 5200; i++) {
    const pale = rand() > 0.15;
    g.strokeStyle = pale ? `rgba(252,251,247,${0.25 + rand() * 0.45})` : `rgba(112,100,80,${0.03 + rand() * 0.06})`;
    g.lineWidth = 1 + rand() * 1.4;
    const x = rand() * W;
    const y = rand() * H;
    const turn = rand() * Math.PI * 2;
    const long = 8 + rand() * 26;
    const bend = (rand() - 0.5) * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(turn) * long * 0.5,
      y + Math.sin(turn) * long * 0.5,
      x + Math.cos(turn + bend) * long,
      y + Math.sin(turn + bend) * long,
    );
    g.stroke();
  }
  return blank;
}

// Draws text with tighter letter spacing while keeping the font's own kerning.
function tracked(g: CanvasRenderingContext2D, text: string, x: number, y: number, tracking: number) {
  for (let i = 0; i < text.length; i++) {
    const before = g.measureText(text.slice(0, i)).width;
    g.fillText(text[i], x + before + tracking * i, y);
  }
  return g.measureText(text).width + tracking * (text.length - 1);
}

// A hand-drawn ballpoint underline: slightly wavy, thicker in the middle.
function penSwoosh(g: CanvasRenderingContext2D, x0: number, x1: number, y: number) {
  const rand = seeded(5);
  g.strokeStyle = PEN;
  g.lineCap = "round";
  for (let pass = 0; pass < 2; pass++) {
    g.lineWidth = pass === 0 ? 9 : 5;
    g.globalAlpha = pass === 0 ? 0.92 : 0.55;
    g.beginPath();
    const dy = pass * 14;
    g.moveTo(x0, y + 6 + dy);
    g.bezierCurveTo(
      x0 + (x1 - x0) * 0.3,
      y - 10 + dy + rand() * 6,
      x0 + (x1 - x0) * 0.7,
      y + 16 + dy,
      x1,
      y - 6 + dy * 0.6,
    );
    g.stroke();
  }
  g.globalAlpha = 1;
}

// A small hand-drawn arrow pointing down.
function penArrow(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.strokeStyle = PEN;
  g.lineWidth = 6;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x, y);
  g.bezierCurveTo(x + size * 0.18, y + size * 0.35, x - size * 0.1, y + size * 0.65, x + size * 0.04, y + size);
  g.stroke();
  g.beginPath();
  g.moveTo(x - size * 0.26, y + size * 0.72);
  g.lineTo(x + size * 0.04, y + size);
  g.lineTo(x + size * 0.3, y + size * 0.7);
  g.stroke();
}

// A little paper plane doodle, nose pointing up and to the right.
function penPlane(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.strokeStyle = PEN;
  g.lineWidth = 6;
  g.lineJoin = "round";
  g.lineCap = "round";
  const nose = [x + s, y - s * 0.55];
  const top = [x - s * 0.05, y - s * 0.22];
  const mid = [x + s * 0.28, y + s * 0.02];
  const bottom = [x + s * 0.18, y + s * 0.42];
  g.beginPath();
  g.moveTo(nose[0], nose[1]);
  g.lineTo(top[0], top[1]);
  g.lineTo(mid[0], mid[1]);
  g.lineTo(bottom[0], bottom[1]);
  g.closePath();
  g.stroke();
  g.beginPath();
  g.moveTo(nose[0], nose[1]);
  g.lineTo(mid[0], mid[1]);
  g.stroke();
}

// The dashed path the doodled plane has flown along.
function penFlightPath(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  g.strokeStyle = PEN;
  g.lineWidth = 5;
  g.lineCap = "round";
  g.setLineDash([2, 26]);
  g.beginPath();
  g.moveTo(x0, y0);
  g.bezierCurveTo(x0 + (x1 - x0) * 0.25, y0 - (y0 - y1) * 1.6, x0 + (x1 - x0) * 0.55, y0 + (y0 - y1) * 0.9, x1, y1);
  g.stroke();
  g.setLineDash([]);
}

function drawPrint(g: CanvasRenderingContext2D, p: Print) {
  const { sans, pen } = fonts();
  const left = SQ * 4;
  const right = W - SQ * 4;
  const rows = H / SQ;
  g.textBaseline = "alphabetic";

  // top: handwritten note (left) and tiny printed label (right)
  g.fillStyle = PEN;
  g.font = `400 ${SQ * 2.1}px ${pen}`;
  g.fillText(p.note, left, SQ * 9);

  g.fillStyle = INK_3;
  g.font = `500 ${SQ * 1.0}px ${sans}`;
  g.textAlign = "right";
  g.fillText(p.cornerTop, right, SQ * 5);
  g.textAlign = "left";

  // the name: as big as the sheet allows, one word per line
  const words = p.name.split(" ");
  let size = SQ * 7.4;
  g.font = `640 ${size}px ${sans}`;
  const tracking = () => -size * 0.045;
  const widest = () =>
    Math.max(...words.map((w) => g.measureText(w).width + tracking() * (w.length - 1)));
  while (widest() > right - left + SQ * 0.4 && size > SQ * 3) {
    size -= SQ * 0.1;
    g.font = `640 ${size}px ${sans}`;
  }
  const lineGap = Math.round((size * 0.9) / SQ); // in whole squares, so baselines land on grid lines
  let baseline = 16;
  let lastWidth = 0;
  g.fillStyle = INK;
  words.forEach((word, i) => {
    baseline = 16 + i * lineGap;
    lastWidth = tracked(g, word, left - size * 0.04, baseline * SQ, tracking());
  });

  // blue pen underline under the last word
  penSwoosh(g, left, left + lastWidth * 0.96, (baseline + 1.3) * SQ);

  // one short sentence, wrapped to the grid
  g.fillStyle = INK_2;
  g.font = `450 ${SQ * 1.45}px ${sans}`;
  const maxW = SQ * 24;
  const lines: string[] = [];
  let current = "";
  for (const word of p.line.split(" ")) {
    const test = current ? `${current} ${word}` : word;
    if (g.measureText(test).width > maxW && current) {
      lines.push(current);
      current = word;
    } else current = test;
  }
  if (current) lines.push(current);
  lines.forEach((l, i) => tracked(g, l, left, (baseline + 5 + i * 2) * SQ, -SQ * 0.02));

  // bottom: tiny printed label (left) and handwritten hint with an arrow (right)
  const bottom = Math.floor(rows) - 5;

  // in the open space: a doodled plane and the loop it flew
  const pathY = (bottom - 10) * SQ;
  penFlightPath(g, left + SQ * 1, pathY + SQ * 2, right - SQ * 7.2, pathY - SQ * 4.2);
  penPlane(g, right - SQ * 7, pathY - SQ * 4.6, SQ * 3.4);
  g.fillStyle = INK_3;
  g.font = `500 ${SQ * 1.0}px ${sans}`;
  g.fillText(p.cornerBottom, left, bottom * SQ);

  g.fillStyle = PEN;
  g.font = `400 ${SQ * 1.8}px ${pen}`;
  const hintW = g.measureText(p.hint).width;
  g.fillText(p.hint, right - hintW - SQ * 1.6, bottom * SQ);
  penArrow(g, right - SQ * 0.8, (bottom - 2.2) * SQ, SQ * 2.6);
}

// Loads the two web fonts before drawing, so the canvas never uses a fallback.
export async function fontsReady() {
  if (!document.fonts) return;
  const { sans, pen } = fonts();
  await Promise.all([
    document.fonts.load(`640 100px ${sans}`),
    document.fonts.load(`450 100px ${sans}`),
    document.fonts.load(`400 100px ${pen}`),
  ]).catch(() => undefined);
}

export function makePaperTexture(print?: Print, maxAnisotropy = 8) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  g.drawImage(graphPaper(), 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (print) {
    fontsReady().then(() => {
      g.drawImage(graphPaper(), 0, 0);
      drawPrint(g, print);
      tex.needsUpdate = true;
      wake();
    });
  }
  return tex;
}
