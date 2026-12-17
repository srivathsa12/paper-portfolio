// About: my desk, seen from above, on a green cutting mat.
// Everything on it can be picked up and moved (see DeskBoard).
// Below it, the milestones are index cards with the paper plane flying over them.

import Image from "next/image";
import { site } from "@/content/site";
import DeskBoard from "./DeskBoard";
import FlightCards from "./FlightCards";
import a from "./About.module.css";

export default function About() {
  return (
    <section id="about" className={a.about} aria-labelledby="about-title" data-scene="crane" data-layer>
      <div className={`wrap ${a.inner}`}>
        <div className={a.head}>
          <h2 id="about-title" className={a.title}>
            About me
          </h2>
          <p className={`pen ${a.hint}`} aria-hidden="true">
            this is my desk. pick things up and move them around
          </p>
        </div>

        <DeskBoard className={a.board}>
          {/* the note: who I am, with the important bits highlighted */}
          <article className={`${a.item} ${a.note}`} data-drag style={pos(0, 2, -1.5)}>
            <p className={`pen ${a.noteHello}`}>hello!</p>
            <p>
              I&rsquo;m Srivathsa, a first-year student in Bengaluru who <mark data-swipe>learns by building</mark>.
            </p>
            <p>
              If I can <mark data-swipe>explain something on one page</mark>, I understand it. That&rsquo;s why most of what I make
              teaches something.
            </p>
            <p>
              Right now, that something is <mark data-swipe>AI</mark>: how language models work, and how to build agents with them.
            </p>
            <p className={`pen ${a.sign}`}>Srivathsa</p>
          </article>

          {/* the college ID card */}
          <figure className={`${a.item} ${a.idcard}`} data-drag style={pos(41, 0, 5)}>
            <span className={a.lanyard} aria-hidden="true" />
            <span className={a.idTop}>Newton School of Technology</span>
            <Image src="/me/id-photo.webp" alt={`${site.name}, ID photo`} width={480} height={600} sizes="150px" className={a.idPhoto} />
            <figcaption>
              <strong>{site.name}</strong>
              <span>B.Tech CS, AI &amp; ML</span>
              <span>Class of 2030</span>
            </figcaption>
          </figure>

          {/* a polaroid */}
          <figure className={`${a.item} ${a.polaroid}`} data-drag style={pos(62, 26, -4)}>
            <span className={a.tape} aria-hidden="true" />
            <Image src="/me/about-photo.webp" alt={`${site.name} in the college common room`} width={480} height={600} sizes="240px" />
            <figcaption className="pen">college, 2026</figcaption>
          </figure>

          {/* sticky notes */}
          <p className={`${a.item} ${a.sticky} ${a.yellow}`} data-drag style={pos(83, 6, 4)}>
            From <b>Hyderabad</b>, living in <b>Bengaluru</b>
          </p>
          <p className={`${a.item} ${a.sticky} ${a.pink}`} data-drag style={pos(42, 50, -6)}>
            Studying <b>CS, AI &amp; ML</b> at Newton School of Technology
          </p>
          <p className={`${a.item} ${a.sticky} ${a.mint}`} data-drag style={pos(84, 46, 7)}>
            Member of the college <b>AI &amp; ML club</b>
          </p>

          {/* the next trip */}
          <div className={`${a.item} ${a.ticket}`} data-drag style={pos(58, 70, -3)}>
            <div className={a.ticketMain}>
              <span className={a.ticketSmall}>Admit one team</span>
              <strong>GOA BUILDATHON 27</strong>
              <span className={a.ticketSmall}>Goa, January 2027</span>
            </div>
            <div className={a.ticketStub}>
              <span>next</span>
              <span>stop</span>
            </div>
          </div>

          {/* a sticker from my game */}
          <div className={`${a.item} ${a.sticker}`} data-drag style={pos(30, 82, 10)}>
            <Image src="/me/pumpkin.png" alt="The pumpkin from my game Bounce Back" width={96} height={102} unoptimized />
            <span>Bounce Back!</span>
          </div>

          {/* what I'm learning now */}
          <div className={`${a.item} ${a.pad}`} data-drag style={pos(3, 64, 2)}>
            <p className={a.padTitle}>Learning now</p>
            <ul>
              {site.learning.map((l) => (
                <li key={l} data-tick>
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </DeskBoard>

        <FlightCards />
      </div>
    </section>
  );
}

// where an item sits on the desk: left and top as % of the desk, and a tilt
function pos(x: number, y: number, r: number) {
  return { "--x": `${x}%`, "--y": `${y}%`, "--r": `${r}deg` } as React.CSSProperties;
}
