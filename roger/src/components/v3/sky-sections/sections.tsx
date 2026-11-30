import Link from "next/link";
import { ctaLong } from "@/data/v3-copy";
import { closing, compounds, control, examplesTitle, meet, price, questions, questionsTitle, statement } from "@/data/home-v1";
import { Questions } from "../questions";
import { Reveal } from "../reveal";
import { StartLink } from "../start-link";
import { Win } from "./band";
import { CountUp } from "./count-up";
import { Curation } from "./curation";
import { PriceOne } from "./price-one";

export function Statement() {
  // the first clause carries the line; the rest is quieter
  const cut = statement.indexOf(", with");
  return (
    <div className="wrap stmt">
      <Reveal as="p" className="stmt-line">
        {statement.slice(0, cut + 1)} <span className="stmt-rest">{statement.slice(cut + 2)}</span>
      </Reveal>
    </div>
  );
}

function AgentGlyph({ kind }: { kind: "zack" | "cora" }) {
  const common = { width: 30, height: 30, viewBox: "0 0 30 30", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "zack")
    return (
      <svg {...common}>
        <path d="M7 4.5h10l5 5v16H7z" />
        <path d="M17 4.5v5h5M10.5 14h8M10.5 18h5" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="4.5" y="6" width="21" height="5" rx="2.5" />
      <rect x="4.5" y="13" width="21" height="5" rx="2.5" />
      <rect x="4.5" y="20" width="21" height="5" rx="2.5" />
      <path d="M8 8.5h.01M8 15.5h.01M8 22.5h.01" strokeWidth="2.6" />
    </svg>
  );
}

export function Meet() {
  return (
    <div className="wrap meet">
      <Reveal as="h2" className="t-h2 band-head meet-head">
        {meet.title}
      </Reveal>
      <div className="meet-grid">
        {meet.agents.map((a, i) => (
          <Reveal key={a.key} delay={i * 0.12}>
            <Win className="meet-win" inner="meet-in">
              <div className="meet-top">
                <span className="meet-glyph" data-agent={a.key}>
                  <AgentGlyph kind={a.key} />
                </span>
                <span className="meet-when">{a.when}</span>
              </div>
              <h3 className="meet-name">
                {a.name} <span>{a.role}</span>
              </h3>
              <p className="meet-body">{a.body}</p>
            </Win>
          </Reveal>
        ))}
      </div>
      <Reveal as="p" className="meet-you" delay={0.25}>
        {meet.you}{" "}
        <Link href={meet.link.href} className="link">
          {meet.link.label}
        </Link>
      </Reveal>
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
  return (
    <div className="wrap compounds">
      <Reveal as="h2" className="t-h2">
        {compounds.title}
      </Reveal>
      <Reveal as="p" className="band-lead compounds-line" delay={0.08}>
        {compounds.line}
      </Reveal>
      <Reveal delay={0.15}>
        <Win className="weeks-win" inner="weeks-in">
          <ol className="weeks2">
            {compounds.frames.map((f, i) => (
              <li key={f.week} data-last={i === compounds.frames.length - 1 || undefined}>
                <p className="weeks2-n num">
                  <CountUp to={f.ideas} />
                </p>
                <p className="weeks2-k">
                  ideas
                  <span className="ink-2 num">Week {f.week}</span>
                </p>
              </li>
            ))}
          </ol>
        </Win>
      </Reveal>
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
    <div className="wrap price-wrap">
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
      </Reveal>
    </div>
  );
}
