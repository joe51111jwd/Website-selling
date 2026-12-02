import Link from "next/link";
import { clearedTestimonials, ctaLong, hiw } from "@/data/v3-copy";
import { closing, compounds, control, examplesTitle, price, questions, questionsTitle, statement } from "@/data/home-v1";
import { Questions } from "../questions";
import { StartLink } from "../start-link";
import { Win } from "./band";
import { CompoundMeter } from "./compound-meter";
import { Curation } from "./curation";
import { Defs, Path } from "./path";
import { PriceOne } from "./price-one";

export function Statement() {
  return (
    <div className="wrap stmt">
      <p className="stmt-line">
        {statement.lead} <span className="stmt-rest">{statement.rest}</span>
      </p>
    </div>
  );
}

export function HowItWorks() {
  return (
    <div className="wrap hiw2">
      <div className="hiw2-head">
        <h2 className="t-h2">{hiw.title}</h2>
        <p className="band-lead">{hiw.sub}</p>
      </div>
      <Win className="hiw2-win" inner="hiw2-in">
        <Path />
        <Defs />
        <p className="hiw2-more">
          <Link href="/how-it-works" className="link">
            Meet Zack and Cora, and see an idea up close
          </Link>
        </p>
      </Win>
    </div>
  );
}

/** What agents say: the live testimonials, as written. */
export function Proof() {
  const rows = clearedTestimonials.slice().sort((a, b) => a.position - b.position);
  if (!rows.length) return null;
  return (
    <div className="wrap proof">
      <h2 className="t-h2 band-head">What people say</h2>
      <ul className="proof-grid">
        {rows.map((t) => (
          <li key={t.quote}>
            <Win className="proof-win" inner="proof-in">
              <figure>
                <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption>{t.name}</figcaption>
              </figure>
            </Win>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Examples() {
  return (
    <div className="wrap">
      <h2 className="t-h2 band-head">
        {examplesTitle}
      </h2>
      <div>
        <Win className="cur-win" inner="cur-in">
          <Curation />
        </Win>
      </div>
    </div>
  );
}

export function Compounds() {
  return (
    <div className="wrap compounds">
      <h2 className="t-h2">
        {compounds.title}
      </h2>
      <p className="band-lead compounds-line">
        {compounds.line}
      </p>
      <CompoundMeter />
    </div>
  );
}

function Icon({ kind }: { kind: "read" | "rules" | "off" }) {
  const common = { width: 26, height: 26, viewBox: "0 0 28 28", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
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
        <h2 className="t-h2">
          {control.title}
        </h2>
        <p className="control2-link">
          <Link href={control.link.href} className="link link-on-sky">
            {control.link.label}
          </Link>
        </p>
      </div>
      <div>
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
      </div>
    </div>
  );
}

export function Price() {
  return (
    <div className="wrap price-wrap">
      <h2 className="t-h2 band-head">
        {price.title}
      </h2>
      <div>
        <Win className="price-win" inner="price-in">
          <PriceOne />
        </Win>
      </div>
    </div>
  );
}

export function HomeQuestions() {
  return (
    <div className="wrap qs-wrap" id="questions">
      <h2 className="t-h2 band-head">
        {questionsTitle}
      </h2>
      <div>
        <Win className="qs-win" inner="qs-in">
          <Questions items={questions} />
          <p className="qs-all">
            <Link href="/faq" className="link">
              All questions
            </Link>
          </p>
        </Win>
      </div>
    </div>
  );
}

export function Closing() {
  return (
    <div className="wrap closing2">
      <h2 className="closing2-h">
        {closing}
      </h2>
      <div className="closing2-cta">
        <StartLink className="btn btn-hero">{ctaLong}</StartLink>
      </div>
    </div>
  );
}
