"use client";

// The things lying on the desk around the sheet are the menu:
//   the ID card    → About
//   the paper stack → Work
//   the pen         → Contact
// Point at one and it lifts off the desk with a handwritten label; click it
// to go there. The header has the same links for keyboards and screen readers.

import { projects } from "@/content/projects";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { fonts, fontsReady } from "./paperTexture";
import { wake } from "@/lib/wake";
import { scrollToId } from "@/lib/scrollTo";
import { markShadows } from "@/lib/shadows";
import { site } from "@/content/site";

const PEN_BLUE = "#2445db";

// One handwritten label, a normal HTML element that sits over the canvas
// (set by the hero). The pointed-at object moves it to itself every frame.
let labelEl: HTMLElement | null = null;
export function setDeskLabel(el: HTMLElement | null) {
  labelEl = el;
}
const tmp = new THREE.Vector3();

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// ---------- the ID card ----------
const CARD_W = 640;
const CARD_H = 1000;

function drawCard(g: CanvasRenderingContext2D, photo?: HTMLImageElement) {
  const { sans } = fonts();
  g.clearRect(0, 0, CARD_W, CARD_H);
  roundRect(g, 0, 0, CARD_W, CARD_H, 44);
  g.fillStyle = "#fbfaf6";
  g.fill();
  g.save();
  g.clip();
  // blue band with the lanyard slot
  g.fillStyle = PEN_BLUE;
  g.fillRect(0, 0, CARD_W, 190);
  g.fillStyle = "#fbfaf6";
  roundRect(g, CARD_W / 2 - 70, 40, 140, 26, 13);
  g.fill();
  g.font = `600 34px ${sans}`;
  g.textAlign = "center";
  g.fillText("Newton School of Technology", CARD_W / 2, 140);
  // photo
  const px = 150;
  const py = 240;
  const pw = 340;
  const ph = 425;
  g.fillStyle = "#e6e1d6";
  g.fillRect(px, py, pw, ph);
  if (photo) g.drawImage(photo, px, py, pw, ph);
  g.strokeStyle = "rgba(18,19,23,.15)";
  g.lineWidth = 3;
  g.strokeRect(px, py, pw, ph);
  // name and details
  g.fillStyle = "#121317";
  g.font = `640 62px ${sans}`;
  g.fillText(site.name, CARD_W / 2, 790);
  g.fillStyle = "#45474f";
  g.font = `450 34px ${sans}`;
  g.fillText("B.Tech CS, AI & ML", CARD_W / 2, 850);
  g.fillText("Class of 2030", CARD_W / 2, 898);
  g.restore();
}

function makeCardTexture() {
  const c = document.createElement("canvas");
  c.width = CARD_W;
  c.height = CARD_H;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  drawCard(g);
  const photo = new window.Image();
  photo.src = "/me/id-photo.webp";
  Promise.all([fontsReady(), photo.decode().catch(() => undefined)]).then(() => {
    drawCard(g, photo.complete && photo.naturalWidth ? photo : undefined);
    tex.needsUpdate = true;
    wake();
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
    g.fillStyle = "#fbf9f2";
    g.fillRect(0, 0, W, H);
    // ruled like the big sheet: a margin, and a heavier line every five squares
    for (let k = 1; k <= 25; k++) {
      const major = k % 5 === 0 || k === 1;
      g.fillStyle = `rgba(48,92,190,${major ? 0.38 : 0.18})`;
      const t = major ? 3 : 2;
      if (k <= 19) g.fillRect(k * 30 - t / 2, 30, t, H - 60);
      g.fillRect(30, k * 30 - t / 2, W - 60, t);
    }
    g.fillStyle = "#121317";
    g.font = `640 92px ${sans}`;
    g.fillText("Work", 56, 170);
    g.fillStyle = "#45474f";
    g.font = `450 34px ${sans}`;
    g.fillText(`${["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][projects.length] ?? projects.length} things I made`, 58, 228);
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
    wake();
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

  useFrame(({ camera, size }, elapsed) => {
    const delta = Math.min(elapsed, 1 / 30); // the desk rests between moves: don't jump after a long gap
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

export function IdCard({ progress }: { progress: RefObject<number> }) {
  const [map] = useState(makeCardTexture);
  return (
    <Pickable label="about me" target="about" position={[-2.28, 0.012, 0.75]} rotation={0.16} labelAt={[0, 0.3, -0.9]} progress={progress}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[0.8, 1.25]} />
        <meshStandardMaterial map={map} roughness={0.5} transparent alphaTest={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* the clear plastic sleeve over the card */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <planeGeometry args={[0.86, 1.31]} />
        <meshPhysicalMaterial transparent opacity={0.16} roughness={0.08} clearcoat={1} color="#ffffff" depthWrite={false} />
      </mesh>
      {/* the lanyard, trailing off the top of the card */}
      <mesh rotation={[-Math.PI / 2, 0, 0.08]} position={[0.03, 0.002, -1.2]}>
        <planeGeometry args={[0.09, 1.2]} />
        <meshStandardMaterial color={PEN_BLUE} roughness={0.8} />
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
    wake();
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
