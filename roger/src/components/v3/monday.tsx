import { sampleIdeas, type Idea } from "@/data/sample-ideas";
import { IdeaCard } from "./idea-card";
import { Reveal } from "./reveal";

/**
 * The sample idea block. On the live site this reads the play chosen in the admin and is
 * absent until one is chosen (spec A.4): pass `ideas={[]}` and nothing renders.
 * The cards rise into place as the section arrives.
 */
export function Monday({ title, line, ideas = sampleIdeas }: { title: string; line: string; ideas?: Idea[] }) {
  if (!ideas.length) return null;
  return (
    <section style={{ paddingBottom: "clamp(4rem, 12vh, 8rem)", paddingTop: "clamp(3rem, 8vh, 5rem)" }}>
      <div className="wrap">
        <div className="center-head">
          <h2 className="t-h2">{title}</h2>
          <p className="t-lead ink-2" style={{ marginTop: "1rem" }}>{line}</p>
        </div>
        <div className="monday-list">
          {ideas.map((idea, i) => (
            <Reveal key={idea.id} delay={i * 0.12} style={{ display: "flex" }}><IdeaCard idea={idea} index={i} /></Reveal>
          ))}
        </div>
        <p className="t-meta ink-2" style={{ marginTop: "1.5rem", textAlign: "center" }}>
          A sample list with private details removed. Time figures are estimates from other users&rsquo; runs.
        </p>
      </div>
    </section>
  );
}
