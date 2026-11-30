import { SkyHero } from "@/components/v3/sky-hero/sky-hero";
import { Band } from "@/components/v3/sky-sections/band";
import { BandParallax } from "@/components/v3/sky-sections/parallax";
import { Closing, Compounds, Control, Examples, HomeQuestions, Meet, Price, Statement } from "@/components/v3/sky-sections/sections";
import { Testimonials } from "@/components/v3/blocks";
import { home } from "@/data/v3-copy";

// The page is one day, one chapter to a screen. Late morning in the hero, then noon, the clouds
// from above, the afternoon, sunset, dusk and night. Each sky dissolves into the next and drifts a
// little slower than the words on it; nothing is pinned.
export default function HomePage() {
  return (
    <>
      <SkyHero headline={home.headline} secondary={{ href: "#how", label: "See how it works" }} />
      <BandParallax />
      <Band sky="noon" z={19} ink="dark" from="var(--hero-mist)" seam="day">
        <Statement />
      </Band>
      <Band sky="above" z={18} ink="dark" id="how" seam="warm">
        <Meet />
      </Band>
      <Band sky="golden" z={17} ink="dark" id="examples" seam="warm">
        <Examples />
      </Band>
      <Band sky="dawn" z={16} ink="dark" seam="dusk">
        <Compounds />
      </Band>
      <Testimonials audience="re" />
      <Band sky="dusk" z={15} ink="light" seam="night">
        <Control />
      </Band>
      <Band sky="night" z={14} ink="light" id="price" seam="night">
        <Price />
      </Band>
      <Band sky="night" z={13} ink="light" seam="night">
        <HomeQuestions />
      </Band>
      <Band sky="night" z={12} ink="light" last>
        <Closing />
      </Band>
    </>
  );
}
