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
    <section className="monday2" data-tone="sky">
      <div className="wrap">
        <Reveal className="center-head">
          <h2 className="t-h2 on-sky">{title}</h2>
          <p className="t-lead on-sky-small" style={{ marginTop: "0.75rem" }}>{line}</p>
        </Reveal>
        <div className="monday-list">
          {ideas.map((idea, i) => (
            <Reveal key={idea.id} delay={i * 0.1} style={{ display: "flex" }}><IdeaCard idea={idea} index={i} /></Reveal>
          ))}
        </div>
        <p className="t-meta on-sky-small" style={{ marginTop: "1.25rem", textAlign: "center" }}>
          A sample list with private details removed. Time figures are estimates from other users&rsquo; runs.
        </p>
      </div>
    </section>
  );
}
