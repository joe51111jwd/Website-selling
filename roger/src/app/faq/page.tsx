import type { Metadata } from "next";
import { ClosingBand } from "@/components/v3/blocks";
import { Questions } from "@/components/v3/questions";
import { Wash } from "@/components/v3/wash";
import { siteConfig } from "@/data/config";
import { faqGroups, faqIntro, faqs, home } from "@/data/v3-copy";

export const metadata: Metadata = { title: "Questions", description: "Getting started, Zack and privacy, Cora and the ideas, price and billing." };

const slug = (g: string) => g.toLowerCase().replace(/[^a-z]+/g, "-");

export default function FaqPage() {
  return (
    <>
      <Wash>
        <section className="page-top" style={{ paddingBottom: "clamp(3.5rem, 9vh, 6rem)" }}>
          <div className="wrap">
            <h1 className="t-display">Questions</h1>
            <p className="t-lead" style={{ marginTop: "1.25rem", maxWidth: "32rem" }}>{faqIntro}</p>
          </div>
        </section>
      </Wash>
      <section className="ground" data-tone="ground" style={{ paddingBlock: "clamp(3rem, 8vh, 5rem) clamp(5rem, 12vh, 9rem)" }}>
        <div className="wrap faq-grid">
          <nav className="faq-nav" aria-label="Question groups">
            {faqGroups.map((g) => <a key={g} href={`#${slug(g)}`}>{g}</a>)}
          </nav>
          <div>
            {faqGroups.map((g) => (
              <section key={g} id={slug(g)} className="faq-group paper">
                <h2 className="t-h3" style={{ marginBottom: "0.5rem" }}>{g}</h2>
                <Questions items={faqs.filter((f) => f.group === g)} />
              </section>
            ))}
            <div className="faq-group card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
              <p className="t-title">Something we did not answer?</p>
              <a className="btn btn-ink" href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
            </div>
          </div>
        </div>
      </section>
      <ClosingBand line={home.closing} />
    </>
  );
}
