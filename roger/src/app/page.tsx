import Link from "next/link";
import { ClosingBand, PriceChapter, QuestionsChapter, Testimonials } from "@/components/v3/blocks";
import { Compound } from "@/components/v3/compound";
import { ControlBlock } from "@/components/v3/control-block";
import { Hero } from "@/components/v3/hero";
import { Letter } from "@/components/v3/letter";
import { Loop } from "@/components/v3/loop";
import { Monday } from "@/components/v3/monday";
import { Statement } from "@/components/v3/statement";
import { Wash } from "@/components/v3/wash";
import { home } from "@/data/v3-copy";

const scenes = ["zack", "cora", "paste"] as const;

export default function HomePage() {
  return (
    <>
      <Hero headline={home.headline} sub={home.sub} path="re" secondary={{ href: "#how", label: "See how it works" }} />
      <Statement lines={home.problem} />
      <Loop
        title={home.howTitle}
        steps={home.steps.map((s, i) => ({ ...s, scene: scenes[i] }))}
        note={<>{home.setupNote} <Link href="/getstarted" className="link">Get started</Link></>}
      />
      <Wash>
        <Monday title={home.mondayTitle} line={home.mondayLine} />
        <Compound title={home.compoundsTitle} line={home.compounds} />
        <PriceChapter path="re" />
      </Wash>
      <Testimonials audience="re" />
      <ControlBlock />
      <section className="chapter ground" data-tone="ground" style={{ paddingTop: 0 }}>
        <div className="wrap"><Letter lead={home.letterLead} more /></div>
      </section>
      <QuestionsChapter audience="home" />
      <ClosingBand line={home.closing} path="re" />
    </>
  );
}
