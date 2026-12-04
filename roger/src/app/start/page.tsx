import type { Metadata } from "next";
import { AppLink } from "@/components/v3/app-link";
import { start } from "@/data/v3-copy";

export const metadata: Metadata = { title: "Start", robots: { index: false } };

/** The hand-over to the Roger app's sign-up form, with what happens after it and when the card is charged. */
export default function Page() {
  return (
    <section className="ground page-top start" data-tone="ground">
      <div className="wrap">
        <div className="narrow">
          <p className="t-eyebrow ink-2">{start.eyebrow}</p>
          <h1 className="t-h2 start-title">{start.title}</h1>
          <p className="t-lead ink-2 start-sub">{start.sub}</p>
          <p className="start-go">
            <AppLink to="/start" className="btn">
              {start.button}
            </AppLink>
          </p>
          <ol className="start-steps">
            {start.steps.map((s) => (
              <li key={s.when}>
                <strong>{s.when}.</strong> {s.what}
              </li>
            ))}
          </ol>
          <p className="t-small ink-2">{start.price}</p>
          <p className="start-signin">
            {start.signin.lead}{" "}
            <a className="link" href="/signin">
              {start.signin.label}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
