"use client";

// Winter: snow on the desk. All the work is in snowField.ts; this puts it in the
// scene and passes on the mouse and the scroll.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import type * as THREE from "three";
import type { Daytime } from "@/lib/daytime";
import { SnowField } from "./snowField";

export default function DeskSnow({ progress, time }: { progress: RefObject<number>; time: Daytime }) {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const [snow] = useState(() => new SnowField(time, window.matchMedia("(prefers-reduced-motion: reduce)").matches));

  useEffect(() => {
    const move = () => {
      snow.moved();
      invalidate();
    };
    const down = () => {
      snow.pressed();
      invalidate();
    };
    const leave = () => snow.left();
    snow.settleOn(scene);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    gl.domElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      gl.domElement.removeEventListener("pointerleave", leave);
      snow.dispose();
    };
  }, [snow, scene, gl, invalidate]);

  useFrame(({ camera, pointer, size, viewport }, elapsed) => {
    if (snow.step(progress.current ?? 0, elapsed, camera as THREE.PerspectiveCamera, pointer, size.height, viewport.dpr)) invalidate();
  });

  return <primitive object={snow.points} />;
}
