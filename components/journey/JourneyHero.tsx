"use client";

// The first scene of the home page.
// Your name is printed on a sheet of graph paper. Scroll, and the sheet
// folds into a paper plane and flies away, leaving the intro behind.
//
// If the device can't draw 3D, or the visitor turned motion off,
// the plain HTML hero is shown instead.

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import PaperPlane from "@/components/paper/PaperPlane";
import { Hero, Intro } from "@/components/Sections";
import { site } from "@/content/site";
import s from "./Journey.module.css";

gsap.registerPlugin(ScrollTrigger);

// Moves the camera back on narrow screens so the whole sheet always fits.
function FitSheet() {
  useFrame(({ camera, size }) => {
    const halfFov = ((34 / 2) * Math.PI) / 180;
    const aspect = size.width / size.height;
    const z = Math.max(7, 1.3 / (Math.tan(halfFov) * aspect)); // keep 1.3 units each side of centre
    if (Math.abs(camera.position.z - z) > 0.001) {
      camera.position.z = z;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

function canDraw3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function JourneyHero() {
  const [mode, setMode] = useState<"wait" | "3d" | "plain">("wait");
  const progress = useRef(0);
  const track = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Deciding after the page loads keeps the server and browser HTML the same.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(canDraw3D() ? "3d" : "plain");
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;

    // ?p=0.5 freezes the fold (used for screenshots while building)
    const fixed = new URLSearchParams(window.location.search).get("p");
    if (fixed !== null) progress.current = Number(fixed);

    const st = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (fixed === null) progress.current = self.progress;
      },
    });

    // The intro writes itself in as the plane leaves.
    const tl = gsap.timeline({
      scrollTrigger: { trigger: track.current, start: "top top", end: "bottom bottom", scrub: true },
    });
    tl.fromTo(
        intro.current,
        { autoAlpha: 0, y: 40 },
        { autoAlpha: 1, y: 0, duration: 0.12, ease: "power2.out" },
        0.84,
      );

    return () => {
      st.kill();
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, [mode]);

  if (mode === "plain") {
    return (
      <>
        <Hero />
        <Intro />
      </>
    );
  }

  return (
    <section ref={track} className={s.track} aria-labelledby="hero-title" data-scene="hero">
      {/* The name is printed on the 3D paper; this heading is for screen readers and search engines. */}
      <h1 id="hero-title" className="sr-only">
        {site.name}, {site.role}. {site.tagline}
      </h1>
      <div className={s.stage}>
        {mode === "3d" && (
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
            <FitSheet />
            <PaperPlane
              progress={progress}
              print={{
                role: site.role,
                name: site.name,
                tagline: site.tagline,
                hint: "scroll to fold me ↓",
              }}
            />
          </Canvas>
        )}

        <div ref={intro} className={s.intro}>
          <p className={s.introText}>{site.intro}</p>
        </div>
      </div>
    </section>
  );
}
