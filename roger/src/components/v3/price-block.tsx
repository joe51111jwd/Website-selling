"use client";

import { prices, type Currency, type StartPath } from "@/data/config";
import { cardLine, ctaLong, trialLine } from "@/data/v3-copy";
import { useCurrency } from "./currency";
import { Reveal } from "./reveal";
import { StartLink } from "./start-link";

export function CurrencyToggle() {
  const { cur, setCur } = useCurrency();
  return (
    <div className="cur-toggle" role="group" aria-label="Currency">
      {(["USD", "CAD"] as Currency[]).map((c) => (
        <button key={c} type="button" aria-pressed={cur === c} onClick={() => setCur(c)}>{c}</button>
      ))}
    </div>
  );
}

/** Three quiet cards that settle on the wash: the two free lists, then the two ways to buy.
    Monthly is the marked choice. The currency code always follows the amount; a bare "$" never appears.
    One copper button, under the cards. */
export function PriceBlock({ path, heading = "Two free Monday lists. Then pick how you pay.", as: H = "h2" }: { path?: StartPath; heading?: string; as?: "h1" | "h2" }) {
  const { cur } = useCurrency();
  const p = prices(cur);
  return (
    <div className="wrap" style={{ textAlign: "center" }}>
      <H className="t-h2" style={{ maxWidth: "40rem", marginInline: "auto" }}>{heading}</H>
      <div style={{ marginTop: "1.75rem" }}><CurrencyToggle /></div>
      <div className="plans">
        <Reveal className="plan paper">
          <span className="tag quiet">First</span>
          <h3 className="t-title">Your first two lists</h3>
          <p className="amount"><span className="n">Free</span></p>
          <p className="t-small ink-2">Two Monday lists, three ideas each. A card is asked for when you start and is not charged for these.</p>
        </Reveal>
        <Reveal className="plan paper" delay={0.1} style={{ boxShadow: "0 0 0 1.5px var(--ink), 0 30px 50px -24px rgb(var(--shadow) / 0.5)" }}>
          <span className="tag">Most people choose this</span>
          <h3 className="t-title">Monthly</h3>
          <p className="amount"><span className="n">{p.symbol}{p.monthly}</span><span className="per">/ month {p.code}</span></p>
          <p className="t-small ink-2">Three ideas every Monday. Charged once a month, starting with your third list.</p>
        </Reveal>
        <Reveal className="plan paper" delay={0.2}>
          <span className="tag quiet">Or</span>
          <h3 className="t-title">One list at a time</h3>
          <p className="amount"><span className="n">{p.symbol}{p.list}</span><span className="per">/ list {p.code}</span></p>
          <p className="t-small ink-2">Order a list for any Monday you want one. Charged only when you order.</p>
        </Reveal>
      </div>
      <p className="t-small" style={{ maxWidth: "40rem", margin: "2rem auto 0" }}>{trialLine}</p>
      <p className="t-meta ink-2" style={{ marginTop: "0.5rem" }}>Prices shown before tax, {p.tax}. Cancel any time in one click.</p>
      <div style={{ marginTop: "2rem" }}><StartLink path={path}>{ctaLong}</StartLink></div>
      <p className="t-meta ink-2" style={{ marginTop: "0.9rem" }}>{cardLine}</p>
    </div>
  );
}
