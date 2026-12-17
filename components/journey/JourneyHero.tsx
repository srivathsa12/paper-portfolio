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
import FoldStory from "./FoldStory";
import { planeScreen } from "@/lib/planeScreen";

// 0 before a, 1 after b, a straight ramp between
const THREE_RANGE = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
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
// "dark" = the night desk, "desk" = the daytime desk, "light" = plain paper.
function setSurface(surface: "dark" | "desk" | "light") {
  document.documentElement.dataset.surface = surface;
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
        <p className={s.statement}>
          {site.introStatement.split(/(\[[^\]]+\])/).map((part, i) =>
            part.startsWith("[") ? (
              <mark key={i} className={s.hl} data-hl>
                {part.slice(1, -1)}
              </mark>
            ) : (
              part
            ),
          )}
        </p>
        <p className={s.meta}>{site.introMeta}</p>
      </div>
      <Trail />
    </div>
  );
}

export default function JourneyHero() {
  const [mode, setMode] = useState<"wait" | "3d" | "plain">("wait");
  const [time, setTime] = useState<Daytime>("night");
  const [live, setLive] = useState(true); // false once the hero is off screen: stop drawing
  const [ready, setReady] = useState(false); // the desk has drawn its first frames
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
    const deskSurface = time === "night" ? "dark" : "desk";
    document.documentElement.dataset.daytime = time;
    setSurface(deskSurface);

    // ?p=0.5 freezes the scene at one moment (used for screenshots while building)
    const fixed = new URLSearchParams(window.location.search).get("p");
    if (fixed !== null) progress.current = Number(fixed);

    // After the plane leaves: daylight fades in, then the intro rises.
    const tl = gsap.timeline({ paused: true });
    tl.set({}, {}, 1)
      // the plane leaves, and a fresh sheet of paper slides up over the desk
      .fromTo(
        daylight.current,
        { autoAlpha: 1, yPercent: 108, rotation: 2.5 },
        { yPercent: 0, rotation: 0, duration: 0.085, ease: "power2.inOut" },
        0.765,
      )
      .fromTo(
        intro.current,
        { autoAlpha: 0, y: 70 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: "power2.out" },
        0.835,
      )
      // then the highlighter swipes across the three phrases
      .fromTo(
        intro.current?.querySelectorAll("[data-hl]") ?? [],
        { backgroundSize: "0% 70%" },
        { backgroundSize: "100% 70%", duration: 0.03, stagger: 0.025, ease: "power2.out" },
        0.88,
      );

    // The fold story: one line per fold, and each line moves the way its fold does.
    //   1. the top corners fold down   -> words flip down from above, hinged at the top
    //   2. the edges fold in            -> words slide out from under the paper, from the right
    //   3. the sheet folds in half      -> words turn over like a page, hinged on the left
    //   4. the wings open               -> words fan out from the middle, then trail the plane
    const FOLD_START = 0.06;
    const FOLD_STEP = (0.72 - FOLD_START) / 4;
    const lines = Array.from(track.current?.querySelectorAll<HTMLElement>("[data-story-line]") ?? []);
    const IN = FOLD_STEP * 0.42;
    const OUT = FOLD_STEP * 0.26;
    const moves: [gsap.TweenVars, gsap.TweenVars, gsap.TweenVars][] = [
      // from, to, out
      [
        { rotationX: -95, yPercent: -30, transformOrigin: "50% 0%", autoAlpha: 0 },
        { rotationX: 0, yPercent: 0, autoAlpha: 1 },
        { rotationX: 95, yPercent: 20, autoAlpha: 0, transformOrigin: "50% 100%" },
      ],
      [
        { xPercent: 140, skewX: -18, autoAlpha: 0 },
        { xPercent: 0, skewX: 0, autoAlpha: 1 },
        { xPercent: -130, skewX: 14, autoAlpha: 0 },
      ],
      [
        { rotationY: -105, transformOrigin: "0% 50%", autoAlpha: 0 },
        { rotationY: 0, autoAlpha: 1 },
        { rotationY: 105, transformOrigin: "100% 50%", autoAlpha: 0 },
      ],
      [
        { scale: 0.2, rotation: (i: number) => (i % 2 ? 22 : -22), y: 40, autoAlpha: 0 },
        { scale: 1, rotation: 0, y: 0, autoAlpha: 1 },
        {},
      ],
    ];
    lines.forEach((line, i) => {
      const words = line.querySelectorAll("[data-story-word]");
      const count = line.querySelector("[data-story-count]");
      const at = FOLD_START + i * FOLD_STEP + (i === 0 ? 0.045 : 0);
      const [from, to, out] = moves[i] ?? moves[0];
      tl.set(line, { autoAlpha: 1 }, at - 0.005)
        .fromTo(words, from, { ...to, duration: IN, stagger: FOLD_STEP * 0.05, ease: "power3.out" }, at)
        .fromTo(count, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: FOLD_STEP * 0.25, ease: "power2.out" }, at);
      if (i < lines.length - 1) {
        tl.to(words, { ...out, duration: OUT, stagger: FOLD_STEP * 0.035, ease: "power2.in" }, at + FOLD_STEP * 0.74)
          .to(count, { autoAlpha: 0, duration: FOLD_STEP * 0.2 }, at + FOLD_STEP * 0.76)
          .set(line, { autoAlpha: 0 }, at + FOLD_STEP * 1.02);
      }
    });

    // The last line, "then let it fly.", trails behind the plane once it takes off:
    // it chases a point just behind the plane's tail, a little late, like a banner.
    const last = lines[lines.length - 1];
    const trail = { x: 0, y: 0, on: false };
    const follow = () => {
      if (!last) return;
      const p = progress.current;
      const flying = THREE_RANGE(p, 0.72, 0.76);
      if (flying <= 0 || !planeScreen.ready) {
        if (trail.on) {
          gsap.set(last, { x: 0, y: 0, rotation: 0 });
          trail.on = false;
        }
        return;
      }
      const box = last.getBoundingClientRect();
      const stageBox = track.current!.querySelector<HTMLElement>("[data-stage]")!.getBoundingClientRect();
      // where the line sits with no offset
      const restX = box.left - stageBox.left - trail.x;
      const restY = box.top - stageBox.top - trail.y;
      const wantX = planeScreen.x - box.width - 70 - restX;
      const wantY = planeScreen.y + 40 - restY;
      if (!trail.on) {
        trail.x = 0;
        trail.y = 0;
        trail.on = true;
      }
      const k = 0.12;
      trail.x += (wantX * flying - trail.x) * k;
      trail.y += (wantY * flying - trail.y) * k;
      gsap.set(last, { x: trail.x, y: trail.y, rotation: -10 * flying, autoAlpha: 1 - THREE_RANGE(p, 0.8, 0.84) });
    };
    gsap.ticker.add(follow);

    const show = (p: number) => {
      progress.current = p;
      tl.progress(p);
      setSurface(p < 0.84 ? deskSurface : "light");
    };

    if (fixed !== null) {
      show(Number(fixed));
      return () => {
        tl.kill();
        gsap.ticker.remove(follow);
      };
    }

    const onScreen = ScrollTrigger.create({
      trigger: track.current,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => setLive(self.isActive),
    });

    const st = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => show(self.progress),
      onLeave: () => setSurface("light"),
      onEnterBack: () => setSurface(deskSurface),
    });
    show(st.progress);

    return () => {
      st.kill();
      onScreen.kill();
      gsap.ticker.remove(follow);
      tl.kill();
      setSurface("light");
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
      <div className={s.stage} data-time={time} data-stage>
        {mode === "3d" ? (
          <Canvas
            className={s.canvas}
            flat
            shadows="variance"
            dpr={[1, 1.75]}
            frameloop={live ? "always" : "never"}
            camera={{ position: [0, 6.4, 3.3], fov: 30 }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            onCreated={() => {
              // wait for the fonts (they're printed on the paper) and two drawn frames
              document.fonts.ready.then(() =>
                requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => setReady(true), 250))),
              );
            }}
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
        {mode === "3d" && <FoldStory />}
        <div className={s.loader} data-done={ready || undefined} aria-hidden="true">
          <svg viewBox="0 0 220 40" className={s.loaderLine}>
            <path d="M6 24 C 50 6, 80 34, 120 18 S 190 10, 214 22" />
          </svg>
          <p className="pen">laying out the desk</p>
        </div>

        <div ref={daylight} className={s.daylight} aria-hidden="true" />
        <div ref={intro} className={s.intro}>
          <Intro />
        </div>
      </div>
    </section>
  );
}
