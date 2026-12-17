// The real content of the site, as plain HTML.
// The folding 3D paper is drawn on top of these later; if 3D ever fails,
// these sections still show everything.

import { site } from "@/content/site";
import { projects } from "@/content/projects";
import Image from "next/image";
import WorkStack from "./WorkStack";
import AboutFlight from "./AboutFlight";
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

export function About() {
  const [before, after] = site.aboutStatement.split("{photo}");
  return (
    <section id="about" className={s.about} aria-labelledby="about-title" data-scene="crane" data-unfold>
      <div className="wrap">
        <h2 id="about-title" className={s.aboutLabel}>
          About
        </h2>

        <p className={s.statement} data-ink>
          {before.trim()}{" "}
          <span className={s.chip}>
            <Image src="/me/id-photo.webp" alt="" width={480} height={600} sizes="120px" />
            <span className={`pen ${s.chipNote}`} aria-hidden="true">
              that&rsquo;s me
            </span>
          </span>{" "}
          {after.trim()}
        </p>

        <dl className={s.facts}>
          {site.aboutFacts.map((f) => (
            <div key={f.label} className={s.fact}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>

        <div className={s.aboutGrid}>
          <div className={s.aboutSide}>
            <h3 className={s.flightTitle}>The flight so far</h3>
            <figure className={s.polaroid}>
              <Image src="/me/about-photo.webp" alt={`${site.name}, sitting in the college common room`} width={480} height={600} sizes="260px" />
              <figcaption className="pen">college, 2026</figcaption>
            </figure>
          </div>

          <div className={s.aboutMain}>
            <AboutFlight>
              <ol className={s.flight}>
                {site.milestones.map((m) => (
                  <li key={m.title} className={s.stop} data-stop>
                    <p className={`pen ${s.when}`}>{m.when}</p>
                    <h4 className={s.stopTitle}>{m.title}</h4>
                    <p className={s.stopText}>{m.text}</p>
                  </li>
                ))}
              </ol>
            </AboutFlight>

            <div className={s.learning}>
              <h3 className={s.learningTitle}>What I&rsquo;m learning now</h3>
              <ul className={s.learnList}>
                {site.learning.map((l) => (
                  <li key={l} data-tick>
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Letter() {
  return (
    <section id="contact" className={s.contact} data-unfold aria-labelledby="contact-title" data-scene="letter">
      <div className="wrap">
        <ContactLetter />
      </div>
    </section>
  );
}
