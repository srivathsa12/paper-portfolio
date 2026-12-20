"use client";

// The first scene of the home page.
// Night: your name is printed on a sheet of graph paper lying on a desk under a lamp.
// Scroll, and the sheet folds into a paper plane, lifts off and flies away.
// Then the light comes on (the page turns to daylight graph paper) and the intro appears.
//
// If the device can't draw 3D, or the visitor turned motion off,
// the plain HTML hero is shown instead.

import { heroP } from "@/lib/heroTime";
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import DeskScene from "@/components/paper/DeskScene";
import { setDeskLabel } from "@/components/paper/DeskObjects";
import FoldStory from "./FoldStory";

import { daytimeNow, type Daytime } from "@/lib/daytime";
import { Hero } from "@/components/Sections";
import { site } from "@/content/site";
import s from "./Journey.module.css";

gsap.registerPlugin(ScrollTrigger);

function canDraw3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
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

// The blue-pen trail beside the intro. As the highlighter swipes across the
// statement, a small pen plane flies in along this route, drawing the dotted
// trail behind it, loops once, climbs out in a long S and curls over at the
// top, then keeps gently hovering, nose pointing on down the page.
const TRAIL =
  "M20 380 C 110 392, 205 372, 250 318 C 292 268, 282 196, 226 186 C 170 176, 138 232, 162 276 C 194 330, 300 334, 360 290 C 398 262, 404 214, 430 182 C 448 160, 470 150, 492 146";
function Trail() {
  return (
    <svg className={s.trail} viewBox="0 0 520 420" aria-hidden="true" data-trail-svg>
      <defs>
        <mask
          id="trail-drawn"
          maskUnits="userSpaceOnUse"
          x="-40"
          y="-40"
          width="600"
          height="500"
        >
          <path
            data-trail-mask
            d={TRAIL}
            fill="none"
            stroke="#fff"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </mask>
      </defs>
      <path
        data-trail
        d={TRAIL}
        mask="url(#trail-drawn)"
        fill="none"
        stroke="var(--pen)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 14"
      />
      <g data-trail-plane transform="translate(498 186) rotate(180)">
        <g className={s.hover}>
          <path
            d="M0 -30 L-16 18 L0 6 L16 18 Z M0 -30 L0 6"
            fill="none"
            stroke="var(--pen)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}

function Intro() {
  return (
    <div className={s.introInner}>
      <div className={s.introText}>
        {/* earlier tries at this line, crossed out by the plane as it passes */}
        <ul className={s.drafts} aria-label="Earlier drafts of this line">
          {site.introDrafts.map((d) => (
            <li key={d.text}>
              <del className={s.draft} data-draft>
                {d.text}
              </del>
              {d.note ? <span className={`pen ${s.draftNote}`} data-draft-note>{d.note}</span> : null}
            </li>
          ))}
        </ul>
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
  const [covered, setCovered] = useState(false); // true once the daylight sheet hides the desk: stop drawing
  const coveredNow = useRef(false);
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
        {
          backgroundSize: "100% 70%",
          duration: 0.03,
          stagger: 0.012,
          ease: "power2.out",
        },
        0.862,
      );

    // The fold story, choreographed to the real folds of the paper.
    // The paper's fold k runs from FOLD_START + k*STEP to the next step (see
    // PaperPlane). For each fold: its line arrives as the fold begins, its
    // diagram's arrow draws while the paper moves and the flap settles as the
    // fold completes, and the line leaves just before the next fold starts.
    const FOLD_START = 0.06;
    const STEP = (0.72 - FOLD_START) / 4;
    const lines = Array.from(
      track.current?.querySelectorAll<HTMLElement>("[data-story-line]") ?? [],
    );
    const motions: [gsap.TweenVars, gsap.TweenVars][] = [
      // 1. top corners fold down: words flip down from above, hinged at the top
      [
        { rotationX: -90, y: -20, transformOrigin: "50% 0%", autoAlpha: 0 },
        { rotationX: 70, y: 16, transformOrigin: "50% 100%", autoAlpha: 0 },
      ],
      // 2. edges fold in: words slide out from the paper's side, from the right
      [
        { x: 90, skewX: -14, autoAlpha: 0 },
        { x: -70, skewX: 10, autoAlpha: 0 },
      ],
      // 3. folded in half: words turn over like a page, hinged on the left
      [
        { rotationY: -100, transformOrigin: "0% 50%", autoAlpha: 0 },
        { rotationY: 90, transformOrigin: "100% 50%", autoAlpha: 0 },
      ],
      // 4. wings open: words fan out from the middle
      [
        {
          scale: 0.3,
          rotation: (i: number) => (i % 2 ? 18 : -18),
          y: 30,
          autoAlpha: 0,
        },
        {},
      ],
    ];
    lines.forEach((line, i) => {
      const words = line.querySelectorAll("[data-story-word]");
      const step = line.querySelector(":scope > div");
      const arrows = line.querySelectorAll("[data-d-arrow]");
      const flap = line.querySelector("[data-d-flap]");
      const after = line.querySelector("[data-d-after]");
      const a0 = FOLD_START + i * STEP + (i === 0 ? 0.025 : 0); // the first waits for the desk to clear
      const [from, out] = motions[i] ?? motions[0];

      tl.set(line, { autoAlpha: 1 }, a0)
        // the step diagram arrives first, then the words, one after another
        .fromTo(
          step,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: STEP * 0.18, ease: "power2.out" },
          a0,
        )
        .fromTo(
          words,
          from,
          {
            rotationX: 0,
            rotationY: 0,
            rotation: 0,
            x: 0,
            y: 0,
            skewX: 0,
            scale: 1,
            autoAlpha: 1,
            duration: STEP * 0.3,
            stagger: STEP * 0.06,
            ease: "power3.out",
          },
          a0 + STEP * 0.06,
        )
        // the diagram moves with the real paper
        .fromTo(
          arrows,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: STEP * 0.7, ease: "none" },
          FOLD_START + i * STEP,
        )
        .to(
          flap,
          { opacity: 0, duration: STEP * 0.45, ease: "none" },
          FOLD_START + i * STEP + STEP * 0.4,
        )
        .to(
          after,
          { opacity: 1, duration: STEP * 0.45, ease: "none" },
          FOLD_START + i * STEP + STEP * 0.4,
        );

      if (i < lines.length - 1) {
        const leave = FOLD_START + (i + 1) * STEP - STEP * 0.16;
        tl.to(
          words,
          {
            ...out,
            duration: STEP * 0.14,
            stagger: STEP * 0.02,
            ease: "power2.in",
          },
          leave,
        )
          .to(
            step,
            { autoAlpha: 0, y: -10, duration: STEP * 0.12 },
            leave + STEP * 0.04,
          )
          .set(line, { autoAlpha: 0 }, leave + STEP * 0.17);
      } else {
        // "then let it fly.": as the plane takes off up and to the right, the
        // words are caught in its wake and drift away down and to the left,
        // the word nearest the plane first. They never cross its path.
        tl.to(step, { autoAlpha: 0, x: -30, duration: 0.03 }, 0.725).to(
          Array.from(words).reverse(),
          {
            x: (k: number) => -60 - k * 30,
            y: (k: number) => 50 + k * 18,
            rotation: (k: number) => -8 - k * 5,
            autoAlpha: 0,
            duration: 0.05,
            stagger: 0.012,
            ease: "power2.in",
          },
          0.728,
        );
      }
    });

    // One smoothed progress drives everything (paper, camera, words), so the
    // text and the folding stay locked together instead of drifting apart.
    const target = { value: 0, smooth: 0 };
    const glide = () => {
      if (target.smooth === target.value) return;
      const dt = Math.min(gsap.ticker.deltaRatio() / 60, 0.1);
      const next =
        target.smooth +
        (target.value - target.smooth) * (1 - Math.exp(-5 * dt));
      if (Math.abs(next - target.smooth) < 1e-5 && next !== target.value)
        return;
      target.smooth =
        Math.abs(target.value - next) < 1e-5 ? target.value : next;
      show(target.smooth);
    };

    // The intro's pen plane flies its dotted route while the highlighter swipes.
    const trail = track.current?.querySelector<SVGPathElement>("[data-trail]");
    const trailMask =
      track.current?.querySelector<SVGPathElement>("[data-trail-mask]");
    const trailPlane =
      track.current?.querySelector<SVGGElement>("[data-trail-plane]");
    // the drawn trail can't be measured while it isn't rendered (hidden on small
    // screens, or replaced by the tour plane): then it's simply skipped
    let L = 0;
    try {
      L = trail?.getTotalLength() ?? 0;
    } catch {
      L = 0;
    }
    if (trail && trailMask && trailPlane && L > 0) {
      trailMask.style.strokeDasharray = `${L} ${L}`;
      const fly = { t: 0 };
      const put = () => {
        const at = Math.max(1, fly.t * L);
        const pt = trail.getPointAtLength(at);
        const back = trail.getPointAtLength(Math.max(0, at - 3));
        // the plane drawing points "up" (nose at -y), so add 90°
        const angle =
          (Math.atan2(pt.y - back.y, pt.x - back.x) * 180) / Math.PI + 90;
        trailPlane.setAttribute(
          "transform",
          `translate(${pt.x} ${pt.y}) rotate(${angle})`,
        );
        trailMask.style.strokeDashoffset = String(L * (1 - fly.t));
        if (fly.t >= 0.999) trailPlane.dataset.landed = "";
        else delete trailPlane.dataset.landed;
      };
      put();
      tl.to(
        fly,
        { t: 1, duration: 0.05, ease: "none", onUpdate: put },
        0.9,
      );
    }

    const show = (p: number) => {
      progress.current = p;
      // once the daylight sheet has slid all the way over the 3D desk, stop drawing it
      const hidden = p > 0.86;
      if (hidden !== coveredNow.current) {
        coveredNow.current = hidden;
        setCovered(hidden);
      }
      tl.progress(p);
      setSurface(p < 0.84 ? deskSurface : "light");
    };

    if (fixed !== null) {
      show(Number(fixed));
      return () => {
        tl.kill();
      };
    }

    gsap.ticker.add(glide);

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
      onUpdate: (self) => (target.value = heroP(self.progress)),
      onLeave: () => setSurface("light"),
      onEnterBack: () => setSurface(deskSurface),
    });
    target.value = target.smooth = heroP(st.progress);
    show(target.value);

    return () => {
      st.kill();
      onScreen.kill();
      gsap.ticker.remove(glide);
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
    <section
      ref={track}
      data-tour-hero
      className={s.track}
      aria-labelledby="hero-title"
      data-scene="hero"
    >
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
            frameloop={live && !covered ? "always" : "never"}
            // hidden too, not just paused: the browser then skips it entirely
            style={{ visibility: covered ? "hidden" : "visible" }}
            camera={{ position: [0, 6.4, 3.3], fov: 30 }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            onCreated={() => {
              // wait for the fonts (they're printed on the paper) and two drawn frames
              document.fonts.ready.then(() =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() =>
                    setTimeout(() => setReady(true), 250),
                  ),
                ),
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
        <div
          className={s.loader}
          data-done={ready || undefined}
          aria-hidden="true"
        >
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
