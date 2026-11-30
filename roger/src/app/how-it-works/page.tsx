import type { Metadata } from "next";
import Link from "next/link";
import { ClosingBand } from "@/components/v3/blocks";
import { Brick } from "@/components/v3/bricks";
import { PasteBlock } from "@/components/v3/idea-card";
import { Radar, ScoreList } from "@/components/v3/radar";
import { Reveal } from "@/components/v3/reveal";
import { Wash } from "@/components/v3/wash";
import { siteConfig } from "@/data/config";
import { sampleIdeas } from "@/data/sample-ideas";
import { hiw, home } from "@/data/v3-copy";
import { zackAgents, zackFile, zackVersion } from "@/data/zack";

export const metadata: Metadata = {
  title: "How it works",
  description: "The week, Zack and Cora in detail, the anatomy of an idea, and your first two weeks.",
};

const jump = [
  ["#zack", "Zack"],
  ["#cora", "Cora"],
  ["#idea", "An idea"],
  ["#trial", "Your first two weeks"],
];

const icon = {
  mail: <path d="M3 6.5h16v11H3zM3 7l8 6 8-6" />,
  cal: <path d="M4 6h14v12H4zM4 10h14M8 4v3M14 4v3" />,
  file: <path d="M6 3.5h7l4 4v11H6zM13 3.5v4h4" />,
};
const Glyph = ({ d }: { d: keyof typeof icon }) => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icon[d]}
    <path d="M3 19L19 3" strokeWidth="1.5" />
  </svg>
);

export default function HowItWorksPage() {
  const idea = sampleIdeas[0];
  const { zack, cora } = hiw;
  // Wednesday mentions the stats email only once B2 ships.
  const week = hiw.week.map((d) =>
    d.day === "Wednesday" && siteConfig.flags.statsEmail ? { ...d, time: "9:00 AM", what: "A short email shows where your stack stands." } : d,
  );
  const partNames = [...idea.playbook.map((p) => p.label), "Paste to install"];

  return (
    <>
      {/* 1. The week, on one sky that runs from Sunday night to Monday morning */}
      <section className="dawn" data-tone="night" id="week">
        <div className="dawn-sky" aria-hidden="true" />
        <div className="wrap">
          <h1 className="t-display">{hiw.title}</h1>
          <p className="t-lead" style={{ marginTop: "1.25rem", maxWidth: "32rem" }}>{hiw.sub}</p>
          <nav className="jump" aria-label="On this page">
            {jump.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <ol className="week-rail">
            {week.map((d, i) => (
              <Reveal as="li" className="wk" key={d.day} delay={i * 0.08}>
                <p className="wk-time">{d.time}</p>
                <h2 className="wk-day">{d.day}</h2>
                <div className="wk-card">
                  <p>{d.what}</p>
                  <p className="wk-you"><span>You</span>{d.you}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <p className="t-meta" style={{ marginTop: "1.5rem", opacity: 0.85 }}>{hiw.timezone}</p>
        </div>
      </section>

      {/* 2. Zack, as a bento */}
      <section className="chapter ground" data-tone="ground" id="zack" style={{ scrollMarginTop: "3rem" }}>
        <div className="wrap">
          <Reveal>
            <p className="t-eyebrow ink-2">{zack.eyebrow}</p>
            <h2 className="t-h2" style={{ marginTop: "0.75rem" }}>{zack.title}</h2>
            <p className="t-lead ink-2" style={{ marginTop: "0.9rem", maxWidth: "34rem" }}>{zack.sub}</p>
          </Reveal>
          <div className="bento">
            <Reveal className="bt bt-img">
              <h3>{zack.reads.title}</h3>
              <p>{zack.reads.body}</p>
            </Reveal>
            <Reveal className="bt bt-blue" delay={0.06}>
              <p className="seven"><b>7</b><span>{zack.seven.label}</span></p>
              <p>{zack.seven.body}</p>
              <div className="days" aria-hidden="true">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <i key={i}>{d}</i>)}
              </div>
            </Reveal>
            <Reveal className="bt bt-paper" delay={0.12}>
              <h3>{zack.never.title}</h3>
              <ul className="never">
                {zack.never.items.map((t, i) => (
                  <li key={t}><Glyph d={(["mail", "cal", "file"] as const)[i]} />{t}<em>Never</em></li>
                ))}
              </ul>
            </Reveal>
            <Reveal className="bt bt-dark">
              <h3>{zack.removes.title}</h3>
              <ul className="swap">
                {zack.removes.rows.map((r) => (
                  <li key={r.to}><span>{r.from}</span><span className="arrow" aria-hidden="true">→</span><code>{r.to}</code></li>
                ))}
              </ul>
              <p className="t-small ink-2">{zack.removes.note}</p>
            </Reveal>
            <Reveal className="bt bt-line" delay={0.06}>
              <h3>{zack.change.title}</h3>
              <ul className="knobs">
                {zack.change.items.map((t) => <li key={t}>{t}<span className="knob" aria-hidden="true" /></li>)}
              </ul>
              <p className="t-small ink-2">{zack.change.note}</p>
            </Reveal>
            <Reveal className="bt bt-wide">
              <div>
                <h3>{zack.files.title}</h3>
                <p className="t-small ink-2" style={{ marginTop: "0.25rem" }}>{zack.files.body} Version {zackVersion}.</p>
              </div>
              <div className="files">
                {zackAgents.map((a) => (
                  <a key={a.slug} href={zackFile(a.slug)}>Zack for {a.name}<small>.md</small></a>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. Cora: the pool, and how one idea scored */}
      <section className="chapter ground-2" data-tone="ground" id="cora" style={{ scrollMarginTop: "3rem" }}>
        <div className="wrap cora-grid">
          <Reveal className="cora-photo"><span className="sr-only">A field of blue bricks, with three ivory bricks lifted out of it.</span></Reveal>
          <Reveal delay={0.08}>
            <p className="t-eyebrow ink-2">{cora.eyebrow}</p>
            <h2 className="t-h2" style={{ marginTop: "0.75rem" }}>{cora.title}</h2>
            <p className="t-lead ink-2" style={{ marginTop: "0.9rem", maxWidth: "34rem" }}>{cora.sub}</p>
            <div className="radar-card paper">
              <Radar factors={idea.factors} />
              <div>
                <p className="t-meta ink-2" style={{ marginBottom: "0.5rem" }}>{cora.chart}</p>
                <ScoreList factors={idea.factors} />
              </div>
            </div>
            <ul className="nevers">
              {cora.never.map((t, i) => <li key={t}><Brick level={i + 2} />{t}</li>)}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 4. The anatomy of an idea: one document on a dark desk */}
      <section className="vault" data-tone="vault" id="idea" style={{ scrollMarginTop: "0" }}>
        <div className="wrap anatomy-grid">
          <div className="anatomy-side">
            <p className="t-eyebrow ink-2">{hiw.idea.eyebrow}</p>
            <h2 className="t-h2" style={{ marginTop: "0.75rem" }}>{hiw.idea.title}</h2>
            <p className="t-lead ink-2" style={{ marginTop: "0.9rem" }}>{hiw.idea.sub}</p>
            <ol className="parts-index">
              {partNames.map((n, i) => <li key={n}><span>{i + 1}</span>{n}</li>)}
            </ol>
          </div>
          <Reveal className="doc-paper">
            <p className="preface"><b>{hiw.idea.prefaceLabel}</b>{siteConfig.v3.playbookPreface}</p>
            <h3 className="doc-title">{idea.title}</h3>
            {idea.playbook.map((p, i) => (
              <div className="part" key={p.label}>
                <span className="n" aria-hidden="true">{i + 1}</span>
                <div className="lab"><b>{p.label}</b><small>{p.note}</small></div>
                <div className="body">
                  {p.text && <p>{p.text}</p>}
                  {p.items && (p.ordered ? <ol>{p.items.map((t) => <li key={t}>{t}</li>)}</ol> : <ul>{p.items.map((t) => <li key={t}>{t}</li>)}</ul>)}
                </div>
              </div>
            ))}
            <div className="part">
              <span className="n" aria-hidden="true">9</span>
              <div className="lab"><b>Paste to install</b><small>{hiw.idea.pasteNote}</small></div>
              <div className="body"><PasteBlock idea={idea} /></div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. The first two weeks, on the wash */}
      <Wash>
        <section className="chapter" id="trial" style={{ scrollMarginTop: "0" }}>
          <div className="wrap">
            <Reveal><h2 className="t-h2">{hiw.trial.title}</h2></Reveal>
            <ol className="mondays four">
              {hiw.trial.steps.map((t, i) => (
                <Reveal as="li" key={t.when} delay={i * 0.08}>
                  <span aria-hidden="true" style={{ display: "flex", gap: 4, flexWrap: "wrap", width: 62, minHeight: "3.9rem", alignContent: "flex-start" }}>
                    {Array.from({ length: Math.max(3, i * 3) }, (_, b) => <Brick key={b} level={(b % 3) + 1} empty={i === 0} style={{ width: 18 }} />)}
                  </span>
                  <h3 className="t-title" style={{ marginTop: "1rem" }}>{t.when}</h3>
                  <p className="ink-2">{t.what}</p>
                  <span className={`chip${i === 3 ? " on" : ""}`}>{t.chip}</span>
                </Reveal>
              ))}
            </ol>
            <p className="t-small" style={{ marginTop: "1.75rem" }}>{hiw.trial.note}</p>
          </div>
        </section>
      </Wash>

      {/* 6. No AI agent yet */}
      <section className="chapter ground" data-tone="ground" id="no-agent">
        <div className="wrap split-band">
          <Reveal><h2 className="t-h2">{hiw.noAgent.title}</h2></Reveal>
          <Reveal delay={0.08}>
            <p className="t-lead ink-2">{hiw.noAgent.body}</p>
            <p style={{ marginTop: "1.5rem" }}><Link className="btn btn-ink" href="/getstarted">{hiw.noAgent.link}</Link></p>
          </Reveal>
        </div>
      </section>

      <ClosingBand line={home.closing} />
    </>
  );
}
