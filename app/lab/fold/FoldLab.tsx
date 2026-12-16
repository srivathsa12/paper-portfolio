"use client";

// Test page for the fold: scroll down to fold, scroll up to unfold.
// Add ?p=0.5 to the address to freeze the fold at one point (for screenshots).

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import PaperPlane from "@/components/paper/PaperPlane";
import { PLANE } from "@/lib/fold";
import s from "./lab.module.css";

gsap.registerPlugin(ScrollTrigger);

export default function FoldLab() {
  const progress = useRef(0);
  const track = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("A blank sheet");

  useEffect(() => {
    const fixed = new URLSearchParams(window.location.search).get("p");
    if (fixed !== null) {
      progress.current = Number(fixed);
      return;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduce ? null : new Lenis();
    const tick = (time: number) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const st = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        progress.current = self.progress;
        const stage = Math.floor(((self.progress - 0.08) / 0.72) * PLANE.length);
        if (self.progress < 0.08) setLabel("A blank sheet");
        else if (self.progress >= 0.8) setLabel("And off it goes");
        else setLabel(PLANE[Math.min(stage, PLANE.length - 1)].name);
      },
    });

    return () => {
      st.kill();
      if (lenis) {
        gsap.ticker.remove(tick);
        lenis.destroy();
      }
    };
  }, []);

  return (
    <div ref={track} className={s.track}>
      <div className={s.stage}>
        <Canvas
          className={s.canvas}
          flat
          dpr={[1, 2]}
          camera={{ position: [0, 0, 7], fov: 34 }}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
          aria-hidden="true"
        >
          <hemisphereLight args={["#ffffff", "#d9d4c7", 1.7]} />
          <directionalLight position={[-3, 4, 5]} intensity={1.1} />
          <PaperPlane progress={progress} />
        </Canvas>
        <p className={s.label}>
          <span className="pen">{label}</span>
        </p>
      </div>
    </div>
  );
}
