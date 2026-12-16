import type { Metadata } from "next";
import localFont from "next/font/local";
import Header from "@/components/Header";
import { site } from "@/content/site";
import "./globals.css";

// Fonts are stored in app/fonts so the site never depends on another server.
const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});
// The "blue pen" handwriting voice. Used only for short notes.
const caveat = localFont({
  src: [
    { path: "./fonts/caveat-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/caveat-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  title: { default: `${site.name} — ${site.role}`, template: `%s — ${site.name}` },
  description: site.intro,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${caveat.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
