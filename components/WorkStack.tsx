"use client";

// The Work section.
// Left: the project names, set big. Right: a stack of graph-paper sheets.
// Point at a name (or scroll past it) and that project's sheet is laid on top
// of the stack, with a blue-pen drawing, one short line and a link.
// On phones every project is shown as its own sheet instead.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { projects } from "@/content/projects";
import ProjectArt from "./ProjectArt";
import ScreenReveal from "./ScreenReveal";
import { openSheet } from "./SheetCover";
import s from "./WorkStack.module.css";

export default function WorkStack() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const prev = useRef(0);
  const stack = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLLIElement>(null);
  const tilt = useRef<HTMLDivElement>(null);

  // move the plane marker to the active row
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>(`[data-row="${active}"] .${s.title}`);
    const m = marker.current;
    if (!row || !m || !list.current) return;
    const y = row.getBoundingClientRect().top - list.current.getBoundingClientRect().top + row.offsetHeight / 2 - 15;
    m.style.transform = `translate(-46px, ${y}px) rotate(${active % 2 ? 8 : -8}deg)`;
  }, [active]);

  // the stack leans towards the pointer, as if you were lifting its corner
  useEffect(() => {
    const el = tilt.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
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
  const pointing = useRef(false); // true while the mouse is over the list
  const router = useRouter();

  // Open a project: the top sheet grows to fill the screen, then the page loads.
  const open = (slug: string, e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return; // new-tab clicks work as normal
    const href = `/work/${slug}`;
    const from = top.current;
    if (!from || from.offsetParent === null) return; // phones: plain link
    e?.preventDefault();
    openSheet(from, () => router.push(href));
  };

  // While scrolling, the row under the middle line of the screen becomes active
  // (a thin band, so exactly one row at a time: the one the tour plane is crossing).
  useEffect(() => {
    const rows = list.current?.querySelectorAll<HTMLElement>("[data-row]");
    if (!rows) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // the mouse wins: scrolling only changes the sheet when you're not pointing at a name
          if (e.isIntersecting && !pointing.current)
            setActive(Number((e.target as HTMLElement).dataset.row));
        }
      },
      { rootMargin: "-49.5% 0px -49.5% 0px" },
    );
    rows.forEach((r) => watch.observe(r));
    return () => watch.disconnect();
  }, []);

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
    <div className={s.work}>
      <ol
        ref={list}
        className={s.list}
        onMouseEnter={() => (pointing.current = true)}
        onMouseLeave={() => (pointing.current = false)}
      >
        {/* a small pen plane glides down the list to the project you're on */}
        <li className={s.marker} aria-hidden="true" ref={marker} data-tour-marker>
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
            <path d="M11 13.2 21.5 3" />
          </svg>
        </li>
        {projects.map((item, i) => (
          <li
            key={item.slug}
            data-row={i}
            className={s.row}
            data-active={i === active || undefined}
            style={{ "--c": item.color } as React.CSSProperties}
          >
            <Link
              href={`/work/${item.slug}`}
              className={s.link}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={(e) => open(item.slug, e)}
            >
              <span className={s.title}>{item.title}</span>
              <span className={s.kind}>{item.kind}</span>
            </Link>
            {/* on phones the drawing sits under the name */}
            <div className={s.mobileSheet} aria-hidden="true">
              <ProjectArt slug={item.slug} className={s.art} />
              <p className={s.short}>{item.short}</p>
            </div>
          </li>
        ))}
      </ol>

      <div ref={tilt} className={s.stackWrap} aria-hidden="true">
        <div ref={stack} className={s.stack}>
          <div className={s.deal} data-deal>
            <div className={`${s.sheet} ${s.under2}`} />
          </div>
          <div className={s.deal} data-deal>
            <div className={`${s.sheet} ${s.under1}`} />
          </div>
          <div className={s.deal} data-deal>
            <div
              ref={top}
              key={p.slug}
              className={`${s.sheet} ${s.top}`}
              style={{ "--c": p.color } as React.CSSProperties}
              onClick={(e) => open(p.slug, e)}
            >
              <p className={s.sheetKind}>
                {p.kind}, {p.year}
              </p>
              <ScreenReveal
                key={p.slug}
                slug={p.slug}
                title={p.title}
                className={s.art}
              />
              <p className={s.sheetTitle}>{p.title}</p>
              <p className={s.short}>{p.short}</p>
              <p className={`pen ${s.open}`}>click the sheet to open it</p>
            </div>
          </div>
          <p className={`pen ${s.counter}`}>
            sheet {active + 1} of {projects.length}
          </p>
        </div>
      </div>
    </div>
  );
}
