import type { ReactNode } from "react";
import Link from "next/link";
import { clearedTestimonials, ctaLong, value } from "@/data/v3-copy";
import { closing, compounds, control, examplesTitle, price, questions, questionsTitle, statement } from "@/data/home-v1";
import { Questions } from "../questions";
import { StartLink } from "../start-link";
import { Win } from "./band";
import { CompoundMeter } from "./compound-meter";
import { Curation } from "./curation";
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

type ValueIcon = (typeof value.points)[number]["icon"];
const valueIcons: Record<ValueIcon, ReactNode> = {
  monday: <><rect x="4" y="5.5" width="18" height="16" rx="3" /><path d="M4 10.5h18M9 3.5v4M17 3.5v4" /><path d="M9.5 14.5h1M12.5 14.5h1M15.5 14.5h1" strokeWidth="2.2" /></>,
  fit: <><circle cx="13" cy="13" r="8.5" /><circle cx="13" cy="13" r="4.5" /><circle cx="13" cy="13" r="1" fill="currentColor" /></>,
  copy: <><rect x="8.5" y="8.5" width="13" height="13" rx="2.5" /><path d="M17.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v9A2.5 2.5 0 0 0 6 17.5h2.5" /></>,
  start: <><path d="M6 22V4.5" /><path d="M6 5h12.5l-2.5 4 2.5 4H6" /></>,
  lock: <><rect x="5" y="11.5" width="16" height="10.5" rx="2.5" /><path d="M8.5 11.5V8.5a4.5 4.5 0 0 1 9 0v3" /><path d="M13 15.5v2.5" /></>,
  grow: <><rect x="3.5" y="16" width="19" height="5.5" rx="1.5" /><rect x="6.5" y="10.25" width="13" height="5.5" rx="1.5" /><rect x="9.5" y="4.5" width="7" height="5.5" rx="1.5" /></>,
};

/** What Roger does for you: Peter's copy, word for word. The setup steps live on /how-it-works. */
export function Value() {
  return (
    <div className="wrap val">
      <div className="val-head">
        <p className="val-label">{value.label}</p>
        <h2 className="t-h2">{value.title}</h2>
        <p className="band-lead val-sub">{value.sub}</p>
      </div>
      <Win className="val-win" inner="val-in">
        <ul className="val-list">
          {value.points.map((pt) => (
            <li key={pt.lead}>
              <span className="val-icon" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  {valueIcons[pt.icon]}
                </svg>
              </span>
              <p>
                <strong>{pt.lead}</strong> {pt.body}
              </p>
            </li>
          ))}
        </ul>
        <p className="val-more">
          <Link href={value.link.href} className="link">
            {value.link.label}
          </Link>
        </p>
      </Win>
    </div>
  );
}

/** What agents say: the six quotes in Peter's marketing email, word for word, with full names. */
export function Proof() {
  const rows = clearedTestimonials.slice().sort((a, b) => a.position - b.position);
  if (!rows.length) return null;
  // three columns on a desk, in the email's order: Sylvia, then Christopher, then Ken and Robyn
  const cols = [rows.slice(0, 2), rows.slice(2, 4), rows.slice(4)];
  return (
    <div className="wrap proof">
      <div className="proof-head">
        <h2 className="t-h2">What agents say</h2>
        <p className="band-lead">From Roger&rsquo;s first pilot, with four agents at Royal LePage Signature.</p>
      </div>
      <div className="proof-grid">
        {cols.map((col, c) => (
          <ul key={c} className="proof-col">
            {col.map((t) => (
              <li key={t.quote}>
                <Win className="proof-win" inner="proof-in">
                  <figure data-feature={t.feature || undefined}>
                    <blockquote>
                      <p>&ldquo;{t.quote}&rdquo;</p>
                    </blockquote>
                    <figcaption>
                      <span className="proof-name">{t.name}</span>
                      <span className="sr-only">, </span>
                      <span className="proof-org">{t.role ? `${t.role}, ${t.org}` : t.org}</span>
                    </figcaption>
                  </figure>
                </Win>
              </li>
            ))}
          </ul>
        ))}
      </div>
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
