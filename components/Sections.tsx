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

// `aside`: shown beside the heading (the GitHub squares). Passed in by the page,
// because this file is also used inside client components, and the squares are
// read on the server.
export function Work({ aside }: { aside?: React.ReactNode }) {
  return (
    <section id="work" className={s.work} data-layer aria-labelledby="work-title" data-scene="stack">
      <div className="wrap">
        <WorkStack
          head={
            <div className={s.head}>
              <h2 id="work-title" data-reveal>
                Work
              </h2>
              {aside}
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
