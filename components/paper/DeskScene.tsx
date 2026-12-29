"use client";

// The desk at night: one warm lamp, a dark desk, a blue-capped ballpoint pen,
// and the printed sheet of graph paper that folds into a plane.

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import PaperPlane, { type Print } from "./PaperPlane";
import { IdCard, Notebook, PenLink, TipSticky } from "./DeskObjects";
import { Environment, Lightformer } from "@react-three/drei";
import type { Daytime } from "@/lib/daytime";
import { deskView } from "@/lib/deskView";
import { isWinter } from "@/lib/season";
import DeskSnow from "@/components/snow/DeskSnow";
import { takeShadowsDirty } from "@/lib/shadows";
import { isAwake, onWake, wake } from "@/lib/wake";

// Two looks for the same desk. The home page picks one from the time in Bengaluru.
const LOOKS = {
  night: { sky: "#17161a", desk: "#26242a", fleck: 0.035, fill: "#f3f0ff", hemi: 0.26, lamp: 3.1, lampColor: "#fff8ef", shadow: 0.72, env: 0.22 },
  day: { sky: "#e4ded2", desk: "#d6c8ae", fleck: 0.07, fill: "#faf8f6", hemi: 1.12, lamp: 2.05, lampColor: "#fffaf0", shadow: 0.42, env: 0.5 },
};

// A dark desk surface with a fine, almost invisible grain.
function makeDeskTexture(base: string, fleck: number) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  let seed = 3;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) {
    const v = rand();
    g.fillStyle = v > 0.5 ? `rgba(255,250,240,${rand() * fleck})` : `rgba(60,40,10,${rand() * 0.07})`;
    g.fillRect(rand() * size, rand() * size, 1 + rand(), 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

// A soft, blurry shadow drawn under the flat sheet (it fades as the sheet lifts).
function makeSoftShadow() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 340;
  const g = c.getContext("2d")!;
  g.filter = "blur(18px)";
  g.fillStyle = "rgba(0,0,0,0.85)";
  g.fillRect(40, 40, 176, 260);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function SoftShadow({ progress }: { progress: RefObject<number> }) {
  const [map] = useState(makeSoftShadow);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const p = progress.current ?? 0;
    const fade = 1 - THREE.MathUtils.smoothstep(p, 0.02, 0.09); // gone before the first fold uncovers it
    if (material.current) material.current.opacity = 0.55 * fade;
  });
  return (
    <mesh position={[-0.33, 0.004, 0.14]} rotation={[-Math.PI / 2, 0, 0.05]}>
      <planeGeometry args={[2.5, 3.32]} />
      <meshBasicMaterial ref={material} map={map} transparent depthWrite={false} />
    </mesh>
  );
}

// A plain ballpoint pen: white body, blue cap with a clip, blue end plug.
function Pen() {
  // glossy plastic: a clear coat catches the lamp
  const white = <meshPhysicalMaterial color="#f2f1ec" roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.18} />;
  const blue = <meshPhysicalMaterial color="#2445db" roughness={0.42} clearcoat={0.7} clearcoatRoughness={0.2} />;
  return (
    <group>
      {/* everything is built along the x axis, lying on the desk */}
      <group rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 1.55, 24]} />
          {white}
        </mesh>
        <mesh castShadow position={[0, -0.86, 0]}>
          <cylinderGeometry args={[0.048, 0.012, 0.17, 24]} />
          {white}
        </mesh>
        <mesh position={[0, -0.955, 0]}>
          <sphereGeometry args={[0.012, 12, 12]} />
          <meshStandardMaterial color="#8a8a8a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh castShadow position={[0, 0.79, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.06, 24]} />
          {blue}
        </mesh>
        {/* the cap over the writing end, with its clip on top */}
        <mesh castShadow position={[0, -0.75, 0]}>
          <cylinderGeometry args={[0.057, 0.055, 0.46, 24]} />
          {blue}
        </mesh>
        <mesh castShadow position={[0.062, -0.68, 0]}>
          <boxGeometry args={[0.016, 0.38, 0.024]} />
          {blue}
        </mesh>
      </group>
    </group>
  );
}

// Shadows are expensive: draw them only when something moved this frame.
function ShadowSync() {
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false;
    if (takeShadowsDirty()) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

// The falling snow is drawn on its own, over the page: tell it where the camera is.
function TellTheSnow({ progress, night }: { progress: RefObject<number>; night: boolean }) {
  const [m] = useState(() => new THREE.Matrix4());
  useFrame(({ camera }) => {
    camera.updateMatrixWorld();
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert().toArray(deskView.back);
    deskView.p = progress.current ?? 0;
    deskView.night = night;
  });
  return null;
}

// Keeps it smooth on slower graphics: when frames keep arriving late, the desk is
// drawn a little less sharp until they arrive on time again.
function KeepUp() {
  const setDpr = useThree((s) => s.setDpr);
  const seen = useRef({ late: 0, dpr: 0 });
  useFrame(({ viewport }, delta) => {
    const s = seen.current;
    if (delta > 0.12) return; // it was resting
    s.late = Math.max(0, s.late + (delta > 0.022 ? 1 : -1.5));
    if (s.late < 24) return;
    s.late = 0;
    s.dpr = s.dpr || viewport.dpr;
    if (s.dpr <= 1) return;
    s.dpr = Math.max(1, s.dpr - 0.25);
    setDpr(s.dpr);
  });
  return null;
}

// Draws the next frame only while the desk is awake (see lib/wake), so a visitor
// who is just reading the sheet isn't keeping their graphics card busy.
function DrawWhenNeeded() {
  const invalidate = useThree((s) => s.invalidate);
  const frameloop = useThree((s) => s.frameloop);
  useEffect(() => {
    const off = onWake(() => invalidate());
    window.addEventListener("pointermove", wake, { passive: true }); // the camera drifts towards the mouse
    window.addEventListener("resize", wake);
    return () => {
      off();
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("resize", wake);
    };
  }, [invalidate]);
  // on arrival, and when the desk comes back into view
  useEffect(() => {
    if (frameloop !== "never") wake();
  }, [frameloop]);
  useFrame(() => {
    if (isAwake()) invalidate();
  });
  return null;
}

// Keeps the camera framing the sheet on any screen shape, with a slight
// drift towards the mouse so the desk feels real.
function CameraRig({ progress }: { progress: RefObject<number> }) {
  const target = new THREE.Vector3(0.1, 0, 0.3);
  const phoneTarget = new THREE.Vector3(-0.3, 0, 0.3); // on phones, centre the sheet itself
  useFrame(({ camera, size, pointer, scene }, elapsed) => {
    const delta = Math.min(elapsed, 1 / 30); // after a rest the first gap is long: don't jump
    const aspect = size.width / size.height;
    // once folding starts, the camera pans so the paper moves right and the
    // words of the fold story have the left half of the screen
    const pan = aspect < 0.8 ? 0 : -1.15 * THREE.MathUtils.smoothstep(progress.current ?? 0, 0.015, 0.1);
    // move back on tall, narrow screens, but keep the sheet big on phones (the side objects may crop)
    const distance = Math.max(1, aspect < 0.8 ? 1.0 / aspect : 1.55 / aspect);
    // the fog moves back with the camera, so the desk never disappears into it
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = 7 * distance;
      scene.fog.far = 13 * distance;
    }
    const want = new THREE.Vector3((aspect < 0.8 ? -0.4 : pan) + pointer.x * 0.35, 6.4 * distance, 3.3 * distance + pointer.y * -0.25);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, want.x, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, want.y, 3, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, want.z, 3, delta);
    const base = aspect < 0.8 ? phoneTarget : target;
    camera.lookAt(base.x + pan, base.y, base.z);
  });
  return null;
}

export default function DeskScene({
  progress,
  print,
  time = "night",
}: {
  progress: RefObject<number>;
  print: Print;
  time?: Daytime;
}) {
  const look = LOOKS[time];
  const [desk] = useState(() => makeDeskTexture(look.desk, look.fleck));
  const wood = useRef<THREE.MeshStandardMaterial>(null);
  const [winter] = useState(isWinter);
  const [lampTarget] = useState(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.2, 0, 0.2);
    return o;
  });

  return (
    <>
      <color attach="background" args={[look.sky]} />
      <fog attach="fog" args={[look.sky, 7, 13]} />
      <CameraRig progress={progress} />
      <TellTheSnow progress={progress} night={time === "night"} />
      {winter ? <DeskSnow wood={wood} /> : null}

      {/* soft fill so shadows are never pure black */}
      <hemisphereLight args={[look.fill, "#0d0c10", look.hemi]} />

      {/* the desk lamp, up and to the left */}
      <primitive object={lampTarget} />
      <spotLight
        position={[-3.2, 6.5, 1.2]}
        target={lampTarget}
        angle={0.5}
        penumbra={1}
        decay={0}
        intensity={look.lamp}
        color={look.lampColor}
        castShadow
        shadow-mapSize={[1024, 1024]} // blurred anyway, and redrawn on every frame of the fold
        shadow-bias={-0.0006}
        shadow-radius={5}
        shadow-blurSamples={14}
        shadow-intensity={look.shadow}
        // a tight range: a sheet lies a hair above the desk, and with a wide one
        // the shadow can't tell the two apart (the edges come out like a comb)
        shadow-camera-near={4}
        shadow-camera-far={10}
      />

      {/* the desk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial ref={wood} map={desk} roughness={0.92} metalness={0} />
      </mesh>

      {/* soft studio reflections (made here, nothing downloaded): the lamp and a window */}
      <Environment resolution={128} environmentIntensity={look.env}>
        <Lightformer form="rect" intensity={3} color={look.lampColor} position={[-3, 5, 1]} scale={[3, 2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#dfe6ff" position={[4, 3, -3]} scale={[4, 3, 1]} />
      </Environment>

      <SoftShadow progress={progress} />
      <PenLink progress={progress}>
        <Pen />
      </PenLink>
      <IdCard progress={progress} />
      <Notebook progress={progress} />
      <TipSticky progress={progress} />
      <PaperPlane progress={progress} print={print} pose="desk" />
      {/* last, so it sees everything that moved this frame */}
      <ShadowSync />
      <DrawWhenNeeded />
      <KeepUp />
    </>
  );
}
