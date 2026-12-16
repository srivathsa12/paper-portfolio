// Home: the folding journey.
// Today these are the plain scenes; the 3D paper that folds through them
// is added on top in the next step (see components/paper later).

import { Hero, Intro, Work, About, Letter } from "@/components/Sections";

export default function Home() {
  return (
    <>
      <Hero />
      <Intro />
      <Work />
      <About />
      <Letter />
    </>
  );
}
