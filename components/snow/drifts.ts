// The powder on the desk, seen from above, as one grey picture: white is thick.
// It lies thick at the outer edges and thins out towards the work in the middle.
// A finger through it leaves a clean line and pushes a little up on either side.
// Left alone, it snows over again within seconds.

import { DESK } from "@/lib/deskView";

const W = 1024;
const PX = W / DESK.w; // pixels for one unit
const H = Math.round(DESK.h * PX);
const FINGER = 0.3; // how wide a line it draws

function blank(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// the first snowfall: worked out small and stretched, since it's all soft
function firstSnow() {
  const w = 256;
  const h = Math.round((H / W) * w);
  const small = blank(w, h);
  const g = small.getContext("2d")!;
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const wx = DESK.x + (x / w) * DESK.w;
      const wz = DESK.z + (y / h) * DESK.h;
      // an oval around everything on the desk, pulled about a little by the wind
      const pull = 0.07 * Math.sin(wx * 1.3 + wz * 0.7 + 1) + 0.05 * Math.sin(wz * 2.1 - wx * 0.8) + 0.04 * Math.sin(wx * 2.9 + 2);
      const out = Math.hypot((wx - 0.05) / 3.5, (wz - 0.3) / 2.3) + pull;
      const v = 0.95 * smooth(0.62, 1.22, out);
      const i = (x + y * w) * 4;
      img.data.fill(v * 255, i, i + 3);
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const big = blank(W, H);
  const b = big.getContext("2d")!;
  b.imageSmoothingQuality = "high";
  b.drawImage(small, 0, 0, W, H);
  return big;
}

export function drifts() {
  const first = firstSnow();
  const live = blank(W, H);
  const g = live.getContext("2d")!;
  g.drawImage(first, 0, 0);
  g.lineCap = g.lineJoin = "round";
  let line: [number, number][] = [];

  // the last few points as one curve, so a quick hand still draws a smooth line
  const trace = () => {
    g.beginPath();
    g.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length - 1; i++) {
      const [x, y] = line[i];
      g.quadraticCurveTo(x, y, (x + line[i + 1][0]) / 2, (y + line[i + 1][1]) / 2);
    }
    const [x, y] = line[line.length - 1];
    g.lineTo(x, y);
  };
  const stroke = (width: number, colour: string) => {
    g.lineWidth = width * PX;
    g.strokeStyle = colour;
    g.stroke();
  };

  return {
    picture: live,
    // draw on to this spot
    draw(x: number, z: number) {
      line.push([(x - DESK.x) * PX, (z - DESK.z) * PX]);
      if (line.length < 2) return;
      line = line.slice(-6);
      const all = line;
      // the ridges: only as much as was lying there, so bare wood stays bare
      line = all.slice(-2);
      trace();
      g.globalCompositeOperation = "color-dodge";
      stroke(FINGER * 1.75, "rgb(12,12,12)");
      stroke(FINGER * 1.45, "rgb(16,16,16)");
      g.globalCompositeOperation = "source-over";
      line = all;
      trace();
      stroke(FINGER * 1.3, "rgba(0,0,0,.14)");
      stroke(FINGER * 1.1, "rgba(0,0,0,.24)");
      stroke(FINGER * 0.9, "rgba(0,0,0,.4)");
      stroke(FINGER * 0.68, "rgba(0,0,0,.85)");
    },
    lift() {
      line = [];
    },
    // blow a hole in it
    puff(x: number, z: number) {
      const cx = (x - DESK.x) * PX;
      const cz = (z - DESK.z) * PX;
      const r = 0.75 * PX;
      const f = g.createRadialGradient(cx, cz, 0, cx, cz, r);
      f.addColorStop(0, "rgba(0,0,0,1)");
      f.addColorStop(0.45, "rgba(0,0,0,.85)");
      f.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = f;
      g.fillRect(cx - r, cz - r, r * 2, r * 2);
    },
    // a little of the first snowfall settles back over everything
    heal() {
      g.globalAlpha = 0.09;
      g.drawImage(first, 0, 0);
      g.globalAlpha = 1;
    },
  };
}
