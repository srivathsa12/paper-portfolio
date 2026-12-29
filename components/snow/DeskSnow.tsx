"use client";

// Winter: powder snow on the desk's wood (see ground.ts). Lives in the 3D scene;
// give it the wood's material.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState, type RefObject } from "react";
import type * as THREE from "three";
import { Ground } from "./ground";
import { desk } from "./store";

export default function DeskSnow({ wood }: { wood: RefObject<THREE.MeshStandardMaterial | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  const frameloop = useThree((s) => s.frameloop);
  const [ground] = useState(() => new Ground(() => invalidate()));
  useEffect(() => {
    if (wood.current) ground.settleOn(wood.current);
    desk.ground = ground;
    invalidate();
    return () => {
      desk.ground = null;
    };
  }, [ground, wood, invalidate]);
  useEffect(() => {
    ground.show(frameloop !== "never");
  }, [ground, frameloop]);
  useFrame(() => ground.update());
  return null;
}
