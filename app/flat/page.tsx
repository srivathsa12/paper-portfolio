// "Lay it flat": the whole site on one plain page, no folding, no 3D.
// It is also the version for visitors who turn motion off.
import Commits from "@/components/Commits";

import type { Metadata } from "next";
import { Hero, Work, About, Letter } from "@/components/Sections";

export const metadata: Metadata = {
  title: "Laid flat",
};

export default function Flat() {
  return (
    <>
      <Hero compact />
      <Work aside={<Commits />} />
      <About />
      <Letter />
    </>
  );
}
