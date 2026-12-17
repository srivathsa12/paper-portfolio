import { ImageResponse } from "next/og";
import { getProject, projects } from "@/content/projects";
import { site } from "@/content/site";
import { ShareCard, cardFonts, cardSize } from "@/lib/shareCard";

export const alt = "A project by Srivathsa Sherla";
export const size = cardSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  return new ImageResponse(
    <ShareCard top={p ? `${p.kind}, ${p.year} · ${site.name}` : site.name} title={p?.title ?? site.name} line={p?.short ?? site.sheet.line} />,
    { ...size, fonts: await cardFonts() },
  );
}
