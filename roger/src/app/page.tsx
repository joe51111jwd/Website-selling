import Link from "next/link";
import { ClosingBand, PriceChapter, QuestionsChapter, Testimonials } from "@/components/v3/blocks";
import { Compound } from "@/components/v3/compound";
import { ControlBlock } from "@/components/v3/control-block";
import { Hero } from "@/components/v3/hero";
import { Letter } from "@/components/v3/letter";
import { Loop } from "@/components/v3/loop";
import { Monday } from "@/components/v3/monday";
import { SkyWorld } from "@/components/v3/sky-world";
import { Statement } from "@/components/v3/statement";
import { home } from "@/data/v3-copy";

const scenes = ["zack", "cora", "paste"] as const;

// The page starts in the sky and lands once. Everything after the bricks is on the ground.
export default function HomePage() {
  return (
    <>
      <SkyWorld>
        <Hero headline={home.headline} sub={home.sub} path="re" secondary={{ href: "#how", label: "See how it works" }} />
        <Statement lines={home.problem} />
        <Loop
          title={home.howTitle}
          steps={home.steps.map((s, i) => ({ ...s, scene: scenes[i] }))}
          note={<>{home.setupNote} <Link href="/getstarted" className="link">Get started</Link></>}
        />
        <Monday title={home.mondayTitle} line={home.mondayLine} />
        <Compound title={home.compoundsTitle} line={home.compounds} />
      </SkyWorld>
      <PriceChapter path="re" />
      <Testimonials audience="re" />
      <ControlBlock />
      <section className="chapter ground-2" data-tone="ground">
        <div className="wrap"><Letter lead={home.letterLead} more /></div>
      </section>
      <QuestionsChapter audience="home" />
      <ClosingBand line={home.closing} path="re" />
    </>
  );
}
