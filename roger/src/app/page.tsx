import { SkyHero } from "@/components/v3/sky-hero/sky-hero";
import { Band } from "@/components/v3/sky-sections/band";
import { BandParallax } from "@/components/v3/sky-sections/parallax";
import { Closing, Compounds, Control, Examples, HomeQuestions, Price, Proof, Statement, Value } from "@/components/v3/sky-sections/sections";
import { home } from "@/data/v3-copy";

// The page is one day, one chapter to a window: late morning in the hero, then noon, the clouds
// from above, the afternoon, sunset, dusk and night. Each chapter is as tall as what it says.
// What Roger does and what agents say come first; the setup steps live on /how-it-works.
export default function HomePage() {
  return (
    <>
      <SkyHero headline={home.headline} secondary={{ href: "#how", label: "See how it works" }} />
      <BandParallax />
      <Band sky="noon" z={19} ink="dark">
        <Statement />
      </Band>
      <Band sky="above" z={18} ink="dark" id="how">
        <Value />
      </Band>
      <Band sky="day-b" z={17} ink="light" id="proof">
        <Proof />
      </Band>
      <Band sky="golden" z={16} ink="dark" id="examples">
        <Examples />
      </Band>
      {/* held on screen while the visitor scrolls; their scrolling counts the weeks */}
      <div className="band-pin">
        <Band sky="dawn" z={15} ink="dark" className="band-sticky">
          <Compounds />
        </Band>
      </div>
      <Band sky="dusk" z={14} ink="light">
        <Control />
      </Band>
      <Band sky="night" z={13} ink="light" id="price">
        <Price />
      </Band>
      <Band sky="night-b" z={12} ink="light">
        <HomeQuestions />
      </Band>
      <Band sky="night-c" z={11} ink="light" last>
        <Closing />
      </Band>
    </>
  );
}
