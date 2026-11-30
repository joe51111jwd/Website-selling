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
      <Hero headline={agents.headline} sub={agents.sub} path="agents" secondary={{ href: "/zack", label: "Run Zack on yourself first" }}>
        <div className="rise" style={{ marginTop: "2.5rem", display: "grid", justifyItems: "center", gap: "0.75rem", "--d": "0.85s" } as React.CSSProperties}>
          <div className="agent-strip">
            {zackAgents.map((a) => <span key={a.slug}>{a.name}</span>)}
          </div>
          <p className="t-meta strip-line" style={{ maxWidth: "30rem" }}><strong style={{ fontWeight: 600 }}>{agents.stripTitle}.</strong> {agents.stripLine}</p>
        </div>
      </Hero>
      <Statement lines={agents.problem} />
      <Loop title="One loop, every week." steps={agents.steps.map((s, i) => ({ ...s, scene: scenes[i] }))} />
      <Wash lead>
        <Monday title="What arrives on Monday" line={agents.mondayLine} />
        <Compound title={home.compoundsTitle} line={agents.compounds} />
        <PriceChapter path="agents" />
      </Wash>
      <ControlBlock />
      <Testimonials audience="agents" />
      <QuestionsChapter audience="agents" />
      <ClosingBand line={agents.closing} path="agents" />
    </>
  );
}
