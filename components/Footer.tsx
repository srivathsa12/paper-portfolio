"use client";

// The footer is the title block of an engineering drawing: the boxed table in
// the corner of every technical sheet that says who drew it, what it is, and
// how to reach them. The page above it ends in a torn paper edge.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import { getProject } from "@/content/projects";
import SnowCap from "./snow/SnowCap";
import s from "./Footer.module.css";

// A torn paper edge, drawn the same way every time.
function tornEdge() {
  let seed = 9;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let d = "M0 0 H1440 V14";
  for (let x = 1440; x > 0; x -= 8 + rand() * 14) {
    d += ` L${x.toFixed(1)} ${(8 + rand() * 12).toFixed(1)}`;
  }
  return d + " L0 14 Z";
}
const EDGE = tornEdge();

function sheetName(path: string) {
  if (path === "/") return "Home";
  if (path === "/flat") return "Laid flat";
  if (path.startsWith("/work/")) return getProject(path.slice(6))?.title ?? "Work";
  return "Not found";
}

export default function Footer() {
  const path = usePathname();

  return (
    <footer className={s.footer}>
      <svg className={s.edge} viewBox="0 0 1440 24" preserveAspectRatio="none" aria-hidden="true">
        <path d={EDGE} />
      </svg>

      <div className="wrap">
        <div className={s.block}>
          <SnowCap depth={20} />
          <div className={`${s.cell} ${s.title}`}>
            <span className={s.label}>Title</span>
            <span className={s.big}>Portfolio of {site.name}</span>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Drawn by</span>
            <span className={s.value}>{site.name}</span>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Sheet</span>
            <span className={s.value}>{sheetName(path)}</span>
          </div>

          <div className={`${s.cell} ${s.wide}`}>
            <span className={s.label}>Write to</span>
            <a className={`pen-link ${s.value}`} href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Elsewhere</span>
            <span className={s.links}>
              {site.links.map((l) => (
                <a key={l.href} className={`pen-link ${s.value}`} href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                </a>
              ))}
            </span>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Location</span>
            <span className={s.value}>{site.location}</span>
          </div>

          <div className={`${s.cell} ${s.wide}`}>
            <span className={s.label}>Built with</span>
            <span className={s.value}>Next.js, React Three Fiber, GSAP and Lenis</span>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Scale</span>
            <span className={s.value}>1 : 1</span>
          </div>
          <div className={s.cell}>
            <span className={s.label}>Date</span>
            <span className={s.value}>2026</span>
          </div>
        </div>

        <p className={s.base}>
          <span className="pen">thanks for reading all the way down</span>
          <small className={s.copyright}>{site.copyright}</small>
          <Link href="#main" className={`pen-link ${s.top}`}>
            Back to the top
          </Link>
        </p>
      </div>
      <SnowCap depth={34} floor />
    </footer>
  );
}
