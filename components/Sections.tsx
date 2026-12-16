// The real content of the site, as plain HTML.
// The folding 3D paper is drawn on top of these later; if 3D ever fails,
// these sections still show everything.

import Link from "next/link";
import { site } from "@/content/site";
import { projects } from "@/content/projects";
import s from "./Sections.module.css";

export function Hero({ compact = false }: { compact?: boolean }) {
  return (
    <section className={compact ? s.heroCompact : s.hero} aria-labelledby="hero-title" data-scene="hero">
      <div className="wrap">
        <p className={s.kicker}>
          <span className="pen">{site.role}</span>
        </p>
        <h1 id="hero-title" className={s.heroTitle}>
          {site.name}
        </h1>
        <p className={s.tagline}>{site.tagline}</p>
        {!compact && (
          <p className={s.hint} aria-hidden="true">
            Scroll to fold
          </p>
        )}
      </div>
    </section>
  );
}

export function Intro() {
  return (
    <section className={s.intro} aria-label="Introduction" data-scene="plane">
      <div className="wrap">
        <p className={s.lead}>{site.intro}</p>
      </div>
    </section>
  );
}

export function Work() {
  return (
    <section id="work" className={s.work} aria-labelledby="work-title" data-scene="stack">
      <div className="wrap">
        <div className={s.head}>
          <h2 id="work-title" data-reveal>
            Work
          </h2>
          <p className={s.note}>
            <span className="pen">{projects.length} sheets, newest on top</span>
          </p>
        </div>
        <ol className={s.stack}>
          {projects.map((p, i) => (
            <li key={p.slug} className={s.sheet} style={{ "--tilt": `${(i % 2 ? 1 : -1) * (0.4 + (i % 3) * 0.3)}deg` } as React.CSSProperties}>
              <Link href={`/work/${p.slug}`} className={s.sheetLink} data-sheet>
                <span className={s.sheetTop}>
                  <span className={s.kind}>{p.kind}</span>
                  <span className={s.year}>{p.year}</span>
                </span>
                <span className={s.sheetTitle}>{p.title}</span>
                <span className={s.sheetSummary}>{p.summary}</span>
                <span className={`pen ${s.fold}`}>folds into a {p.fold}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className={s.about} aria-labelledby="about-title" data-scene="crane">
      <div className={`wrap ${s.aboutGrid}`}>
        <h2 id="about-title" data-reveal>
          About
        </h2>
        <div className={s.aboutText}>
          {site.about.map((line) => (
            <p key={line} data-reveal>
              {line}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Letter() {
  return (
    <section id="contact" className={s.contact} aria-labelledby="contact-title" data-scene="letter">
      <div className="wrap">
        <article className={s.letter} data-letter>
          <p className="pen">Dear reader,</p>
          <h2 id="contact-title" className={s.letterTitle}>
            {site.closing}
          </h2>
          <p className={s.mailLine}>
            Write to me at{" "}
            <a className={`pen-link ${s.mail}`} href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </p>
          <ul className={s.links}>
            {site.links.map((l) => (
              <li key={l.href}>
                <a className="pen-link" href={l.href} target="_blank" rel="noreferrer">
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className={`pen ${s.sign}`}>— {site.shortName}, {site.location}</p>
        </article>
      </div>
    </section>
  );
}
