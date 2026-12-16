"use client";

// The 3D sheet of graph paper that folds into a paper plane.
// `progress` (0 → 1) comes from the scroll position:
//   0.00 – 0.08  flat sheet, floating
//   0.08 – 0.80  the four folding stages
//   0.80 – 1.00  the plane turns and flies away

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { PLANE, SHEET_W, SHEET_H, planFolds, foldPaper } from "@/lib/fold";

const COLS = 140; // grid detail across the sheet
const ROWS = 198; // grid detail down the sheet

// Draws graph paper onto a canvas and returns it as a texture.
function makeGraphPaper() {
  const w = 1024;
  const h = Math.round(w * (SHEET_H / SHEET_W));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;

  g.fillStyle = "#f8f6f0";
  g.fillRect(0, 0, w, h);

  // faint paper fibres
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(120,110,90,${Math.random() * 0.035})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1);
  }

  const step = w / 40; // 40 small squares across
  for (let i = 0, x = 0; x <= w; i++, x += step) {
    g.fillStyle = i % 5 === 0 ? "rgba(64,110,170,0.34)" : "rgba(64,110,170,0.17)";
    g.fillRect(Math.round(x), 0, i % 5 === 0 ? 2 : 1, h);
  }
  for (let i = 0, y = 0; y <= h; i++, y += step) {
    g.fillStyle = i % 5 === 0 ? "rgba(64,110,170,0.34)" : "rgba(64,110,170,0.17)";
    g.fillRect(0, Math.round(y), w, i % 5 === 0 ? 2 : 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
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

export default function PaperPlane({ progress }: { progress: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const smooth = useRef(0);

  const { geometry, flatXY, moves, texture } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(SHEET_W, SHEET_H, COLS, ROWS);
    const pos = geometry.attributes.position.array as Float32Array;
    const count = pos.length / 3;
    const flatXY = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      flatXY[i * 2] = pos[i * 3];
      flatXY[i * 2 + 1] = pos[i * 3 + 1];
    }
    const moves = planFolds(PLANE, flatXY);
    return { geometry, flatXY, moves, texture: makeGraphPaper() };
  }, []);

  useFrame((state, delta) => {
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
      <mesh geometry={geometry}>
        <meshStandardMaterial map={texture} side={THREE.DoubleSide} roughness={0.92} metalness={0} />
      </mesh>
    </group>
  );
}
