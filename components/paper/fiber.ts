import * as THREE from "three";

// A tiny tile of paper fibre: soft speckle plus short random strands.
// Used as a bump map so the lamp catches the grain of the paper.
let cached: THREE.CanvasTexture | null = null;

export function paperFiber() {
  if (cached) return cached;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, size, size);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    const v = Math.floor(110 + rand() * 40);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(rand() * size, rand() * size, 1, 1);
  }
  g.lineWidth = 0.6;
  for (let i = 0; i < 420; i++) {
    const v = rand() > 0.5 ? 165 : 95;
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI;
    const l = 3 + rand() * 9;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  cached = new THREE.CanvasTexture(c);
  cached.wrapS = cached.wrapT = THREE.RepeatWrapping;
  cached.repeat.set(6, 8);
  return cached;
}
