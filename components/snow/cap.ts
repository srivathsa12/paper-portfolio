// A ridge of snow lying along the top edge of something on the page: a sheet, a
// card, a button. It's a row of heights, one every few pixels. The mouse knocks it
// down, flakes that land build it up, and steep bits slide until they're gentle.
// It's a small picture inside the thing it lies on, so it tilts and moves with it
// for free, and it's only redrawn when its shape changes.

const STEP = 4; // pixels between heights
const LIP = 10; // how far the picture reaches down over the edge
const ROOM = 16; // space left above the deepest snow

export class Cap {
  h: Float32Array = new Float32Array(0); // height now
  private full: Float32Array = new Float32Array(0); // height when nobody has touched it
  private lip: Float32Array = new Float32Array(0);
  private g: CanvasRenderingContext2D;
  private dpr = 1;
  private seed: number;
  w = 0;
  tall = 0;
  angle = 0;
  cx = 0;
  cy = 0;
  dirty = true;
  seen = false;

  constructor(
    readonly el: HTMLCanvasElement,
    readonly depth: number,
    readonly floor: boolean, // lies on the bottom of the page instead of on an edge
  ) {
    this.g = el.getContext("2d")!;
    this.seed = Math.random() * 1000;
    this.fit();
  }

  // the line it lies on, measured from the top of the picture
  get edge() {
    return this.tall - (this.floor ? 0 : LIP);
  }

  fit() {
    const w = this.el.clientWidth;
    const tall = this.depth + ROOM + (this.floor ? 0 : LIP);
    if (!w || (w === this.w && tall === this.tall)) return;
    this.w = w;
    this.tall = tall;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.el.width = Math.round(w * this.dpr);
    this.el.height = Math.round(tall * this.dpr);
    const n = Math.ceil(w / STEP) + 1;
    this.full = new Float32Array(n);
    this.lip = new Float32Array(n);
    const s = this.seed;
    for (let i = 0; i < n; i++) {
      const x = i * STEP;
      const end = this.floor ? 1 : Math.min(1, Math.min(x - 1, w - x - 1) / Math.min(46, w * 0.22));
      const round = end <= 0 ? 0 : Math.sqrt(1 - (1 - end) ** 2); // rounded off at both ends
      const lumps = 0.74 + 0.15 * Math.sin(x / 47 + s) + 0.09 * Math.sin(x / 19 + s * 2) + 0.06 * Math.sin(x / 140 + s * 3);
      this.full[i] = this.depth * round * lumps;
      this.lip[i] = round * Math.max(0, 3.4 + 2.6 * Math.sin(x / 31 + s * 4) + 1.6 * Math.sin(x / 13 + s));
    }
    this.h = this.full.slice();
    this.dirty = true;
  }

  // where it is on screen, and how it's turned
  place() {
    const b = this.el.getBoundingClientRect();
    this.cx = b.left + b.width / 2;
    this.cy = b.top + b.height / 2;
  }
  turn() {
    let a = 0;
    for (let e: HTMLElement | null = this.el.parentElement; e && e !== document.body; e = e.parentElement) {
      const t = getComputedStyle(e).transform;
      if (t === "none") continue;
      const m = new DOMMatrixReadOnly(t);
      a += Math.atan2(m.b, m.a);
    }
    this.angle = a;
  }

  // a point on screen, in this picture's own pixels
  local(x: number, y: number) {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const dx = x - this.cx;
    const dy = y - this.cy;
    return { x: dx * c + dy * s + this.w / 2, y: -dx * s + dy * c + this.tall / 2 };
  }
  screen(x: number, y: number) {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const dx = x - this.w / 2;
    const dy = y - this.tall / 2;
    return { x: dx * c - dy * s + this.cx, y: dx * s + dy * c + this.cy };
  }
  heightAt(x: number) {
    return this.h[Math.round(x / STEP)] ?? 0;
  }

  // knock it down around x; says how much came off
  sweep(x: number, r: number, push: number) {
    const from = Math.max(0, Math.floor((x - r) / STEP));
    const to = Math.min(this.h.length - 1, Math.ceil((x + r) / STEP));
    let off = 0;
    for (let i = from; i <= to; i++) {
      const near = 1 - Math.abs(i * STEP - x) / r;
      if (near <= 0) continue;
      const take = this.h[i] * Math.min(1, near * 1.7);
      this.h[i] -= take;
      off += take;
    }
    if (off < 1) return 0;
    // some of it piles up ahead of the hand
    const at = Math.round((x + Math.sign(push || 1) * (r + 6)) / STEP);
    for (let k = -3; k <= 3; k++) if (this.h[at + k] !== undefined && this.full[at + k] > 2) this.h[at + k] = Math.min(this.depth * 1.3, this.h[at + k] + off * 0.035 * (4 - Math.abs(k)));
    this.dirty = true;
    return off;
  }

  // a flake lands
  land(x: number, size: number) {
    const at = Math.round(x / STEP);
    for (let k = -2; k <= 2; k++) {
      const i = at + k;
      if (this.full[i] > 1) this.h[i] = Math.min(this.full[i] * 1.18, this.h[i] + size * (0.5 - Math.abs(k) * 0.14));
    }
    this.dirty = true;
  }

  // steep snow slides, and what was swept slowly comes back
  settle(dt: number, snowing: boolean) {
    const h = this.h;
    const max = STEP * 1.05;
    let moved = 0;
    for (let i = 1; i < h.length; i++) {
      const d = h[i] - h[i - 1];
      if (Math.abs(d) > max) {
        const go = (Math.abs(d) - max) * 0.3 * Math.sign(d);
        h[i] -= go;
        h[i - 1] += go;
        moved += Math.abs(go);
      }
    }
    if (snowing)
      for (let i = 0; i < h.length; i++)
        if (h[i] < this.full[i] - 0.3) {
          h[i] += Math.min(this.full[i] - h[i], dt * this.depth * 0.035);
          moved += 0.02;
        }
    if (moved > 0.05) this.dirty = true;
  }

  draw() {
    this.dirty = false;
    const { g, h, lip, w, tall, dpr, edge } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, tall);
    const n = h.length;
    // each run of snow is its own shape
    for (let i = 0; i < n; ) {
      if (h[i] < 0.6) {
        i++;
        continue;
      }
      const a = i;
      while (i < n && h[i] >= 0.6) i++;
      const b = i - 1;
      if (b - a < 1) continue;
      const top = new Path2D();
      top.moveTo(a * STEP, edge - h[a] * 0.3);
      for (let k = a; k < b; k++) {
        const mx = (k + 0.5) * STEP;
        top.quadraticCurveTo(k * STEP, edge - h[k], mx, edge - (h[k] + h[k + 1]) / 2);
      }
      top.lineTo(b * STEP, edge - h[b] * 0.3);
      const body = new Path2D(top);
      if (this.floor) {
        body.lineTo(b * STEP, tall);
        body.lineTo(a * STEP, tall);
      } else
        for (let k = b; k > a; k--) {
          const hang = (j: number) => edge + Math.min(lip[j], h[j] * 0.55);
          body.quadraticCurveTo(k * STEP, hang(k), (k - 0.5) * STEP, (hang(k) + hang(k - 1)) / 2);
        }
      body.closePath();
      // its shadow on what it lies on
      g.save();
      g.shadowColor = "rgba(34,46,92,.34)";
      g.shadowBlur = 5 * dpr;
      g.shadowOffsetY = 2.5 * dpr;
      g.fillStyle = "#dbe5f8";
      g.fill(body);
      g.restore();
      // round and white on top, blue in its own shade below
      const deep = this.depth * 1.1;
      const f = g.createLinearGradient(0, edge - deep, 0, this.floor ? tall : edge + 6);
      f.addColorStop(0, "#ffffff");
      f.addColorStop(this.floor ? 0.5 : 0.62, "#f6f9ff");
      f.addColorStop(1, "#c6d4f0");
      g.fillStyle = f;
      g.fill(body);
      g.strokeStyle = "rgba(84,110,176,.34)";
      g.lineWidth = 0.9;
      g.stroke(top);
      g.save();
      g.clip(body);
      g.strokeStyle = "rgba(255,255,255,.95)";
      g.lineWidth = 2.6;
      g.translate(0, 1.9);
      g.stroke(top);
      g.restore();
    }
  }
}
