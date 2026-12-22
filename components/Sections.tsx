// The real content of the site, as plain HTML.
// The folding 3D paper is drawn on top of these later; if 3D ever fails,
// these sections still show everything.

import { site } from "@/content/site";
import WorkStack from "./WorkStack";
import ContactLetter from "./ContactLetter";
import RouteDoodle from "./tour/RouteDoodle";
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
        {/* the quick view: who, and how to reach him, without scrolling */}
        {compact && (
          <>
            <p className={s.facts}>{site.introMeta}</p>
            <p className={s.reach}>
              <a className="pen-link" href={`mailto:${site.email}`}>
                {site.email}
              </a>
              {site.links.map((l) => (
                <a key={l.href} className="pen-link" href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                </a>
              ))}
            </p>
          </>
        )}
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

export function Work({ flat = false }: { flat?: boolean }) {
  return (
    <section id="work" className={s.work} data-layer aria-labelledby="work-title" data-scene="stack">
      <div className="wrap">
        <WorkStack
          flat={flat}
          head={
            <div className={s.head}>
              <h2 id="work-title" data-reveal>
                Work
              </h2>
            </div>
          }
        />
      </div>
    </section>
  );
}

export { default as About } from "./about/About";

export function Letter() {
  return (
    <section id="contact" className={s.contact} data-layer aria-labelledby="contact-title" data-scene="letter">
      <div className="wrap">
        <ContactLetter />
      </div>
      <RouteDoodle />
    </section>
  );
}
