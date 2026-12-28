import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Header from "@/components/Header";
import Frame from "@/components/Frame";
import Footer from "@/components/Footer";
import SheetCover from "@/components/SheetCover";
import Creases from "@/components/Creases";
import Weather from "@/components/snow/Weather";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/siteUrl";
import "./globals.css";

// Fonts are stored in app/fonts so the site never depends on another server.
// Inter Tight: the printed voice (names, headings, body).
const sans = localFont({
  src: "./fonts/InterTight-Variable.woff2",
  variable: "--font-sans-face",
  weight: "100 900",
});
// Kalam: the blue ballpoint voice. Only for short handwritten notes.
const pen = localFont({
  src: [
    { path: "./fonts/kalam-latin-300-normal.woff2", weight: "300" },
    { path: "./fonts/kalam-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/kalam-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-pen-face",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${site.name} — ${site.role}`, template: `%s — ${site.name}` },
  description: site.intro,
  authors: [{ name: site.name, url: site.links[0]?.href }],
  other: { copyright: site.copyright },
  alternates: { canonical: "./" }, // each page names its own address
  openGraph: { type: "website", siteName: site.name, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3eb" },
    { media: "(prefers-color-scheme: dark)", color: "#17161a" },
  ],
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${pen.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Frame />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <SheetCover />
        <Creases />
        <Weather />
      </body>
    </html>
  );
}
