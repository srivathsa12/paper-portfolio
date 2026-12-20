// Home: the folding journey.
// 1. Your name on a sheet of graph paper, which folds into a plane and flies off
// 2. The stack of project sheets
// 3. About
// 4. The letter that unfolds (contact)

import { Work, About, Letter } from "@/components/Sections";
import JourneyHero from "@/components/journey/JourneyHero";
import TourPlane from "@/components/tour/TourPlane";
import SmoothScroll from "@/components/journey/SmoothScroll";
import Reveals from "@/components/journey/Reveals";
import s from "@/components/journey/Journey.module.css";
import { site } from "@/content/site";
import Commits from "@/components/Commits";
import { siteUrl } from "@/lib/siteUrl";

// Tells search engines who this site is about (shown as a profile in results).
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: siteUrl,
  email: `mailto:${site.email}`,
  jobTitle: site.role,
  affiliation: { "@type": "CollegeOrUniversity", name: "Newton School of Technology" },
  address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  sameAs: site.links.map((l) => l.href),
};

export default function Home() {
  return (
    <div className={s.desk}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <SmoothScroll />
      <TourPlane />
      <JourneyHero />
      <Work aside={<Commits />} />
      <About />
      <Letter />
      <Reveals />
    </div>
  );
}
