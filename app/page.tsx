// Home: the folding journey.
// 1. Your name on a sheet of graph paper, which folds into a plane and flies off
// 2. The stack of project sheets
// 3. About
// 4. The letter that unfolds (contact)

import { Work, About, Letter } from "@/components/Sections";
import JourneyHero from "@/components/journey/JourneyHero";
import SmoothScroll from "@/components/journey/SmoothScroll";
import Reveals from "@/components/journey/Reveals";
import s from "@/components/journey/Journey.module.css";

export default function Home() {
  return (
    <div className={s.desk}>
      <SmoothScroll />
      <JourneyHero />
      <Work />
      <About />
      <Letter />
      <Reveals />
    </div>
  );
}
