"use client";

// The things lying on the desk around the sheet are the menu:
//   the polaroid    → About
//   the paper stack → Work
//   the pen         → Contact
// Point at one and it lifts off the desk with a handwritten label; click it
// to go there. The header has the same links for keyboards and screen readers.

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { fonts, fontsReady } from "./paperTexture";
import { scrollToId } from "@/lib/scrollTo";
import { markShadows } from "@/lib/shadows";

const PEN_BLUE = "#2445db";

// One handwritten label, a normal HTML element that sits over the canvas
// (set by the hero). The pointed-at object moves it to itself every frame.
let labelEl: HTMLElement | null = null;
export function setDeskLabel(el: HTMLElement | null) {
  labelEl = el;
}
const tmp = new THREE.Vector3();

// ---------- the polaroid (me) ----------
const POL_W = 600;
const POL_H = 740;

function drawPolaroid(g: CanvasRenderingContext2D, photo?: HTMLImageElement) {
  const { pen } = fonts();
  g.clearRect(0, 0, POL_W, POL_H);
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, POL_W, POL_H);
  // the photo, cropped square from the middle
  const px = 38;
  const py = 38;
  const pw = POL_W - 76;
  g.fillStyle = "#d9d4c8";
  g.fillRect(px, py, pw, pw);
  if (photo) {
    const s = Math.min(photo.naturalWidth, photo.naturalHeight);
    const sx = (photo.naturalWidth - s) / 2;
    const sy = (photo.naturalHeight - s) * 0.35;
    g.drawImage(photo, sx, sy, s, s, px, py, pw, pw);
  }
  // the caption, in pen
  g.fillStyle = PEN_BLUE;
  g.font = `400 58px ${pen}`;
  g.textAlign = "center";
  g.fillText("that's me", POL_W / 2, POL_H - 62);
}

function makePolaroidTexture() {
  const c = document.createElement("canvas");
  c.width = POL_W;
  c.height = POL_H;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  drawPolaroid(g);
  const photo = new window.Image();
  photo.src = "/me/about-photo.webp";
  Promise.all([fontsReady(), photo.decode().catch(() => undefined)]).then(() => {
    drawPolaroid(g, photo.complete && photo.naturalWidth ? photo : undefined);
    tex.needsUpdate = true;
  });
  return tex;
}

// ---------- the stack of project sheets ----------
function makeStackTexture() {
  const W = 600;
  const H = 780;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    const { sans, pen } = fonts();
    g.fillStyle = "#f7f6f1";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(36,69,219,.16)";
    g.lineWidth = 2;
    for (let x = 0; x <= W; x += 30) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }
    for (let y = 0; y <= H; y += 30) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    g.fillStyle = "#121317";
    g.font = `640 92px ${sans}`;
    g.fillText("Work", 56, 170);
    g.fillStyle = "#45474f";
    g.font = `450 34px ${sans}`;
    g.fillText("Six things I made", 58, 228);
    g.fillStyle = PEN_BLUE;
    g.font = `400 54px ${pen}`;
    g.fillText("have a look", 60, 640);
    g.strokeStyle = PEN_BLUE;
    g.lineWidth = 6;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(60, 668);
    g.quadraticCurveTo(220, 690, 330, 662);
    g.stroke();
  };
  draw();
  fontsReady().then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}

// ---------- one clickable object ----------
function Pickable({
  label,
  target,
  position,
  rotation,
  labelAt,
  progress,
  children,
}: {
  label: string;
  target: string;
  position: [number, number, number];
  rotation: number;
  labelAt: [number, number, number];
  progress: RefObject<number>;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);

  useFrame(({ camera, size }, delta) => {
    const g = group.current;
    if (!g) return;
    if (hover && labelEl) {
      tmp.set(...labelAt);
      g.localToWorld(tmp).project(camera);
      labelEl.style.left = `${((tmp.x + 1) / 2) * size.width}px`;
      labelEl.style.top = `${((1 - tmp.y) / 2) * size.height}px`;
    }
    // lifts a little when pointed at; slides off the desk edge once the sheet takes off
    const p = progress.current ?? 0;
    const away = THREE.MathUtils.smoothstep(p, 0.02, 0.09);
    const beforeY = g.position.y;
    const beforeX = g.position.x;
    g.position.y = THREE.MathUtils.damp(g.position.y, position[1] + (hover ? 0.16 : 0), 10, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, hover ? 0.05 : 0, 10, delta);
    g.position.x = position[0] + Math.sign(position[0]) * away * 1.6;
    g.visible = away < 0.99;
    if (Math.abs(g.position.y - beforeY) + Math.abs(g.position.x - beforeX) > 1e-4) markShadows();
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if ((progress.current ?? 0) > 0.02) return;
    setHover(true);
    document.body.style.cursor = "pointer";
    if (labelEl) {
      labelEl.textContent = label;
      labelEl.dataset.show = "";
    }
  };
  const out = () => {
    setHover(false);
    document.body.style.cursor = "";
    if (labelEl) delete labelEl.dataset.show;
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if ((progress.current ?? 0) > 0.02) return;
    out();
    scrollToId(target);
  };

  return (
    <group ref={group} position={position} rotation={[0, rotation, 0]}>
      <group onPointerOver={over} onPointerOut={out} onClick={click}>
        {children}
      </group>
    </group>
  );
}

export function Polaroid({ progress }: { progress: RefObject<number> }) {
  const [map] = useState(makePolaroidTexture);
  return (
    <Pickable label="about me" target="about" position={[-2.3, 0.012, 0.55]} rotation={0.14} labelAt={[0, 0.3, -0.75]} progress={progress}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[0.86, 1.06]} />
        <meshStandardMaterial map={map} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {/* a strip of tape across the top edge */}
      <mesh rotation={[-Math.PI / 2, 0, -0.06]} position={[0, 0.004, -0.5]}>
        <planeGeometry args={[0.34, 0.11]} />
        <meshStandardMaterial color="#ff9cc0" transparent opacity={0.78} roughness={0.7} />
      </mesh>
    </Pickable>
  );
}

export function PaperStack({ progress }: { progress: RefObject<number> }) {
  const [map] = useState(makeStackTexture);
  const paper = <meshStandardMaterial color="#efece4" roughness={0.9} />;
  return (
    <Pickable label="my work" target="work" position={[2.05, 0, -0.55]} rotation={-0.22} labelAt={[0, 0.35, -0.8]} progress={progress}>
      <mesh position={[0.05, 0.01, 0.04]} rotation={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.02, 1.3]} />
        {paper}
      </mesh>
      <mesh position={[-0.03, 0.03, 0.01]} rotation={[0, -0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.02, 1.3]} />
        {paper}
      </mesh>
      <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[1.0, 1.3]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
    </Pickable>
  );
}

export function PenLink({ progress, children }: { progress: RefObject<number>; children: ReactNode }) {
  return (
    <Pickable label="write to me" target="contact" position={[1.62, 0.052, 0.95]} rotation={0.78} labelAt={[0, 0.35, -0.3]} progress={progress}>
      {children}
      {/* the pen is thin: a wider, invisible strip makes it easy to point at */}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[2.1, 0.12, 0.34]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </Pickable>
  );
}

// ---------- a yellow sticky note with a tip ----------
function makeStickyTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    const { pen } = fonts();
    g.fillStyle = "#ffd84a";
    g.fillRect(0, 0, S, S);
    g.fillStyle = "rgba(0,0,0,.06)";
    g.fillRect(0, 0, S, 70);
    g.fillStyle = "#1c2a8c";
    g.font = `700 58px ${pen}`;
    g.fillText("psst!", 44, 150);
    g.font = `400 50px ${pen}`;
    ["click the things", "on my desk to", "find your way"].forEach((t, i) => g.fillText(t, 44, 236 + i * 70));
    g.strokeStyle = "#1c2a8c";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(330, 452);
    g.quadraticCurveTo(400, 470, 450, 430);
    g.moveTo(450, 430);
    g.lineTo(424, 428);
    g.moveTo(450, 430);
    g.lineTo(446, 455);
    g.stroke();
  };
  draw();
  fontsReady().then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}

export function TipSticky({ progress }: { progress: RefObject<number> }) {
  const [map] = useState(makeStickyTexture);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const away = THREE.MathUtils.smoothstep(progress.current ?? 0, 0.02, 0.09);
    const x = 2.45 + away * 1.6;
    if (Math.abs(g.position.x - x) > 1e-4) {
      g.position.x = x;
      markShadows();
    }
    g.visible = away < 0.99;
  });
  return (
    <group ref={group} position={[2.45, 0.006, 1.45]} rotation={[0, 0.14, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[0.72, 0.72]} />
        <meshStandardMaterial map={map} roughness={0.8} />
      </mesh>
    </group>
  );
}
