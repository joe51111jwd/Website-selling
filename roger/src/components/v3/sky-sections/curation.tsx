"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { curationExamples, type CurationExample } from "@/data/curation-examples";
import { examplesFacts, examplesShort, examplesTabs } from "@/data/home-v1";
import { DraftsVisual, PaperVisual, ReelsVisual } from "./curation-visuals";

const visuals = [ReelsVisual, DraftsVisual, PaperVisual];
const SHOW_MS = 7000;

function TabIcon({ kind }: { kind: "reels" | "mail" | "paper" }) {
  const c = { width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "reels")
    return (
      <svg {...c}>
        <rect x="5" y="2.5" width="10" height="15" rx="2.5" />
        <path d="M8.6 7.6v4.8l3.8-2.4z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (kind === "mail")
    return (
      <svg {...c}>
        <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
        <path d="M3 5.5l7 5.2 7-5.2" />
      </svg>
    );
  return (
    <svg {...c}>
      <path d="M5.5 2.5h6.5l2.5 2.5v12.5h-9z" />
      <path d="M8 8h4.5M8 11h4.5M8 14h2.5" />
    </svg>
  );
}

function asText(e: CurationExample) {
  const steps = e.playbook.map((p, i) => `${i + 1}. ${p.label}\n${p.lines.map((l) => (p.lines.length > 1 ? `- ${l}` : l)).join("\n")}`).join("\n\n");
  return `${e.prompt}\n\n${e.title}\n\n${steps}`;
}

/** Arrow keys move along a row of tabs. */
function useRoving(n: number, at: number, go: (i: number) => void, vertical = false) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (ev: KeyboardEvent) => {
    const next = vertical ? "ArrowDown" : "ArrowRight";
    const prev = vertical ? "ArrowUp" : "ArrowLeft";
    let i = at;
    if (ev.key === next) i = (at + 1) % n;
    else if (ev.key === prev) i = (at - 1 + n) % n;
    else if (ev.key === "Home") i = 0;
    else if (ev.key === "End") i = n - 1;
    else return;
    ev.preventDefault();
    go(i);
    refs.current[i]?.focus();
  };
  return { refs, onKey };
}

/**
 * The three live examples in one window of fixed height. Each shows what it makes, three facts and
 * the copy button. The playbook is one tap away and opens in the same space, a step at a time.
 */
export function Curation() {
  const [tab, setTab] = useState(0);
  const [book, setBook] = useState(false);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  // nothing animates at first paint; only a change of idea slides in
  const [swapped, setSwapped] = useState(false);
  // true: walking on its own; false: off screen; null: the visitor has taken over
  const [auto, setAuto] = useState<boolean | null>(false);
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  // the tabs walk on their own while the window is on screen, until someone picks one
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setAuto((a) => (a === null ? a : e.isIntersecting)), { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const e = curationExamples[tab];
  const part = e.playbook[step];
  const Visual = visuals[tab];

  const goTab = (i: number) => {
    setSwapped(true);
    setTab(i);
    setStep(0);
    setBook(false);
    setCopied(false);
  };
  const pick = (i: number) => {
    setAuto(null);
    goTab(i);
  };
  const tabs = useRoving(curationExamples.length, tab, pick);
  const steps = useRoving(e.playbook.length, step, setStep, true);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(e));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="cur" ref={root} data-auto={auto === true && !book ? "" : undefined} data-swapped={swapped || undefined}>
      <div className="cur-bar">
        <div className="cur-tabs" role="tablist" aria-label="Examples" onKeyDown={tabs.onKey}>
          {curationExamples.map((x, i) => {
            const t = examplesTabs[x.tab];
            return (
              <button
                key={x.tab}
                ref={(el) => void (tabs.refs.current[i] = el)}
                role="tab"
                type="button"
                id={`${base}-t${i}`}
                aria-selected={i === tab}
                aria-controls={`${base}-p`}
                tabIndex={i === tab ? 0 : -1}
                onClick={() => pick(i)}
                data-icon={t?.icon}
              >
                <span className="ct-icon">{t ? <TabIcon kind={t.icon} /> : null}</span>
                <span className="ct-text">
                  <span className="ct-kind">
                    Idea {i + 1} · {t?.kind}
                  </span>
                  <span className="ct-name">{t?.short ?? x.tab}</span>
                </span>
                {i === tab ? (
                  <span className="ct-bar" aria-hidden="true">
                    <i key={tab} style={{ animationDuration: `${SHOW_MS}ms` }} onAnimationEnd={() => auto === true && !book && goTab((tab + 1) % curationExamples.length)} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cur-body" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t${tab}`}>
        <div className="cur-stage" data-book={book || undefined}>
          {book ? (
            <div className="cur-pb" key={`b${tab}`}>
              <div className="cur-steps" role="tablist" aria-orientation="vertical" aria-label="Playbook steps" onKeyDown={steps.onKey}>
                {e.playbook.map((p, i) => (
                  <button
                    key={p.label}
                    ref={(el) => void (steps.refs.current[i] = el)}
                    role="tab"
                    type="button"
                    id={`${base}-s${i}`}
                    aria-selected={i === step}
                    aria-controls={`${base}-sp`}
                    tabIndex={i === step ? 0 : -1}
                    onClick={() => setStep(i)}
                  >
                    <span className="cur-n num">{i + 1}</span>
                    <span className="cur-l">{p.label.replace(/ \(answer once\)$/, "")}</span>
                  </button>
                ))}
              </div>
              <div className="cur-panel" role="tabpanel" id={`${base}-sp`} aria-labelledby={`${base}-s${step}`} tabIndex={0} key={`${tab}-${step}`}>
                {part.lines.length > 1 ? (
                  <ul>
                    {part.lines.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{part.lines[0]}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="cur-vis" key={`v${tab}`}>
              <Visual />
            </div>
          )}
        </div>

        <div className="cur-idea" key={`i${tab}`}>
          <h3 className="cur-title">{e.title}</h3>
          <p className="cur-summary">{examplesShort[e.tab] ?? e.summary}</p>
          <dl className="cur-facts">
            {(examplesFacts[e.tab] ?? []).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="cur-actions">
            <button type="button" className="btn btn-sm" onClick={copy} aria-live="polite">
              {copied ? "Copied" : "Copy prompt and playbook"}
            </button>
            <button type="button" className="cur-toggle" aria-pressed={book} onClick={() => setBook((b) => !b)}>
              {book ? "Back to the idea" : `Read the playbook (${e.playbook.length} steps)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
