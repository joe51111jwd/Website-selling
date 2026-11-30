import Link from "next/link";
import type { CSSProperties } from "react";
import { cardLine, ctaLong } from "@/data/v3-copy";
import { closing, compounds, control, examplesTitle, loop, loopTitle, problem, questions, questionsTitle, price } from "@/data/home-v1";
import { Questions } from "../questions";
import { Reveal } from "../reveal";
import { StartLink } from "../start-link";
import { Win } from "./band";
import { Curation } from "./curation";
import { PriceOne } from "./price-one";

/** A painted brick, lit from the upper left like everything else on the page. */
function Brick({ i = 0, size }: { i?: number; size?: string }) {
  return <i className="bk" style={{ "--i": i, ...(size ? { "--u": size } : {}) } as CSSProperties} />;
}

/** Rows of three, stacked from the bottom. */
function Stack({ n, cols = 3, size }: { n: number; cols?: number; size?: string }) {
  return (
    <div className="stack" style={{ "--cols": cols } as CSSProperties} role="img" aria-label={`${n} ideas set up`}>
      {Array.from({ length: n }, (_, i) => (
        <Brick key={i} i={i} size={size} />
      ))}
    </div>
  );
}

export function Problem() {
  return (
    <div className="wrap problem">
      {problem.map(([a, b], i) => (
        <Reveal key={i} as="p" className="problem-line" delay={0.05}>
          {a} {b ? <span className="ink-2">{b}</span> : null}
        </Reveal>
      ))}
    </div>
  );
}

export function Loop4() {
  return (
    <div className="wrap">
      <Reveal as="h2" className="t-h2 band-head">
        {loopTitle}
      </Reveal>
      <ol className="loop4">
        {loop.map((s, i) => (
          <Reveal as="li" key={s.key} delay={i * 0.08}>
            <Win className="loop4-win" inner="loop4-in">
              <div className="loop4-top">
                <span className="loop4-num num" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="loop4-bricks" aria-hidden="true">
                  {s.bricks ? <Stack n={s.bricks} size="1rem" /> : <div className="loop4-empty"><i /><i /><i /></div>}
                </div>
              </div>
              <p className="loop4-key">{s.key}</p>
              <h3 className="loop4-title">{s.title}</h3>
              <p className="loop4-body ink-2">{s.body}</p>
            </Win>
          </Reveal>
        ))}
      </ol>
    </div>
  );
}

export function Examples() {
  return (
    <div className="wrap">
      <Reveal as="h2" className="t-h2 band-head">
        {examplesTitle}
      </Reveal>
      <Reveal>
        <Win className="cur-win" inner="cur-in">
          <Curation />
        </Win>
      </Reveal>
    </div>
  );
}

export function Compounds() {
  const [w1, w2, w3, w26] = compounds.frames;
  return (
    <div className="wrap">
      <div className="band-head-row">
        <Reveal as="h2" className="t-h2">
          {compounds.title}
        </Reveal>
        <Reveal as="p" className="band-lead" delay={0.08}>
          {compounds.line}
        </Reveal>
      </div>
      <div className="weeks">
        {[w1, w2, w3].map((f, i) => (
          <Reveal key={f.week} delay={i * 0.1}>
            <Win className="week-win" inner="week-in">
              <Stack n={f.ideas} />
              <p className="week-label num">
                Week {f.week}
                <span className="ink-2">{f.ideas} ideas</span>
              </p>
            </Win>
          </Reveal>
        ))}
        <Reveal delay={0.3} className="week-big">
          <Win className="week-win" inner="week-in">
            <Stack n={w26.ideas} cols={13} size="clamp(0.95rem, 1.6vw, 1.45rem)" />
            <p className="week-label num">
              Week {w26.week}
              <span className="ink-2">{w26.ideas} ideas</span>
            </p>
          </Win>
        </Reveal>
      </div>
    </div>
  );
}

function Icon({ kind }: { kind: "read" | "rules" | "off" }) {
  const common = { width: 28, height: 28, viewBox: "0 0 28 28", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "read")
    return (
      <svg {...common}>
        <rect x="5" y="3.5" width="18" height="21" rx="3" />
        <path d="M9.5 9.5h9M9.5 13.5h9M9.5 17.5h5.5" />
      </svg>
    );
  if (kind === "rules")
    return (
      <svg {...common}>
        <path d="M5 8h18M5 14h18M5 20h18" />
        <circle cx="10" cy="8" r="2.4" fill="var(--surface)" />
        <circle cx="18" cy="14" r="2.4" fill="var(--surface)" />
        <circle cx="12" cy="20" r="2.4" fill="var(--surface)" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="3.5" y="8.5" width="21" height="11" rx="5.5" />
      <circle cx="9" cy="14" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Control() {
  return (
    <div className="wrap control2">
      <div>
        <Reveal as="h2" className="t-h2">
          {control.title}
        </Reveal>
        <Reveal as="p" delay={0.1} className="control2-link">
          <Link href={control.link.href} className="link link-on-sky">
            {control.link.label}
          </Link>
        </Reveal>
      </div>
      <Reveal delay={0.05}>
        <Win inner="control2-in">
          <ul className="control2-list">
            {control.items.map((it) => (
              <li key={it.head}>
                <span className="control2-icon">
                  <Icon kind={it.icon} />
                </span>
                <div>
                  <p className="control2-head">{it.head}</p>
                  <p className="ink-2">{it.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Win>
      </Reveal>
    </div>
  );
}

export function Price() {
  return (
    <div className="wrap price-wrap" id="price">
      <Reveal as="h2" className="t-h2 band-head">
        {price.title}
      </Reveal>
      <Reveal>
        <Win className="price-win" inner="price-in">
          <PriceOne />
        </Win>
      </Reveal>
    </div>
  );
}

export function HomeQuestions() {
  return (
    <div className="wrap qs-wrap" id="questions">
      <Reveal as="h2" className="t-h2 band-head">
        {questionsTitle}
      </Reveal>
      <Reveal>
        <Win className="qs-win" inner="qs-in">
          <Questions items={questions} />
          <p className="qs-all">
            <Link href="/faq" className="link">
              All questions
            </Link>
          </p>
        </Win>
      </Reveal>
    </div>
  );
}

export function Closing() {
  return (
    <div className="wrap closing2">
      <Reveal as="h2" className="closing2-h">
        {closing}
      </Reveal>
      <Reveal delay={0.1} className="closing2-cta">
        <StartLink className="btn btn-hero">{ctaLong}</StartLink>
        <p className="closing2-card">{cardLine}</p>
      </Reveal>
      <div className="closing2-seam" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <Brick key={i} i={i} />
        ))}
      </div>
    </div>
  );
}
