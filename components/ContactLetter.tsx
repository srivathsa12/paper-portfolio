"use client";

// The contact section is a letter. Write on it, press "Fold and send":
// the letter folds into thirds, flies off as a plane, and your mail app opens
// with the letter already written. Nothing is stored on a server.

import { useRef, useState } from "react";
import gsap from "gsap";
import { site } from "@/content/site";
import s from "./ContactLetter.module.css";

type State = "writing" | "sent";

export default function ContactLetter() {
  const sheet = useRef<HTMLFormElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const [state, setState] = useState<State>("writing");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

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
    const el = sheet.current;
    // the tour plane resting on the stamp flies off with the letter
    window.dispatchEvent(new Event("tour:letter-sent"));
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return open();
    gsap
      .timeline({ onComplete: open })
      .to(el, { scaleY: 0.36, duration: 0.45, ease: "power3.inOut" })
      .to(el, { scaleX: 0.5, duration: 0.3, ease: "power3.inOut" }, "-=0.08")
      .to(el, { x: "60vw", y: "-70vh", rotation: -28, scale: 0.12, autoAlpha: 0, duration: 0.8, ease: "power2.in" });
  };

  const again = () => {
    setState("writing");
    window.dispatchEvent(new Event("tour:letter-reset"));
    requestAnimationFrame(() => {
      if (sheet.current) gsap.fromTo(sheet.current, { autoAlpha: 0, y: 40, x: 0, rotation: 0, scale: 1, scaleX: 1, scaleY: 1 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" });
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
        <h2 id="contact-title" className={s.title}>
          Write me a letter.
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
      </div>

      {state === "writing" ? (
        <form ref={sheet} className={s.letter} onSubmit={send} noValidate data-letter>
          <div className={s.stamp} aria-hidden="true" data-tour-stamp>
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M2.5 11.2 21.5 3 14.8 21 11 13.2Z" />
              <path d="M11 13.2 21.5 3" />
            </svg>
            <span>Bengaluru</span>
            <span>₹5</span>
          </div>
          <p className={`pen ${s.dear}`}>Dear {site.shortName},</p>
          <label className="sr-only" htmlFor="message">
            Your message
          </label>
          <textarea
            ref={body}
            id="message"
            name="message"
            className={s.message}
            rows={6}
            placeholder="I saw your work and wanted to say…"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "letter-error" : undefined}
          />
          <div className={s.from}>
            <label htmlFor="name" className="pen">
              from,
            </label>
            <input id="name" name="name" className={s.name} autoComplete="name" placeholder="your name" />
          </div>
          {error && (
            <p id="letter-error" className={s.error} role="alert">
              {error}
            </p>
          )}
          <div className={s.actions}>
            <button type="submit" className={s.send}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M21 3 3 10.5l7 2.5m11-10-8 18-3-8m11-10L10 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              Fold and send
            </button>
            <p className={s.note}>Opens your mail app with this letter inside.</p>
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
