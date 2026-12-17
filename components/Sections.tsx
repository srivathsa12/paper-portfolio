// The real content of the site, as plain HTML.
// The folding 3D paper is drawn on top of these later; if 3D ever fails,
// these sections still show everything.

import { site } from "@/content/site";
import { projects } from "@/content/projects";
import WorkStack from "./WorkStack";
import ContactLetter from "./ContactLetter";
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
    <section id="work" className={s.work} data-unfold aria-labelledby="work-title" data-scene="stack">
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

export { default as About } from "./about/About";

export function Letter() {
  return (
    <section id="contact" className={s.contact} data-unfold aria-labelledby="contact-title" data-scene="letter">
      <div className="wrap">
        <ContactLetter />
      </div>
    </section>
  );
}
