import type { ReactNode } from "react";
import { sampleIdeas } from "@/data/sample-ideas";
import { Brick } from "./bricks";
import { Reveal } from "./reveal";

export type SceneKey = "zack" | "cora" | "paste";
type Step = { title: string; body: string; when: string; scene: SceneKey };

const scenes: Record<SceneKey, ReactNode> = {
  zack: (
    <div className="mini">
      <p className="mini-head"><span>Zack&rsquo;s report</span><span>Sunday</span></p>
      <p className="mini-row"><span>Prep brief for <span className="tok">[client]</span></span></p>
      <p className="mini-row"><span>Offer summary, <span className="tok">[address]</span></span></p>
      <p className="mini-row"><span>Who is waiting on a reply</span></p>
    </div>
  ),
  cora: (
    <div className="mini">
      <p className="mini-head"><span>Your three</span><span>Monday, 7:00 AM</span></p>
      {sampleIdeas.map((idea, i) => (
        <p className="mini-row" key={idea.id}>
          <span style={{ display: "flex", gap: "0.5rem", alignItems: "center", minWidth: 0 }}>
            <Brick level={i + 1} style={{ width: "0.8rem", flex: "none" }} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{idea.title}</span>
          </span>
          <span className="num" style={{ fontWeight: 600 }}>{idea.score}</span>
        </p>
      ))}
    </div>
  ),
  paste: (
    <div className="mini">
      <p className="mini-head"><span>{sampleIdeas[0].title.split(" for ")[0]}</span></p>
      <span className="mini-btn">Copied</span>
      <p className="mini-say">Before I install it: which meetings count, and how much detail do you want?</p>
    </div>
  ),
};

/** The weekly loop as three equal steps. A sky panel, a small piece of the product on it, and little text. */
export function Loop({ title, steps, note }: { title: string; steps: Step[]; note?: ReactNode }) {
  return (
    <section id="how" className="chapter ground-2" data-tone="ground">
      <div className="wrap">
        <Reveal><h2 className="t-h2" style={{ maxWidth: "36rem" }}>{title}</h2></Reveal>
        <ol className="loop-grid">
          {steps.map((s, i) => (
            <Reveal as="li" className="step" key={s.title} delay={i * 0.12}>
              <div className="step-plate" aria-hidden="true">{scenes[s.scene]}</div>
              <p className="step-num">0{i + 1} · {s.when}</p>
              <h3 className="t-title">{s.title}</h3>
              <p className="t-small ink-2">{s.body}</p>
            </Reveal>
          ))}
        </ol>
        {note && <p className="ink-2" style={{ marginTop: "clamp(2rem, 5vh, 3rem)" }}>{note}</p>}
      </div>
    </section>
  );
}
