import { sampleIdeas, type Idea } from "@/data/sample-ideas";
import { IdeaCard } from "./idea-card";

/**
 * The sample idea block. On the live site this reads the play chosen in the admin and is
 * absent until one is chosen (spec A.4): pass `ideas={[]}` and nothing renders.
 * The cards rise out of the wash as it fills.
 */
export function Monday({ title, line, ideas = sampleIdeas }: { title: string; line: string; ideas?: Idea[] }) {
  if (!ideas.length) return null;
  return (
    <section style={{ paddingBottom: "clamp(4rem, 12vh, 8rem)", paddingTop: "calc(var(--header-h) + 2rem)" }}>
      <div className="wrap">
        <div className="center-head">
          <h2 className="t-h2">{title}</h2>
          <p className="t-lead ink-2" style={{ marginTop: "1rem" }}>{line}</p>
        </div>
        <div className="monday-list">
          {ideas.map((idea, i) => <IdeaCard key={idea.id} idea={idea} index={i} />)}
        </div>
        <p className="t-meta ink-2" style={{ marginTop: "1.5rem", textAlign: "center" }}>
          A sample list with private details removed. Time figures are estimates from other users&rsquo; runs.
        </p>
      </div>
    </section>
  );
}
