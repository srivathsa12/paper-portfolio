"use client";

// The 3D sheet of graph paper that folds into a paper plane.
// `progress` (0 → 1) comes from the scroll position:
//   0.00 – 0.08  flat sheet, floating
//   0.08 – 0.80  the four folding stages
//   0.80 – 1.00  the plane turns and flies away

import { useFrame } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { PLANE, SHEET_W, SHEET_H, planFolds, foldPaper } from "@/lib/fold";

const COLS = 140; // grid detail across the sheet
const ROWS = 198; // grid detail down the sheet

// What can be printed on the sheet. Leave it out for a blank sheet.
export type Print = { role: string; name: string; tagline: string; hint: string };

// Draws graph paper onto a canvas. With `print`, it also writes your name on it,
// so the name folds with the paper.
function drawGraphPaper(canvas: HTMLCanvasElement, print?: Print) {
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext("2d")!;

  g.fillStyle = "#f8f6f0";
  g.fillRect(0, 0, w, h);

  // faint paper fibres (same pattern every time, so redraws match)
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14000; i++) {
    g.fillStyle = `rgba(120,110,90,${rand() * 0.035})`;
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1);
  }

  const step = w / 40; // 40 small squares across
  for (let i = 0, x = 0; x <= w; i++, x += step) {
    g.fillStyle = i % 5 === 0 ? "rgba(64,110,170,0.34)" : "rgba(64,110,170,0.17)";
    g.fillRect(Math.round(x), 0, i % 5 === 0 ? 3 : 1.5, h);
  }
  for (let i = 0, y = 0; y <= h; i++, y += step) {
    g.fillStyle = i % 5 === 0 ? "rgba(64,110,170,0.34)" : "rgba(64,110,170,0.17)";
    g.fillRect(0, Math.round(y), w, i % 5 === 0 ? 3 : 1.5);
  }

  if (!print) return;

  // Use the same fonts as the page.
  const css = getComputedStyle(document.body);
  const sans = css.getPropertyValue("--font-geist-sans").trim() || "system-ui";
  const pen = css.getPropertyValue("--font-caveat").trim() || "cursive";
  const left = step * 5;

  g.textBaseline = "alphabetic";
  g.fillStyle = "#1f45c4";
  g.font = `500 ${step * 2.2}px ${pen}`;
  g.fillText(print.role, left, step * 15.4);

  g.fillStyle = "#17191f";
  g.font = `500 ${step * 6.2}px ${sans}`;
  const words = print.name.split(" ");
  words.forEach((word, i) => {
    g.save();
    g.translate(left - step * 0.3, step * (21 + i * 5.6));
    // tight letter spacing, like the headings on the site
    let x = 0;
    for (const ch of word) {
      g.fillText(ch, x, 0);
      x += g.measureText(ch).width - step * 0.34;
    }
    g.restore();
  });

  g.fillStyle = "#4a4d57";
  g.font = `400 ${step * 1.7}px ${sans}`;
  g.fillText(print.tagline, left, step * (21 + words.length * 5.6 + 1.6));

  g.fillStyle = "#1f45c4";
  g.font = `500 ${step * 1.9}px ${pen}`;
  g.fillText(print.hint, left, h - step * 5);
}

function makeTexture(print?: Print) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = Math.round(1536 * (SHEET_H / SHEET_W));
  drawGraphPaper(canvas, print);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // redraw once the web fonts have loaded, so the name uses the right font
  if (print && document.fonts) {
    document.fonts.ready.then(() => {
      drawGraphPaper(canvas, print);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

// The final pose: spine at the bottom, nose pointing right, wings flat.
const FLY_POSE = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0), // paper x  → down
    new THREE.Vector3(1, 0, 0), //  paper y  → right (the nose)
    new THREE.Vector3(0, 0, 1), //  paper z  → towards the viewer
  ),
);
const START_POSE = new THREE.Quaternion();
const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0.45, 0.1));

// Makes the grid of points, works out the folds, and draws both sides of the paper.
function buildSheet(print?: Print) {
  const geometry = new THREE.PlaneGeometry(SHEET_W, SHEET_H, COLS, ROWS);
  const pos = geometry.attributes.position.array as Float32Array;
  const count = pos.length / 3;
  const flatXY = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    flatXY[i * 2] = pos[i * 3];
    flatXY[i * 2 + 1] = pos[i * 3 + 1];
  }
  const moves = planFolds(PLANE, flatXY);
  return { geometry, flatXY, moves, front: makeTexture(print), back: makeTexture() };
}

export default function PaperPlane({
  progress,
  print,
}: {
  progress: RefObject<number>;
  print?: Print;
}) {
  const group = useRef<THREE.Group>(null);
  const smooth = useRef(0);

  // Build the sheet once. Both sides share one geometry, reached through `mesh`.
  const [sheet] = useState(() => buildSheet(print));
  const mesh = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const geometry = mesh.current?.geometry;
    if (!geometry) return;
    const { flatXY, moves } = sheet;
    // Follow the scroll smoothly instead of jumping.
    const target = progress.current ?? 0;
    smooth.current = THREE.MathUtils.damp(smooth.current, target, 6, delta);
    const p = smooth.current;

    const fold = clamp01((p - 0.08) / 0.72) * PLANE.length; // 0 → 4
    const turn = ease(clamp01((fold - 2.6) / 1.4)); // turn into flying pose during the last stages
    const fly = ease(clamp01((p - 0.8) / 0.2));

    const pos = geometry.attributes.position.array as Float32Array;
    foldPaper(PLANE, moves, flatXY, fold, pos);
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();

    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const float = (1 - turn) * Math.sin(t * 0.8) * 0.04;

    g.quaternion.copy(START_POSE).slerp(FLY_POSE, turn);
    g.quaternion.premultiply(new THREE.Quaternion().slerpQuaternions(START_POSE, TILT, turn));
    g.position.set(
      fly * 7 + turn * 0.4,
      float + fly * 1.6 + Math.sin(fly * Math.PI) * 0.4,
      -fly * 3,
    );
    g.rotation.z += Math.sin(t * 1.3) * 0.02 * turn;
  });

  return (
    <group ref={group}>
      {/* front of the sheet (with your name) and back of the sheet (plain) */}
      <mesh ref={mesh} geometry={sheet.geometry}>
        <meshStandardMaterial map={sheet.front} side={THREE.FrontSide} roughness={0.92} metalness={0} />
      </mesh>
      <mesh geometry={sheet.geometry}>
        <meshStandardMaterial map={sheet.back} side={THREE.BackSide} roughness={0.92} metalness={0} />
      </mesh>
    </group>
  );
}
