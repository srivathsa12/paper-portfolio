// One page per project. The words come from content/projects.ts,
// the drawing from components/ProjectArt.tsx.

import SnowCap from "@/components/snow/SnowCap";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects, getProject } from "@/content/projects";
import ScreenReveal from "@/components/ScreenReveal";
import s from "./project.module.css";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return { title: project.title, description: project.summary };
}

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];

  return (
    <article className={s.page}>
      <div className="wrap">
        <Link href="/#work" className={`pen-link ${s.back}`}>
          Back to all work
        </Link>

        <header className={s.head}>
          <div className={s.intro}>
            <p className={s.meta}>
              {project.kind}, {project.year}
            </p>
            <h1 className={s.title}>{project.title}</h1>
            <p className={s.summary}>{project.summary}</p>
            <p className={s.actions}>
              {project.live && (
                <a className={s.primary} href={project.live} target="_blank" rel="noreferrer">
                  Open it live
                </a>
              )}
              {project.repo && (
                <a
                  className={project.live ? s.secondary : s.primary}
                  href={project.repo}
                  target="_blank"
                  rel="noreferrer"
                >
                  Read the code on GitHub
                </a>
              )}
            </p>
            {project.live && project.liveNote && <p className={s.liveNote}>{project.liveNote}</p>}
          </div>
          <div className={`graph ${s.sheet}`}>
            <SnowCap depth={20} />
            <ScreenReveal slug={project.slug} title={project.title} className={s.art} priority />
          </div>
        </header>

        <div className={s.body}>
          <section aria-labelledby="what">
            <h2 id="what" className={s.h}>
              What it does
            </h2>
            <ul className={s.list}>
              {project.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="tools">
            <h2 id="tools" className={s.h}>
              Made with
            </h2>
            <ul className={s.tools}>
              {project.tools.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        </div>

        <Link href={`/work/${next.slug}`} className={s.next}>
          <span className="pen">next sheet</span>
          <span className={s.nextTitle}>{next.title}</span>
        </Link>
      </div>
    </article>
  );
}
