"use client";

import { ctaLong } from "@/data/v3-copy";
import { price } from "@/data/home-v1";
import { useCurrency } from "../currency";
import { StartLink } from "../start-link";

/** One plan, one card: US$200/month, or CA$280/month in Canada. */
export function PriceOne() {
  const { cur, setCur } = useCurrency();
  const p = cur === "CAD" ? price.cad : price.usd;
  return (
    <div className="price1">
      <div className="price1-top">
        <p className="price1-plan">{price.plan}</p>
        <div className="seg" role="group" aria-label="Currency">
          {(["USD", "CAD"] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cur === c} onClick={() => setCur(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <p className="price1-amount num">
        {p.amount}
        <span className="price1-per">{p.per}</span>
      </p>
      <p className="price1-tax ink-2">
        {p.tax}. {p.other}.
      </p>
      <p className="price1-line">{price.line}</p>
      <div className="price1-cta">
        <StartLink className="btn">{ctaLong}</StartLink>
      </div>
      <p className="price1-trial ink-2">{price.trial}</p>
    </div>
  );
}
