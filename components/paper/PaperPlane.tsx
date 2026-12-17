"use client";

// The 3D sheet of graph paper that folds into a paper plane.
// `progress` (0 → 1) comes from the scroll position.
//
// pose "desk": the sheet lies on a desk, is folded there, lifts off and flies away.
// pose "wall": the sheet faces the camera (used on the /lab/fold test page).

import { useFrame } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { PLANE, SHEET_W, SHEET_H, planFolds, foldPaper } from "@/lib/fold";
import { makePaperTexture, type Print } from "./paperTexture";
import { markShadows } from "@/lib/shadows";
import { paperFiber } from "./fiber";
import { planeScreen } from "@/lib/planeScreen";

const PROJ = new THREE.Vector3();

export type { Print };

const COLS = 140; // grid detail across the sheet
const ROWS = 198; // grid detail down the sheet

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const range = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));

// Lying on the desk: paper face up, top edge away from the viewer, turned a little.
const DESK_POSE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.05, "YXZ"));
const WALL_POSE = new THREE.Quaternion();

// Flying: spine at the bottom, nose pointing right, wings flat.
const FLY_POSE = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0), // paper x → down
    new THREE.Vector3(1, 0, 0), //  paper y → right (the nose)
    new THREE.Vector3(0, 0, 1), //  paper z → towards the viewer
  ),
);
const BANK = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.35, 0.12));
const FLY_WORLD = FLY_POSE.clone().premultiply(BANK);

// Makes the grid of points, works out the folds, and prints both sides.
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
  return {
    geometry,
    flatXY,
    moves,
    front: makePaperTexture(print),
    back: makePaperTexture(),
    fiber: paperFiber(),
  };
}

export default function PaperPlane({
  progress,
  print,
  pose = "wall",
}: {
  progress: RefObject<number>;
  print?: Print;
  pose?: "wall" | "desk";
}) {
  const group = useRef<THREE.Group>(null);
  const smooth = useRef(0);
  const [sheet] = useState(() => buildSheet(print));
  const mesh = useRef<THREE.Mesh>(null);
  const spare = useRef(new THREE.Quaternion());
  const last = useRef(-1); // the fold drawn last frame; skip the heavy work if it hasn't changed

  useFrame((state, delta) => {
    const geometry = mesh.current?.geometry;
    const g = group.current;
    if (!geometry || !g) return;

    // Follow the scroll smoothly instead of jumping.
    smooth.current = THREE.MathUtils.damp(smooth.current, progress.current ?? 0, 5, delta);
    const p = smooth.current;
    const t = state.clock.elapsedTime;
    const desk = pose === "desk";

    // When each part happens (0 → 1 of the scroll)
    const fold = (desk ? range(p, 0.06, 0.72) : range(p, 0.08, 0.8)) * PLANE.length; // 0 → 4
    const lift = desk ? ease(range(fold, 1.75, 2.5)) : 0;
    const turn = ease(desk ? range(fold, 2.1, 4) : range(fold, 2.6, 4));
    const fly = ease(desk ? range(p, 0.74, 0.92) : range(p, 0.8, 1));

    // Fold the paper (only when the fold has actually moved).
    if (Math.abs(fold - last.current) > 1e-5) {
      last.current = fold;
      const pos = geometry.attributes.position.array as Float32Array;
      foldPaper(PLANE, sheet.moves, sheet.flatXY, fold, pos);

      // A flat sheet is never perfectly flat: give its corners a gentle curl.
      const curl = desk ? 1 - clamp01(fold) : 0;
      if (curl > 0) {
        for (let i = 0; i < pos.length; i += 3) {
          const x = pos[i] / (SHEET_W / 2);
          const y = pos[i + 1] / (SHEET_H / 2);
          pos[i + 2] += curl * 0.035 * (x * x * 0.6 + y * y * y * 0.5 + 0.5);
        }
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      markShadows();
    }
    if (turn > 0) markShadows(); // swaying in flight
    // Place and turn the whole sheet.
    const start = desk ? DESK_POSE : WALL_POSE;
    g.quaternion.slerpQuaternions(start, FLY_WORLD, turn);
    if (desk) {
      // a slow sway while flying
      spare.current.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(t * 1.4) * 0.05 * turn);
      g.quaternion.multiply(spare.current);
      g.position.set(
        -0.35 + turn * 0.35 + fly * 7.5,
        0.02 + lift * 0.75 + turn * 0.2 + fly * 2.2,
        0.1 + lift * 0.15 - fly * 4.2,
      );
    } else {
      const float = (1 - turn) * Math.sin(t * 0.8) * 0.04;
      g.position.set(fly * 7 + turn * 0.4, float + fly * 1.6 + Math.sin(fly * Math.PI) * 0.4, -fly * 3);
    }
    // tell the page where the plane's nose is on screen (for the trailing text)
    if (desk) {
      const v = PROJ.set(0, 0, 0);
      g.localToWorld(v).project(state.camera);
      planeScreen.x = ((v.x + 1) / 2) * state.size.width;
      planeScreen.y = ((1 - v.y) / 2) * state.size.height;
      planeScreen.ready = true;
    }
  });

  return (
    <group ref={group}>
      {/* front of the sheet (printed) and back of the sheet (plain grid) */}
      <mesh ref={mesh} geometry={sheet.geometry} castShadow>
        <meshStandardMaterial map={sheet.front} bumpMap={sheet.fiber} bumpScale={0.35} side={THREE.FrontSide} roughness={0.92} metalness={0} />
      </mesh>
      <mesh geometry={sheet.geometry} castShadow>
        <meshStandardMaterial map={sheet.back} bumpMap={sheet.fiber} bumpScale={0.35} side={THREE.BackSide} roughness={0.92} metalness={0} />
      </mesh>
    </group>
  );
}
