"use client";

// The last stop: a letter standing in an open airmail envelope.
//
// - The tour plane flies down and lands on the envelope's stamp, becoming the
//   stamp's picture. The post office's cancel mark thumps on over it.
// - You write on the letter. "Fold and send" (printed on the envelope) folds the
//   letter, drops it into the envelope, closes the flap, postmarks it, and the
//   envelope flies off. Then your mail app opens with the letter already written.
//   Nothing is stored on a server.

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { site } from "@/content/site";
import s from "./ContactLetter.module.css";
import { DoodleHint } from "./tour/RouteDoodle";
import { keep, kept } from "@/lib/keep";
import SnowCap from "./snow/SnowCap";

type State = "writing" | "sent";

// today's date the way a postmark prints it: 17 DEC 2026
function postDate() {
  const d = new Date();
  const m = d.toLocaleString("en-GB", { month: "short", timeZone: site.timeZone }).toUpperCase();
  const day = d.toLocaleString("en-GB", { day: "2-digit", timeZone: site.timeZone });
  const y = d.toLocaleString("en-GB", { year: "numeric", timeZone: site.timeZone });
  return `${day} ${m} ${y}`;
}

// `old`: the faded one left from the visitor's last visit, under today's
function Postmark({ date, old = false }: { date: string; old?: boolean }) {
  const arc = old ? "pm-arc-old" : "pm-arc";
  return (
    <svg
      className={old ? `${s.postmark} ${s.oldPostmark}` : s.postmark}
      data-postmark={old ? undefined : ""}
      viewBox="0 0 220 96"
      aria-hidden="true"
    >
      {/* the wavy cancel lines run off to the left of the ring */}
      {[30, 42, 54, 66].map((y) => (
        <path
          key={y}
          d={`M2 ${y} q 9 -6 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ))}
      <circle cx="172" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <circle cx="172" cy="48" r="31" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <defs>
        <path id={arc} d="M136 48 a36 36 0 0 1 72 0" />
      </defs>
      <text className={s.pmCity}>
        <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
          BENGALURU
        </textPath>
      </text>
      <text x="172" y="53" textAnchor="middle" className={s.pmDate}>
        {date}
      </text>
    </svg>
  );
}

export default function ContactLetter() {
  const post = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const [state, setState] = useState<State>("writing");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [date, setDate] = useState("");
  const [posted, setPosted] = useState(false);
  const [lastVisit, setLastVisit] = useState(""); // the postmark date of the visit before this one
  const nameRef = useRef<HTMLInputElement>(null);

  // the flap starts opened up behind the letter (set here so GSAP knows its angle)
  useEffect(() => {
    if (flap.current) gsap.set(flap.current, { rotationX: 180, transformOrigin: "50% 0%", zIndex: 1 });
  }, [state]);

  // the date is the visitor's today, so it's set after the page loads.
  // The paper remembers the last day you were here: that day's postmark stays
  // on the envelope, faded, under today's.
  useEffect(() => {
    const today = postDate();
    const before = kept<string>("visit");
    keep("visit", today);
    const t = setTimeout(() => {
      setDate(today);
      if (before && before !== today) setLastVisit(before);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // a letter you started and left is still on the page when you come back
  useEffect(() => {
    if (state !== "writing") return;
    const draft = kept<{ message: string; name: string }>("letter");
    if (draft && body.current && nameRef.current) {
      body.current.value = draft.message;
      nameRef.current.value = draft.name;
    }
  }, [state]);
  const saveDraft = () => {
    const message = body.current?.value ?? "";
    const name = nameRef.current?.value ?? "";
    keep("letter", message.trim() || name.trim() ? { message, name } : null);
  };

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const message = String(data.get("message") ?? "").trim();
    const name = String(data.get("name") ?? "").trim();
    if (!message) {
      setError("Write a line first, then fold it.");
      body.current?.focus();
      return;
    }
    setError("");
    const subject = name ? `Hello from ${name}` : "Hello from your portfolio";
    const text = `Dear ${site.shortName},\n\n${message}\n\n${name || ""}`.trim();
    const href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    const open = () => {
      window.location.href = href;
      setState("sent");
    };
    const env = post.current;
    const sheet = letter.current;
    const lid = flap.current;
    setPosted(true);
    keep("letter", null); // sent: nothing left half-written
    if (!env || !sheet || !lid || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.dispatchEvent(new Event("tour:letter-sent"));
      return open();
    }
    // fold the letter, drop it in, close the flap, postmark, and away it goes
    const drop = sheet.offsetHeight * 0.92;
    gsap
      .timeline({ onComplete: open })
      .to(sheet, { scaleY: 0.5, transformOrigin: "50% 100%", duration: 0.35, ease: "power3.inOut" })
      .to(sheet, { y: drop, duration: 0.45, ease: "power2.in" }, "-=0.05")
      .set(lid, { zIndex: 6 })
      .to(lid, { rotationX: 0, duration: 0.42, ease: "power3.out" })
      .to(env, { scale: 0.985, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.out" })
      .add(() => window.dispatchEvent(new Event("tour:letter-sent")))
      .to(env, { y: -24, rotation: -3, duration: 0.3, ease: "power2.out" }, "+=0.15")
      .to(env, { x: "70vw", y: "-90vh", rotation: -24, scale: 0.18, autoAlpha: 0, duration: 0.85, ease: "power2.in" });
  };

  const again = () => {
    setState("writing");
    setPosted(false);
    window.dispatchEvent(new Event("tour:letter-reset"));
    requestAnimationFrame(() => {
      if (post.current) gsap.fromTo(post.current, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" });
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the address is still on screen to copy by hand */
    }
  };

  return (
    <div className={s.wrap}>
      <div className={s.side}>
        <p className={`pen ${s.kicker}`}>last stop</p>
        <h2 id="contact-title" className={s.title}>
          Write me
          <br />a letter.
        </h2>
        <p className={s.lead}>{site.closing}</p>
        <div className={s.direct}>
          <p className={s.label}>Or write to me directly</p>
          <p className={s.emailRow}>
            <a className={`pen-link ${s.email}`} href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <button type="button" className={s.copy} onClick={copy} aria-live="polite">
              {copied ? "Copied" : "Copy address"}
            </button>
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
        </div>
        <DoodleHint />
      </div>

      {state === "writing" ? (
        <form className={s.desk} onSubmit={send} onInput={saveDraft} noValidate data-letter>
          <div ref={post} className={s.post} data-posted={posted ? "" : undefined}>
            {/* the envelope's back and its open flap, behind the letter */}
            <div className={s.back} aria-hidden="true" />
            <div ref={flap} className={s.flap} aria-hidden="true" />

            {/* the letter, standing up out of the envelope */}
            <div ref={letter} className={s.letter}>
              <SnowCap depth={22} />
              <p className={`pen ${s.dear}`}>Dear {site.shortName},</p>
              <label className="sr-only" htmlFor="message">
                Your message
              </label>
              <textarea
                ref={body}
                id="message"
                name="message"
                className={s.message}
                rows={4}
                placeholder="I saw your work and wanted to say…"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "letter-error" : undefined}
              />
              <div className={s.from}>
                <label htmlFor="name" className="pen">
                  from,
                </label>
                <input ref={nameRef} id="name" name="name" className={s.name} autoComplete="name" placeholder="your name" />
              </div>
            </div>

            {/* the envelope's front pocket: address, stamp, postmark and the send button */}
            <div className={s.front}>
              <svg className={s.folds} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 0 L50 58 L100 0" fill="none" />
              </svg>
              <p className={s.airmail} aria-hidden="true">
                <span>Par avion</span>
                <span>By air mail</span>
              </p>
              <div className={s.stamp} aria-hidden="true" data-tour-stamp>
                <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                  <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
                  <path d="M11 13.2 21.5 3" />
                </svg>
                <span>₹5</span>
              </div>
              {lastVisit ? <Postmark date={lastVisit} old /> : null}
              <Postmark date={date} />
              <p className={`pen ${s.address}`} aria-hidden="true">
                {site.name}
                <br />
                {site.location}
              </p>
              <div className={s.actions}>
                {error && (
                  <p id="letter-error" className={s.error} role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className={s.send}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M21 3 3 10.5l7 2.5m11-10-8 18-3-8m11-10L10 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
                  </svg>
                  Fold and send
                </button>
                <p className={s.note}>Opens your mail app with this letter inside.</p>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className={s.sent} role="status">
          <p className={`pen ${s.sentPen}`}>off it flies!</p>
          <p>Your mail app should be open with the letter inside. Press send there and it reaches me.</p>
          <p className={s.note}>
            Nothing opened? Write to <a className="pen-link" href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
          <button type="button" className={s.again} onClick={again}>
            Write another letter
          </button>
        </div>
      )}
    </div>
  );
}
