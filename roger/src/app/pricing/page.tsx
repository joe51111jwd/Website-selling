import type { Metadata } from "next";
import { ClosingBand } from "@/components/v3/blocks";
import { Brick } from "@/components/v3/bricks";
import { CurrencyToggle, PriceBlock } from "@/components/v3/price-block";
import { Reveal } from "@/components/v3/reveal";
import { siteConfig } from "@/data/config";
import { home, pricing } from "@/data/v3-copy";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Two free Monday lists. Then US$200 a month, or US$100 for one list at a time. In Canada, CA$280 a month or CA$140 a list.",
};

const weeks = [
  { s: "ok", week: "Week 1", what: "Zack ran" },
  { s: "miss", week: "Week 2", what: "Missed. Forgiven." },
  { s: "ok", week: "Week 3", what: "Zack ran" },
  { s: "cost", week: "Week 4", what: "Missed again. That month is US$400." },
];

export default function PricingPage() {
  const included = siteConfig.flags.groupSession ? [...pricing.included, pricing.includedSession] : pricing.included;
  return (
    <>
      <section className="sky page-top page-sky tall" data-tone="sky" style={{ textAlign: "center" }}>
        <div className="wrap">
          <h1 className="t-display" style={{ maxWidth: "18ch", marginInline: "auto" }}>{pricing.title}</h1>
          <div style={{ marginTop: "2rem" }}><CurrencyToggle /></div>
        </div>
      </section>

      <section className="ground" data-tone="ground" style={{ paddingBottom: "clamp(4rem, 10vh, 7rem)" }}>
        <div className="pull-up"><PriceBlock heading={null} toggle={false} /></div>
      </section>

      <section className="chapter ground-2" data-tone="ground">
        <div className="wrap">
          <Reveal><h2 className="t-h2">Your first three Mondays</h2></Reveal>
          <ol className="mondays">
            {pricing.mondays.map((m, i) => (
              <Reveal as="li" key={m.when} delay={i * 0.1}>
                <span aria-hidden="true" style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: "5.5rem" }}>
                  {Array.from({ length: (i + 1) * 3 }, (_, b) => <Brick key={b} level={(b % 3) + 1} style={{ width: 18 }} />)}
                </span>
                <h3 className="t-title" style={{ marginTop: "1rem" }}>{m.when}</h3>
                <p className="ink-2">{m.what}</p>
                <span className={`chip${i === 2 ? " on" : ""}`}>{m.charge}</span>
              </Reveal>
            ))}
          </ol>
          <p className="t-meta ink-2" style={{ marginTop: "1.5rem" }}>On one at a time, nothing is charged until you order a list.</p>
        </div>
      </section>

      <section className="chapter ground" data-tone="ground">
        <div className="wrap" style={{ display: "grid", gap: "clamp(4.5rem, 12vh, 7.5rem)" }}>
          <div>
            <Reveal><h2 className="t-h2">{pricing.includedTitle}</h2></Reveal>
            <ul className="got">
              {included.map((line, i) => (
                <Reveal as="li" className="paper" key={line} delay={i * 0.06}>
                  <Brick level={(i % 3) + 1} />
                  {line}
                </Reveal>
              ))}
            </ul>
          </div>

          <div>
            <Reveal>
              <h2 className="t-h2">{pricing.compareTitle}</h2>
              <p className="t-lead ink-2" style={{ marginTop: "1rem", maxWidth: "34rem" }}>{pricing.compare}</p>
            </Reveal>
            <div className="two-col" style={{ marginTop: "2rem" }}>
              <Reveal className="card">
                <h3 className="t-title">Monthly</h3>
                <p className="ink-2" style={{ marginTop: "0.5rem" }}>{pricing.monthly}</p>
              </Reveal>
              <Reveal className="card" delay={0.08}>
                <h3 className="t-title">One at a time</h3>
                <p className="ink-2" style={{ marginTop: "0.5rem" }}>{pricing.single}</p>
              </Reveal>
            </div>
          </div>

          <div className="founder-grid" style={{ alignItems: "start" }}>
            <Reveal>
              <h2 className="t-h2">{pricing.contributingTitle}</h2>
              <p className="t-lead ink-2" style={{ marginTop: "1rem" }}>{pricing.contributingLead}</p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="t-eyebrow ink-2">A month on monthly</p>
              <ol className="weeks" style={{ marginTop: "0.9rem" }}>
                {weeks.map((w) => (
                  <li key={w.week} data-s={w.s}><b>{w.week}</b>{w.what}</li>
                ))}
              </ol>
              <ol className="rules" style={{ marginTop: "2rem" }}>
                {pricing.contributing.map((r, i) => (
                  <li key={r}><span className="n">0{i + 1}</span>{r}</li>
                ))}
              </ol>
            </Reveal>
          </div>

          <Reveal className="narrow">
            <h2 className="t-h2">{pricing.refundsTitle}</h2>
            <p className="t-lead ink-2" style={{ marginTop: "1rem" }}>{pricing.refunds}</p>
          </Reveal>
        </div>
      </section>
      <ClosingBand line={home.closing} />
    </>
  );
}
