"use client";

// The Work section.
// Left: the project names. Right: a stack of graph-paper sheets.
// On a computer the section holds still while you scroll through it: every
// project gets the same stretch of scroll (60% of a screen), so you flip
// through the stack one sheet at a time, at an even pace, and can't overshoot.
// The tour plane rides a dotted rail between the names and the stack, pointing
// at the project you're on, and glides down to the next one just before its
// sheet is laid on top. On phones every project is shown as its own sheet.
// Laid flat, nothing is pinned: it's a plain list, and pointing at a name (or
// tabbing to it) puts its sheet on top.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "@/content/projects";
import ProjectArt from "./ProjectArt";
import LiveSheet from "./live/LiveSheet";
import { openSheet } from "./SheetCover";
import SnowCap from "./snow/SnowCap";
import s from "./WorkStack.module.css";

export default function WorkStack({ head, flat = false }: { head?: React.ReactNode; flat?: boolean }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const prev = useRef(0);
  const stack = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLLIElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  // the stack leans towards the pointer, as if you were lifting its corner
  useEffect(() => {
    const el = tilt.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      // hold the sheet flat while you're using the working piece on it
      if ((e.target as Element).closest?.("[data-live]")) return leave();
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
      el.style.setProperty("--tx", `${(-y * 8).toFixed(2)}deg`);
      el.style.setProperty("--ty", `${(x * 10).toFixed(2)}deg`);
    };
    const leave = () => {
      el.style.setProperty("--tx", "0deg");
      el.style.setProperty("--ty", "0deg");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  const router = useRouter();

  // Open a project: the top sheet grows to fill the screen, then the page loads.
  const open = (slug: string, e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return; // new-tab clicks work as normal
    const href = `/work/${slug}`;
    // drop "#work" from the address we're leaving: with it, the Back button would
    // jump to the top of the section instead of the project you were on
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
    const from = top.current;
    if (!from || from.offsetParent === null) return; // phones: plain link
    e?.preventDefault();
    openSheet(from, () => router.push(href));
  };

  // Which project you're on comes from the scroll.
  // Computer: the section is pinned, and the pinned stretch is split evenly
  // between the projects. Phone: the row under the middle of the screen.
  useEffect(() => {
    const el = track.current;
    const rows = list.current?.querySelectorAll<HTMLElement>("[data-row]");
    if (!el || !rows || flat) return;
    const pinned = window.matchMedia("(min-width: 861px)");
    let watch: IntersectionObserver | null = null;
    let st: ScrollTrigger | null = null;
    const setup = () => {
      watch?.disconnect();
      st?.kill();
      if (pinned.matches) {
        gsap.registerPlugin(ScrollTrigger);
        st = ScrollTrigger.create({
          trigger: el,
          start: "top top+=76",
          end: "bottom bottom",
          onUpdate: (self) => {
            const n = projects.length;
            el.style.setProperty("--p", self.progress.toFixed(4));
            setActive(Math.min(n - 1, Math.floor(self.progress * n)));
          },
        });
      } else {
        watch = new IntersectionObserver(
          (entries) => {
            for (const e of entries)
              if (e.isIntersecting)
                setActive(Number((e.target as HTMLElement).dataset.row));
          },
          { rootMargin: "-49.5% 0px -49.5% 0px" },
        );
        rows.forEach((r) => watch?.observe(r));
      }
    };
    setup();
    pinned.addEventListener("change", setup);
    return () => {
      pinned.removeEventListener("change", setup);
      watch?.disconnect();
      st?.kill();
    };
  }, [flat]);

  // Tabbing to a name scrolls to that project's stretch (computer only).
  const goTo = (i: number) => {
    const el = track.current;
    if (!el || flat || !window.matchMedia("(min-width: 861px)").matches)
      return setActive(i);
    const range = el.offsetHeight - (window.innerHeight - 76);
    const top = el.getBoundingClientRect().top + window.scrollY - 76;
    const y = top + ((i + 0.35) / projects.length) * range;
    const lenis = (
      window as unknown as {
        __lenis?: { scrollTo: (y: number, o?: object) => void };
      }
    ).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 0.9 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  // Lay the new sheet down on the stack.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const forward = active >= prev.current;
    prev.current = active;
    if (
      !top.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    // flicking through the stack: going down the list, the next sheet is dealt
    // in from the lower right; going back up, it's pulled in from the upper left
    gsap.fromTo(
      top.current,
      forward
        ? {
            x: 140,
            y: 70,
            rotation: 9,
            rotationY: -18,
            autoAlpha: 0,
            transformPerspective: 1200,
          }
        : {
            x: -120,
            y: -60,
            rotation: -8,
            rotationY: 18,
            autoAlpha: 0,
            transformPerspective: 1200,
          },
      {
        x: 0,
        y: 0,
        rotation: 0,
        rotationY: 0,
        autoAlpha: 1,
        duration: 0.6,
        ease: "power3.out",
        overwrite: true,
      },
    );
  }, [active]);

  // The stack is dealt onto the desk as the section scrolls in.
  useEffect(() => {
    const el = stack.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const sheets = el.querySelectorAll("[data-deal]");
    const tween = gsap.fromTo(
      sheets,
      {
        x: (i) => 260 - i * 40,
        y: (i) => 260 - i * 50,
        rotation: (i) => 18 - i * 6,
        autoAlpha: 0,
      },
      {
        x: 0,
        y: 0,
        rotation: 0,
        autoAlpha: 1,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el.closest("section") ?? el,
          start: "top 85%",
          end: "top 15%",
          scrub: 0.5,
        },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  const p = projects[active];

  return (
    <div
      ref={track}
      className={flat ? `${s.track} ${s.flat}` : s.track}
      data-work-track
      style={{ "--n": projects.length } as React.CSSProperties}
    >
      <div className={s.stage}>
        {head}
        <div className={s.work}>
          <ol ref={list} className={s.list}>
            {/* the dotted rail the tour plane rides, inked in as you go */}
            <li
              className={s.rail}
              aria-hidden="true"
              ref={marker}
              data-tour-marker
            />
            {projects.map((item, i) => (
              <li
                key={item.slug}
                data-row={i}
                className={s.row}
                data-active={i === active || undefined}
                onPointerEnter={flat ? (e) => e.pointerType === "mouse" && setActive(i) : undefined}
                style={{ "--c": item.color } as React.CSSProperties}
              >
                <Link
                  href={`/work/${item.slug}`}
                  className={s.link}
                  onFocus={() => goTo(i)}
                  onClick={(e) => open(item.slug, e)}
                >
                  <span className={s.title}>{item.title}</span>
                  <span className={s.kind}>{item.kind}</span>
                </Link>
                {/* on phones the drawing sits under the name; tapping it opens the
                    project too (the name above is the link for screen readers) */}
                <div
                  className={`graph ${s.mobileSheet}`}
                  aria-hidden="true"
                  onClick={(e) => e.currentTarget.parentElement?.querySelector("a")?.click()}
                >
                  <SnowCap depth={16} />
                  <ProjectArt slug={item.slug} className={s.art} />
                  <p className={s.short}>{item.short}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* the stack: the names above are the way in for screen readers; the
              working piece on the top sheet is usable by keyboard too */}
          <div ref={tilt} className={s.stackWrap}>
            <div ref={stack} className={s.stack}>
              <div className={s.deal} data-deal aria-hidden="true">
                <div className={`graph ${s.sheet} ${s.under2}`} />
              </div>
              <div className={s.deal} data-deal aria-hidden="true">
                <div className={`graph ${s.sheet} ${s.under1}`} />
              </div>
              <div className={s.deal} data-deal>
                <div
                  ref={top}
                  key={p.slug}
                  className={`graph ${s.sheet} ${s.top}`}
                  style={{ "--c": p.color } as React.CSSProperties}
                  onClick={(e) => open(p.slug, e)}
                >
                  <SnowCap depth={24} />
                  <p className={s.sheetKind} aria-hidden="true">
                    {p.kind}, {p.year}
                  </p>
                  <LiveSheet key={p.slug} slug={p.slug} title={p.title} className={s.art} />
                  <p className={s.sheetTitle} aria-hidden="true">{p.title}</p>
                  <p className={s.short} aria-hidden="true">{p.short}</p>
                  <p className={`pen ${s.open}`} aria-hidden="true">click the sheet to open it</p>
                </div>
              </div>
              <p className={`pen ${s.counter}`} aria-hidden="true">
                sheet {active + 1} of {projects.length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
