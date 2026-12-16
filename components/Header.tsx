"use client";

// The top bar: your name, the menu, the local time and the "Lay it flat" button.
// Press F anywhere to switch between the folded journey and the flat page.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import styles from "./Header.module.css";

function useLocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: site.timeZone,
      }).format(new Date());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTime(format());
    const id = setInterval(() => setTime(format()), 20_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function Header() {
  const path = usePathname();
  const router = useRouter();
  const time = useLocalTime();
  const isFlat = path === "/flat";
  const base = isFlat ? "/flat" : "/";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "f" || e.key === "F") router.push(isFlat ? "/" : "/flat");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFlat, router]);

  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.name} aria-label={`${site.name}, home`}>
        {site.shortName}
        <span className={styles.dot} aria-hidden="true" />
      </Link>

      <nav aria-label="Primary" className={styles.nav}>
        <Link className="pen-link" href={`${base}#work`}>Work</Link>
        <Link className="pen-link" href={`${base}#about`}>About</Link>
        <Link className="pen-link" href={`${base}#contact`}>Contact</Link>
      </nav>

      <div className={styles.right}>
        <span className={styles.time} aria-label={`Local time in Bengaluru: ${time}`}>
          BLR {time}
        </span>
        <Link
          href={isFlat ? "/" : "/flat"}
          className={styles.flat}
          aria-keyshortcuts="F"
        >
          {isFlat ? "Fold it back" : "Lay it flat"}
          <kbd className={styles.kbd}>F</kbd>
        </Link>
      </div>
    </header>
  );
}
