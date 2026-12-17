import { ImageResponse } from "next/og";
import { site } from "@/content/site";
import { ShareCard, cardFonts, cardSize } from "@/lib/shareCard";

export const alt = `${site.name}, ${site.role}`;
export const size = cardSize;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(<ShareCard top={`Portfolio, ${site.location}`} title={site.name} line={site.sheet.line} />, { ...size, fonts: await cardFonts() });
}
