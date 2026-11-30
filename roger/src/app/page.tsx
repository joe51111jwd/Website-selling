import { SkyHero } from "@/components/v3/sky-hero/sky-hero";
import { Band } from "@/components/v3/sky-sections/band";
import { Closing, Compounds, Control, Examples, HomeQuestions, Loop4, Price, Problem } from "@/components/v3/sky-sections/sections";
import { Testimonials } from "@/components/v3/blocks";
import { home } from "@/data/v3-copy";

// The page is one day. Late morning in the hero, then noon, the clouds from above, the
// afternoon, sunset, dusk and night. Each chapter's sky dissolves into the next; nothing is pinned.
export default function HomePage() {
  return (
    <>
      <SkyHero headline={home.headline} sub={home.sub} secondary={{ href: "#how", label: "See how it works" }} />
      <Band sky="noon" z={19} ink="dark" from="var(--hero-mist)" className="band-first">
        <Problem />
      </Band>
      <Band sky="above" z={18} ink="dark" id="how">
        <Loop4 />
      </Band>
      <Band sky="golden" z={17} ink="dark" id="examples">
        <Examples />
      </Band>
      <Band sky="dawn" z={16} ink="dark">
        <Compounds />
      </Band>
      <Testimonials audience="re" />
      <Band sky="dusk" z={15} ink="light">
        <Control />
        <Price />
      </Band>
      <Band sky="night" z={14} ink="light" last>
        <HomeQuestions />
        <Closing />
      </Band>
    </>
  );
}
