// The 404 page: a crumpled sheet. (The click-to-smooth-out effect comes in polish day.)

import Link from "next/link";
import s from "./not-found.module.css";

export default function NotFound() {
  return (
    <section className={s.page} aria-labelledby="nf-title">
      <div className={s.ball} aria-hidden="true" />
      <h1 id="nf-title" className={s.title}>This page got crumpled.</h1>
      <p className={s.text}>
        <span className="pen">404</span> Nothing is written on this sheet.
      </p>
      <Link href="/" className={`pen-link ${s.home}`}>
        Back to the first sheet
      </Link>
    </section>
  );
}
