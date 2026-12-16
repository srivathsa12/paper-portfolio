// The real content of the site, as plain HTML.
// The folding 3D paper is drawn on top of these later; if 3D ever fails,
// these sections still show everything.

import { site } from "@/content/site";
import { projects } from "@/content/projects";
import Image from "next/image";
import WorkStack from "./WorkStack";
import AboutFlight from "./AboutFlight";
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
        <WorkStack />
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className={s.about} aria-labelledby="about-title" data-scene="crane">
      <div className={`wrap ${s.aboutGrid}`}>
        <div className={s.aboutSide}>
          <h2 id="about-title" data-reveal>
            About
          </h2>
          {site.about.map((line) => (
            <p key={line} className={s.aboutLead} data-reveal>
              {line}
            </p>
          ))}
          <figure className={s.polaroid} data-reveal>
            <Image src="/me/about-photo.webp" alt={`${site.name}, sitting in the college common room`} width={480} height={600} sizes="260px" />
            <figcaption className="pen">college, 2026</figcaption>
          </figure>
        </div>

        <div className={s.aboutMain}>
          <AboutFlight>
            <ol className={s.flight}>
              {site.milestones.map((m) => (
                <li key={m.title} className={s.stop} data-stop>
                  <p className={s.when}>{m.when}</p>
                  <h3 className={s.stopTitle}>{m.title}</h3>
                  <p className={s.stopText}>{m.text}</p>
                </li>
              ))}
            </ol>
          </AboutFlight>

          <div className={s.learning} data-reveal>
            <h3 className={s.learningTitle}>What I&rsquo;m learning now</h3>
            <ul className={s.learnList}>
              {site.learning.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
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
