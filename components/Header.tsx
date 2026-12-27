"use client";

// The top bar, lined up with the page's content edges.
// Left: the paper-plane mark and your name. Middle: Work, About, Contact,
// with a blue pen line under the section you're reading. Right: Bengaluru
// time and the "Lay it flat" button (or press F). On phones the links move
// into a menu.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { PlaneMark, SheetFoldIcon, DaytimeIcon, MenuToggleIcon } from "./Icons";
import { bengaluruHour } from "@/lib/daytime";
import { SnowButton } from "./snow/Snow";
import styles from "./Header.module.css";

const SECTIONS = [
  { id: "work", label: "Work" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

function useLocalTime() {
  const [time, setTime] = useState("");
  const [night, setNight] = useState(false);
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: site.timeZone,
      }).format(new Date());
    const tick = () => {
      setTime(format());
      const h = bengaluruHour();
      setNight(h < 6 || h >= 18);
    };
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, []);
  return { time, night };
}

// Which section is in the middle of the screen right now.
function useCurrentSection(path: string) {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const found = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (found.length === 0) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(e.target.id);
          else if (e.target.id === "work" && e.boundingClientRect.top > 0) setCurrent(null);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    found.forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [path]);
  return path.startsWith("/work/") ? "work" : current;
}

export default function Header() {
  const path = usePathname();
  const router = useRouter();
  const { time, night } = useLocalTime();
  const current = useCurrentSection(path);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const isFlat = path === "/flat";
  const base = isFlat ? "/flat" : "/";

  // A solid paper bar appears once you start scrolling.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // F switches views; Escape closes the phone menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable], dialog")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "f" || e.key === "F") router.push(isFlat ? "/" : "/flat");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFlat, router]);

  return (
    <header className={styles.bar} data-scrolled={scrolled || undefined} data-open={open || undefined}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label={`${site.name}, home`} onClick={() => setOpen(false)}>
          <PlaneMark className={styles.mark} />
          <span className={styles.name}>{site.name}</span>
        </Link>

        <nav aria-label="Primary" className={styles.nav}>
          {SECTIONS.map((s) => (
            <Link
              key={s.id}
              href={`${base}#${s.id}`}
              className={styles.navLink}
              aria-current={current === s.id ? "location" : undefined}
            >
              {s.label}
            </Link>
          ))}
        </nav>

        <div className={styles.right}>
          <span className={styles.time} title={night ? "Night in Bengaluru" : "Daytime in Bengaluru"}>
            {time && <DaytimeIcon className={styles.sun} night={night} />}
            <span className="sr-only">Local time in </span>Bengaluru{" "}
            <span className={styles.clock}>{time}</span>
          </span>
          <Link
            href={isFlat ? "/" : "/flat"}
            className={styles.flat}
            aria-keyshortcuts="F"
            aria-label={isFlat ? "Fold it back" : "Lay it flat"}
          >
            <SheetFoldIcon className={styles.icon} folded={isFlat} />
            <span>{isFlat ? "Fold it back" : "Lay it flat"}</span>
            <kbd className={styles.kbd} aria-hidden="true">
              F
            </kbd>
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls="phone-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <MenuToggleIcon className={styles.menuIcon} />
          </button>
        </div>
      </div>

      <div id="phone-menu" className={styles.panel} hidden={!open}>
        {SECTIONS.map((s) => (
          <Link key={s.id} href={`${base}#${s.id}`} className={styles.panelLink} onClick={() => setOpen(false)}>
            {s.label}
          </Link>
        ))}
        <p className={styles.panelContact}>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          {site.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          ))}
        </p>
        <SnowButton className={styles.panelSnow} onOpen={() => setOpen(false)} />
        <p className={styles.panelMeta}>Bengaluru {time}</p>
      </div>
    </header>
  );
}
