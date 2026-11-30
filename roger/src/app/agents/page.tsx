import type { Metadata } from "next";
import { ClosingBand, PriceChapter, QuestionsChapter, Testimonials } from "@/components/v3/blocks";
import { Compound } from "@/components/v3/compound";
import { ControlBlock } from "@/components/v3/control-block";
import { Hero } from "@/components/v3/hero";
import { Loop } from "@/components/v3/loop";
import { Monday } from "@/components/v3/monday";
import { Statement } from "@/components/v3/statement";
import { Wash } from "@/components/v3/wash";
import { agents, home } from "@/data/v3-copy";
import { zackAgents } from "@/data/zack";

export const metadata: Metadata = { title: "For people who run agents", description: agents.sub };

const scenes = ["zack", "cora", "paste"] as const;

// The one page (with /zack) where "agent" may stand without "AI" in front.
export default function AgentsPage() {
  return (
    <>
      <Hero headline={agents.headline} sub={agents.sub} path="agents" noun="plays" secondary={{ href: "/zack", label: "Run Zack on yourself first" }}>
        <div style={{ marginTop: "clamp(2.5rem, 7vh, 4rem)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.25rem 2.5rem" }}>
          <div>
            <h2 className="t-title">{agents.stripTitle}</h2>
            <p className="t-small strip-line" style={{ marginTop: "0.3rem", maxWidth: "30rem" }}>{agents.stripLine}</p>
          </div>
          <div className="agent-strip" style={{ marginLeft: "auto" }}>
            {zackAgents.map((a) => <span key={a.slug}>{a.name}</span>)}
          </div>
        </div>
      </Hero>
      <Statement lines={agents.problem} />
      <Loop title="One loop, every week." steps={agents.steps.map((s, i) => ({ ...s, scene: scenes[i] }))} />
      <Wash>
        <Monday title="What arrives on Monday" line="This is one Monday list, as it arrives. Open a play." />
        <Compound title={home.compoundsTitle} line="Three plays a week. Each one you install stays installed. Six months in, your agents do things you would not have thought to ask for." />
        <PriceChapter path="agents" />
      </Wash>
      <ControlBlock />
      <Testimonials audience="agents" />
      <QuestionsChapter audience="agents" />
      <ClosingBand line={agents.closing} path="agents" />
    </>
  );
}
