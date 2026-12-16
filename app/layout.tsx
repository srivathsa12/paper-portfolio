import type { Metadata } from "next";
import localFont from "next/font/local";
import Header from "@/components/Header";
import Frame from "@/components/Frame";
import Footer from "@/components/Footer";
import SheetCover from "@/components/SheetCover";
import Creases from "@/components/Creases";
import { site } from "@/content/site";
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
  title: { default: `${site.name} — ${site.role}`, template: `%s — ${site.name}` },
  description: site.intro,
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
      </body>
    </html>
  );
}
