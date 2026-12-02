import { hiw } from "@/data/v3-copy";

/** The onboarding path, six steps, as Peter set it out: from sign-up to using it daily. */
export function Path({ tone = "paper" }: { tone?: "paper" | "sky" }) {
  return (
    <ol className="path" data-tone={tone}>
      {hiw.steps.map((s) => (
        <li key={s.n} className="path-step">
          <span className="path-n num" aria-hidden="true">
            {s.n}
          </span>
          <div>
            <h3 className="path-title">{s.title}</h3>
            <p className="path-body">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The two things a newcomer needs defined: what arrives, and what it works with. */
export function Defs() {
  return (
    <dl className="defs">
      {[hiw.curation, hiw.anyAgent].map((d) => (
        <div key={d.term}>
          <dt>{d.term}</dt>
          <dd>{d.def}</dd>
        </div>
      ))}
    </dl>
  );
}
