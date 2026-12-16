"use client";

// The first scene of the home page.
// Night: your name is printed on a sheet of graph paper lying on a desk under a lamp.
// Scroll, and the sheet folds into a paper plane, lifts off and flies away.
// Then the light comes on (the page turns to daylight graph paper) and the intro appears.
//
// If the device can't draw 3D, or the visitor turned motion off,
// the plain HTML hero is shown instead.

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import DeskScene from "@/components/paper/DeskScene";
import { setDeskLabel } from "@/components/paper/DeskObjects";
import { daytimeNow, type Daytime } from "@/lib/daytime";
import { Hero } from "@/components/Sections";
import { site } from "@/content/site";
import s from "./Journey.module.css";

gsap.registerPlugin(ScrollTrigger);

function canDraw3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// Tells the header whether it sits on the dark desk or on light paper.
function setSurface(dark: boolean) {
  document.documentElement.dataset.surface = dark ? "dark" : "light";
}

// The blue-pen trail the plane left behind (drawn beside the intro).
function Trail() {
  return (
    <svg className={s.trail} viewBox="0 0 520 420" aria-hidden="true">
      <path
        data-trail
        d="M20 380 C 140 400, 230 330, 200 250 C 170 170, 90 210, 130 270 C 170 330, 330 300, 400 150"
        fill="none"
        stroke="var(--pen)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 14"
      />
      <g data-trail-plane transform="translate(408 138) rotate(-58)">
        <path
          d="M0 -30 L-16 18 L0 6 L16 18 Z M0 -30 L0 6"
          fill="none"
          stroke="var(--pen)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function Intro() {
  return (
    <div className={s.introInner}>
      <div className={s.introText}>
        <p className={s.statement}>{site.introStatement}</p>
        <p className={s.meta}>{site.introMeta}</p>
      </div>
      <Trail />
    </div>
  );
}

export default function JourneyHero() {
  const [mode, setMode] = useState<"wait" | "3d" | "plain">("wait");
  const [time, setTime] = useState<Daytime>("night");
  const progress = useRef(0);
  const track = useRef<HTMLDivElement>(null);
  const daylight = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Deciding after the page loads keeps the server and browser HTML the same.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(canDraw3D() ? "3d" : "plain");
    setTime(daytimeNow());
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;
    const night = time === "night";
    document.documentElement.dataset.daytime = time;
    setSurface(night);

    // ?p=0.5 freezes the scene at one moment (used for screenshots while building)
    const fixed = new URLSearchParams(window.location.search).get("p");
    if (fixed !== null) progress.current = Number(fixed);

    // After the plane leaves: daylight fades in, then the intro rises.
    const tl = gsap.timeline({ paused: true });
    tl.set({}, {}, 1)
      .fromTo(daylight.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, ease: "none" }, 0.84)
      .fromTo(
        intro.current,
        { autoAlpha: 0, y: 60 },
        { autoAlpha: 1, y: 0, duration: 0.08, ease: "power2.out" },
        0.9,
      );

    const show = (p: number) => {
      progress.current = p;
      tl.progress(p);
      setSurface(night && p < 0.86);
    };

    if (fixed !== null) {
      show(Number(fixed));
      return () => tl.kill();
    }

    const st = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => show(self.progress),
      onLeave: () => setSurface(false),
      onEnterBack: () => setSurface(night),
    });
    show(st.progress);

    return () => {
      st.kill();
      tl.kill();
      setSurface(false);
    };
  }, [mode, time]);

  if (mode === "plain") {
    return (
      <>
        <Hero />
        <section className={s.plainIntro} aria-label="Introduction">
          <Intro />
        </section>
      </>
    );
  }

  return (
    <section ref={track} className={s.track} aria-labelledby="hero-title" data-scene="hero">
      {/* The name is printed on the 3D paper; this heading is for screen readers and search engines. */}
      <h1 id="hero-title" className="sr-only">
        {site.name}, {site.role}. {site.sheet.line}
      </h1>
      <div className={s.stage} data-time={time}>
        {mode === "3d" ? (
          <Canvas
            className={s.canvas}
            flat
            shadows="variance"
            dpr={[1, 2]}
            camera={{ position: [0, 6.4, 3.3], fov: 30 }}
            gl={{ antialias: true, preserveDrawingBuffer: true }}
            aria-hidden="true"
          >
            <DeskScene
              key={time}
              time={time}
              progress={progress}
              print={{
                note: site.sheet.note,
                name: site.name,
                line: site.sheet.line,
                cornerTop: site.sheet.cornerTop,
                cornerBottom: site.sheet.cornerBottom,
                hint: site.sheet.hint,
              }}
            />
          </Canvas>
        ) : (
          <div className={s.night} />
        )}
        <span ref={setDeskLabel} className="desk-label" aria-hidden="true" />

        <div ref={daylight} className={s.daylight} aria-hidden="true" />
        <div ref={intro} className={s.intro}>
          <Intro />
        </div>
      </div>
    </section>
  );
}
