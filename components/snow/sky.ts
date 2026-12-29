// The weather: a little snow falling over the whole window, on every page.
// - it settles on the top edges of the sheets, cards and notes (cap.ts) and
//   builds them up again where they've been swept
// - the mouse is a hand: it knocks the ridges down, draws in the powder on the
//   desk (ground.ts) and stirs the air
// - scrolling moves near flakes more than far ones, so the page has depth
//
// It's one loop drawing small ready-made pictures, never the page or the 3D. It
// draws fewer flakes if the computer is slow, and stops when nobody's there.

import { deskView } from "@/lib/deskView";
import type { Cap } from "./cap";
import { caps, desk } from "./store";

const REST = 75000; // ms without anyone moving before it stops snowing

type Flake = { x: number; y: number; z: number; sway: number; pace: number; turn: number; age: number; life: number; vx: number; vy: number; lands: boolean; star: boolean };
type Bit = { x: number; y: number; vx: number; vy: number; r: number; left: number; flat: boolean };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function paint(size: number, draw: (g: CanvasRenderingContext2D, r: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.translate(size / 2, size / 2);
  draw(g, size / 2);
  return c;
}
// white in the middle with a faint blue rim: it shows on white paper as well as at night
const softFlake = () =>
  paint(32, (g, r) => {
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, "rgba(255,255,255,1)");
    f.addColorStop(0.5, "rgba(253,254,255,.96)");
    f.addColorStop(0.7, "rgba(158,180,228,.62)");
    f.addColorStop(1, "rgba(120,146,210,0)");
    g.fillStyle = f;
    g.fillRect(-r, -r, r * 2, r * 2);
  });
// the few that fall close by are real six-armed ones
const starFlake = () =>
  paint(72, (g, r) => {
    g.lineCap = "round";
    const arms = () => {
      for (let i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -r * 0.8);
        for (const [at, long] of [[0.36, 0.2], [0.58, 0.16]]) {
          g.moveTo(-r * long, -r * (at + long * 0.7));
          g.lineTo(0, -r * at);
          g.lineTo(r * long, -r * (at + long * 0.7));
        }
        g.stroke();
      }
    };
    g.strokeStyle = "rgba(112,138,206,.6)";
    g.lineWidth = 5;
    arms();
    g.strokeStyle = "#fff";
    g.lineWidth = 2.4;
    arms();
  });

export class Sky {
  private g: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private flakes: Flake[] = [];
  private bits: Bit[] = [];
  private soft = softFlake();
  private star = starFlake();
  private raf = 0;
  private last = 0;
  private beat = 0;
  private late = 0;
  private share = 1; // how many of the flakes this computer can carry
  private moved = performance.now();
  private swept = 0;
  private scroll = window.scrollY;
  private hand = { x: -999, y: -999, px: -999, py: -999, vx: 0, vy: 0, fresh: false, press: false };
  private over = 0; // 1 while we're looking down on the desk
  private stop = new AbortController();

  // still: for people who asked for less motion. Nothing falls, but what lies
  // there can still be swept.
  constructor(
    private el: HTMLCanvasElement,
    private still: boolean,
  ) {
    this.g = el.getContext("2d")!;
    const on = { passive: true, signal: this.stop.signal };
    window.addEventListener("resize", () => this.fit(), on);
    window.addEventListener("scroll", () => this.wake(), on);
    window.addEventListener("keydown", () => this.wake(), on);
    window.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") this.hand.press = true;
      this.wake();
    }, on);
    window.addEventListener("pointermove", (e) => {
      const h = this.hand;
      if (h.x === -999) [h.px, h.py] = [e.clientX, e.clientY];
      h.x = e.clientX;
      h.y = e.clientY;
      h.fresh = true;
      this.wake();
    }, on);
    document.documentElement.addEventListener("pointerleave", () => {
      this.hand.x = this.hand.px = -999;
      desk.ground?.lift();
    }, on);
    this.fit();
    this.wake();
  }
  dispose() {
    this.stop.abort();
    cancelAnimationFrame(this.raf);
  }

  private wake() {
    this.moved = performance.now();
    if (this.raf) return;
    this.last = 0;
    this.scroll = window.scrollY;
    this.raf = requestAnimationFrame(this.frame);
  }

  private fit() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.share < 1 ? 1 : 1.5);
    this.el.width = Math.round(this.w * this.dpr);
    this.el.height = Math.round(this.h * this.dpr);
    const want = this.still ? 0 : Math.round(Math.min(130, Math.max(36, (this.w * this.h) / 11500)) * this.share);
    while (this.flakes.length < want) this.flakes.push(this.flake({} as Flake, true));
    this.flakes.length = want;
  }

  // a new flake; anywhere: the window is already full of them when you arrive
  private flake(f: Flake, anywhere: boolean) {
    const looking = this.over > 0.5;
    f.z = Math.random() ** 1.7; // most are far away and small
    f.x = rnd(-40, this.w + 40);
    f.y = anywhere || looking ? rnd(-20, this.h) : rnd(-60, -10);
    f.sway = rnd(0, 6.3);
    f.pace = rnd(0.7, 1.3);
    f.turn = rnd(0, 6.3);
    f.life = rnd(3.4, 6.5);
    f.age = anywhere ? rnd(0, f.life) : 0;
    f.vx = f.vy = 0;
    f.lands = Math.random() < 0.7;
    f.star = f.z > 0.95;
    return f;
  }

  private throwUp(x: number, y: number, n: number, vx: number, vy: number, flat = false) {
    if (this.still) return;
    for (let i = 0; i < n && this.bits.length < 150; i++) {
      const a = rnd(0, 6.3);
      const f = rnd(10, 90);
      this.bits.push({
        x: x + rnd(-6, 6),
        y: y + rnd(-4, 4),
        vx: vx * rnd(0.3, 1) + Math.cos(a) * f,
        vy: vy * rnd(0.3, 1) + Math.sin(a) * f - (flat ? 0 : rnd(20, 130)),
        r: rnd(0.9, 2.9),
        left: rnd(0.5, 1.1),
        flat,
      });
    }
  }

  private sweep(near: Cap[]) {
    const h = this.hand;
    const g = desk.ground;
    if (g?.open) {
      if (h.fresh) {
        const far = Math.hypot(h.x - h.px, h.y - h.py);
        g.draw(h.x, h.y);
        if (far > 6) this.throwUp(h.x, h.y, Math.min(2, Math.ceil(far / 30)), h.vx * 0.2, h.vy * 0.2, true);
      }
      if (h.press) {
        g.puff(h.x, h.y);
        this.throwUp(h.x, h.y, 34, 0, 0, true);
      }
      return;
    }
    g?.lift();
    if (!h.fresh) return;
    for (const c of near) {
      const a = c.local(h.px, h.py);
      const b = c.local(h.x, h.y);
      const steps = Math.min(24, 1 + Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 9));
      for (let i = 1; i <= steps; i++) {
        const x = a.x + ((b.x - a.x) * i) / steps;
        const y = a.y + ((b.y - a.y) * i) / steps;
        if (x < -10 || x > c.w + 10 || y < c.edge - c.heightAt(x) - 7 || y > c.edge + 11) continue;
        const off = c.sweep(x, 15, b.x - a.x);
        if (off < 4) continue;
        this.swept = performance.now();
        const at = c.screen(x, c.edge - 5);
        this.throwUp(at.x, at.y, Math.min(7, Math.ceil(off / 14)), h.vx * 0.3, Math.min(0, h.vy * 0.2) - 40);
      }
    }
  }

  private frame = (now: number) => {
    const { g, w, h, hand, dpr } = this;
    const gap = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    const dt = Math.min(gap, 1 / 25);
    this.beat++;

    // slower than 40 frames a second for a while: carry fewer flakes
    this.late = Math.max(0, this.late + (gap > 0.025 && gap < 0.3 ? 1 : -1.5));
    if (this.late > 40 && this.share > 0.4) {
      this.late = 0;
      this.share *= 0.65;
      this.fit();
    }

    const scrolled = window.scrollY - this.scroll;
    this.scroll = window.scrollY;
    const looking = !!desk.ground?.visible && deskView.p < 0.12;
    this.over += ((looking ? 1 : 0) - this.over) * (1 - Math.exp(-dt * 4));

    hand.vx += ((hand.fresh ? (hand.x - hand.px) / dt : 0) - hand.vx) * 0.3;
    hand.vy += ((hand.fresh ? (hand.y - hand.py) / dt : 0) - hand.vy) * 0.3;

    // where the ridges are right now (read together, before anything is changed)
    const near: Cap[] = [];
    for (const c of caps) {
      if (!c.seen) continue;
      c.place();
      if (c.cy < -80 || c.cy > h + 80) continue;
      if (this.beat % 15 === 0) c.turn();
      near.push(c);
    }
    this.sweep(near);
    // pick something up and its snow falls off
    for (const c of near) {
      if (!c.el.parentElement?.dataset.lifted) continue;
      const x = rnd(0, c.w);
      if (c.sweep(x, 22, 1) < 4) continue;
      const at = c.screen(x, c.edge);
      this.throwUp(at.x, at.y, 3, 0, 30);
      this.swept = now;
    }

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.el.width, this.el.height);

    // ----- falling -----
    const snowing = !this.still && now - this.moved < REST;
    // the wind comes and goes, in slow waves that don't repeat
    const wind = 16 * Math.sin(now / 5300) + 11 * Math.sin(now / 2170 + 1.3) + 9;
    let flying = 0;
    for (const f of this.flakes) {
      if (f.life < 0) {
        if (!snowing) continue;
        this.flake(f, false);
      }
      flying++;
      f.age += dt;
      f.sway += dt * f.pace * 1.5;
      f.turn += dt * f.pace * 0.5;
      // it's stirred by the hand moving through the air
      const dx = f.x - hand.x;
      const dy = f.y - hand.y;
      const d = dx * dx + dy * dy;
      if (d < 16900) {
        const push = (1 - d / 16900) * dt * 5 * (0.35 + f.z * 0.65);
        f.vx += hand.vx * push * 0.5;
        f.vy += hand.vy * push * 0.4;
      }
      const calm = Math.exp(-dt * 1.9);
      f.vx *= calm;
      f.vy *= calm;
      // from above, a flake hardly moves across the screen: it falls away from you
      const down = (24 + f.z * 58) * f.pace * (1 - this.over * 0.72);
      const before = f.y;
      f.x += (wind * (0.4 + f.z * 0.8) + Math.sin(f.sway) * (9 + f.z * 13) + f.vx) * dt;
      f.y += (down + Math.cos(f.sway * 0.7) * 5 + f.vy) * dt - (looking ? 0 : scrolled * (0.12 + f.z * 0.5));

      const k = f.age / f.life;
      if (this.over > 0.5 && k >= 1) {
        f.life = -1;
        continue;
      }
      if (f.lands && this.over < 0.5) {
        let down_ = false;
        for (const c of near) {
          if (Math.abs(f.y - c.cy) > c.w * 0.2 + 60 || Math.abs(f.x - c.cx) > c.w / 2 + 10) continue;
          const at = c.local(f.x, f.y);
          const top = c.edge - c.heightAt(at.x);
          if (at.x < 4 || at.x > c.w - 4 || at.y < top || at.y > top + 9 + (f.y - before)) continue;
          c.land(at.x, 1.6 + f.z * 3);
          down_ = true;
          break;
        }
        if (down_) {
          f.life = -1;
          continue;
        }
      }
      // round the window: out at one side, in at the other
      if (f.x < -50) f.x += w + 90;
      else if (f.x > w + 50) f.x -= w + 90;
      if (f.y > h + 20) {
        f.life = -1;
        continue;
      }
      if (f.y < -90) f.y += h + 90;

      const size = (f.star ? 8 + (f.z - 0.95) * 50 : 3.4 + f.z * 7) * (1 + this.over * (0.35 - Math.min(k, 1) * 0.7));
      const fade = Math.min(1, f.age * 1.6) * (0.62 + f.z * 0.38);
      g.globalAlpha = this.over > 0.05 ? fade * (1 - this.over * Math.max(0, k * 8 - 7)) : fade;
      if (f.star) {
        // it tumbles: turning, and tipping towards you and away
        const c = Math.cos(f.turn) * dpr;
        const s = Math.sin(f.turn) * dpr;
        const tip = 0.84 + 0.16 * Math.cos(f.sway * 0.8);
        g.setTransform(c * tip, s * tip, -s, c, f.x * dpr, f.y * dpr);
        g.drawImage(this.star, -size, -size, size * 2, size * 2);
      } else {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.drawImage(this.soft, f.x - size / 2, f.y - size / 2, size, size);
      }
    }

    // ----- powder thrown up by the hand -----
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.left -= dt;
      if (b.left <= 0) {
        this.bits[i] = this.bits[this.bits.length - 1];
        this.bits.pop();
        continue;
      }
      const slow = Math.exp(-dt * (b.flat ? 4.5 : 1.8));
      b.vx *= slow;
      b.vy = b.vy * slow + (b.flat ? 0 : 520 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt - (b.flat ? 0 : scrolled);
      g.globalAlpha = Math.min(1, b.left * 3);
      const d = b.r * 3;
      g.drawImage(this.soft, b.x - d / 2, b.y - d / 2, d, d);
    }

    // ----- what's lying there -----
    const lively = now - this.swept < 1200;
    if (lively || this.beat % 6 === 0)
      for (const c of near) {
        c.settle(lively ? dt : dt * 6, snowing);
        if (c.dirty) c.draw();
      }
    if (this.beat % 8 === 0 || hand.fresh || hand.press) desk.ground?.refresh(!!desk.ground.open && (hand.fresh || hand.press));

    hand.px = hand.x;
    hand.py = hand.y;
    hand.fresh = hand.press = false;
    this.raf = flying || this.bits.length || lively || (this.still && now - this.moved < 1500) ? requestAnimationFrame(this.frame) : 0;
  };
}

