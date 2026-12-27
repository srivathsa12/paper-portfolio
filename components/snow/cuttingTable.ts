// The cutting mat in the snowflake dialog: draws the folded paper, follows your
// scissors, drops the scraps, and opens the sheet fold by fold.

import { FoldedPaper, drawOpening, flakePicture, openings, randomCut, type CutResult, type Opening, type Pt } from "@/lib/snowflake";

const OPEN_TIME = [0.55, 0.7, 0.8]; // seconds for each fold
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// the finished snowflake, drawn once large and once small so both stay crisp
export type Flake = { big: HTMLCanvasElement; small: HTMLCanvasElement };
type Told = { cuts?: number; note?: CutResult; opened?: Flake };

export function cuttingTable(view: HTMLCanvasElement, tell: (t: Told) => void) {
  const g = view.getContext("2d")!;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let S = 440; // the drawing is square; this is its width on screen
  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    S = view.clientWidth || 440;
    view.width = view.height = Math.round(S * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  let paper = new FoldedPaper();
  let cuts = 0;
  let line: Pt[] = [];
  let scraps: { c: HTMLCanvasElement; at: number; dir: number }[] = [];
  let open: { steps: Opening[]; whole: HTMLCanvasElement; ruled: HTMLCanvasElement; at: number } | null = null;
  let raf = 0;

  // where the closed corner sits, and how big one unit is, folded and open
  const closed = () => ({ x: S * 0.5, y: S * 0.95, r: S * 0.93 });
  const flat = () => ({ x: S * 0.5, y: S * 0.5, r: S * 0.475 });

  function draw() {
    const now = performance.now();
    g.clearRect(0, 0, S, S);
    const c = closed();
    let more = false;

    if (open) {
      let t = still ? 99 : (now - open.at) / 1000;
      const total = OPEN_TIME.reduce((a, b) => a + b, 0);
      const go = ease(Math.min(1, t / total));
      const f = flat();
      g.save();
      g.translate(mix(c.x, f.x, go), mix(c.y, f.y, go));
      const r = mix(c.r, f.r, go);
      const step = OPEN_TIME.findIndex((d) => (t < d ? true : ((t -= d), false)));
      if (step >= 0) drawOpening(g, open.steps[step], ease(t / OPEN_TIME[step]), r);
      else {
        // flat: the ruling comes up as the light falls across it
        g.drawImage(open.whole, -r, -r, r * 2, r * 2);
        g.globalAlpha = Math.min(1, t / 0.5);
        g.drawImage(open.ruled, -r, -r, r * 2, r * 2);
      }
      g.restore();
      more = step >= 0 || t < 0.5;
    } else {
      g.save();
      g.translate(c.x, c.y);
      // the layers under the top one show as a thin stack
      g.globalAlpha = 0.55;
      for (const o of [4, 2]) {
        g.save();
        g.translate(o, o * 0.4);
        paper.draw(g, c.r);
        g.restore();
      }
      g.globalAlpha = 1;
      paper.draw(g, c.r);
      g.restore();

      scraps = scraps.filter((s) => now - s.at < 900);
      for (const s of scraps) {
        const t = (now - s.at) / 1000;
        g.save();
        g.globalAlpha = Math.max(0, 1 - t / 0.9);
        g.translate(c.x + s.dir * t * 60, c.y + t * t * 520);
        g.rotate(s.dir * t * 0.35);
        paper.draw(g, c.r, s.c);
        g.restore();
        more = true;
      }

      if (line.length > 1) {
        g.save();
        g.translate(c.x, c.y);
        g.beginPath();
        line.forEach((p, i) => (i ? g.lineTo(p.x * c.r, -p.y * c.r) : g.moveTo(p.x * c.r, -p.y * c.r)));
        g.lineWidth = 2.2;
        g.lineCap = g.lineJoin = "round";
        g.strokeStyle = "#2445db";
        g.stroke();
        g.restore();
      }
    }
    if (more) request();
  }
  function request() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  }

  const snip = (l: Pt[]) => {
    const { result, scrap } = paper.cut(l);
    if (scrap) {
      cuts++;
      const mid = l.reduce((a, p) => a + p.x, 0);
      if (!still) scraps.push({ c: scrap, at: performance.now(), dir: mid < 0 ? -1 : 1 });
    }
    return result;
  };

  // ----- the scissors -----
  const at = (e: PointerEvent): Pt => {
    const b = view.getBoundingClientRect();
    const c = closed();
    return { x: (e.clientX - b.left - c.x) / c.r, y: (c.y - (e.clientY - b.top)) / c.r };
  };
  let cutting = false;
  const down = (e: PointerEvent) => {
    if (open || e.button !== 0) return;
    cutting = true;
    line = [at(e)];
    view.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const move = (e: PointerEvent) => {
    if (!cutting) return;
    for (const m of e.getCoalescedEvents?.() ?? [e]) {
      const p = at(m);
      const last = line[line.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) > 0.006) line.push(p);
    }
    request();
  };
  const up = () => {
    if (!cutting) return;
    cutting = false;
    const l = line;
    line = [];
    const note = snip(l);
    request();
    tell({ cuts, note });
  };
  const drop = () => {
    cutting = false;
    line = [];
    request();
  };
  view.addEventListener("pointerdown", down);
  view.addEventListener("pointermove", move);
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", drop);
  window.addEventListener("resize", fit);
  fit();

  return {
    // one snip, chosen for you: the way in without a mouse
    snipOne() {
      if (open) return;
      for (let i = 0; i < 12; i++) if (snip(randomCut()) === "cut") break;
      request();
      tell({ cuts, note: "cut" });
    },
    fresh() {
      paper = new FoldedPaper();
      cuts = 0;
      open = null;
      scraps = [];
      request();
      tell({ cuts });
    },
    unfold() {
      if (open) return;
      const o = openings(paper);
      scraps = [];
      open = { ...o, ruled: flakePicture(o.whole, 1000, false), at: performance.now() };
      request();
      tell({ opened: { big: flakePicture(o.whole, 240), small: flakePicture(o.whole, 84) } });
    },
    destroy() {
      cancelAnimationFrame(raf);
      view.removeEventListener("pointerdown", down);
      view.removeEventListener("pointermove", move);
      view.removeEventListener("pointerup", up);
      view.removeEventListener("pointercancel", drop);
      window.removeEventListener("resize", fit);
    },
  };
}
