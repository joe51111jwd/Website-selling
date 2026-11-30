"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { curationExamples, type CurationExample } from "@/data/curation-examples";

function asText(e: CurationExample) {
  const steps = e.playbook.map((p, i) => `${i + 1}. ${p.label}\n${p.lines.map((l) => (p.lines.length > 1 ? `- ${l}` : l)).join("\n")}`).join("\n\n");
  return `${e.prompt}\n\n${e.title}\n\n${steps}`;
}

/** The three live examples, as one window: tabs along the top, the idea on the left, its playbook folded on the right. */
export function Curation() {
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const e = curationExamples[tab];

  const go = (i: number) => {
    setTab(i);
    setOpen(null);
    setCopied(false);
  };
  const onKey = (ev: KeyboardEvent) => {
    const n = curationExamples.length;
    let i = tab;
    if (ev.key === "ArrowRight") i = (tab + 1) % n;
    else if (ev.key === "ArrowLeft") i = (tab - 1 + n) % n;
    else if (ev.key === "Home") i = 0;
    else if (ev.key === "End") i = n - 1;
    else return;
    ev.preventDefault();
    go(i);
    tabs.current[i]?.focus();
  };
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
    <div className="cur">
      <div className="cur-bar">
        <p className="cur-when">
          <span className="cur-dot" aria-hidden="true" />
          Monday, 7:00 <span className="ink-2">· Cora Curation</span>
        </p>
        <div className="cur-tabs" role="tablist" aria-label="Examples" onKeyDown={onKey}>
          {curationExamples.map((x, i) => (
            <button
              key={x.tab}
              ref={(el) => void (tabs.current[i] = el)}
              role="tab"
              type="button"
              id={`${base}-t${i}`}
              aria-selected={i === tab}
              aria-controls={`${base}-p`}
              tabIndex={i === tab ? 0 : -1}
              onClick={() => go(i)}
            >
              {x.tab}
            </button>
          ))}
        </div>
      </div>

      <div className="cur-body" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t${tab}`} key={tab}>
        <div className="cur-idea">
          <p className="cur-k">The idea</p>
          <h3 className="cur-title">{e.title}</h3>
          <p className="cur-summary">{e.summary}</p>
          <div className="cur-copy">
            <p className="cur-k">What to copy</p>
            <p className="cur-note">{e.copyNote}</p>
            <blockquote className="cur-prompt">{e.prompt}</blockquote>
            <button type="button" className="btn btn-sm cur-btn" onClick={copy} aria-live="polite">
              {copied ? "Copied" : "Copy prompt and playbook"}
            </button>
          </div>
        </div>

        <div className="cur-play">
          <p className="cur-k">
            The playbook <span className="ink-2">· {e.playbook.length} steps</span>
          </p>
          <ol className="cur-steps">
            {e.playbook.map((p, i) => {
              const isOpen = open === i;
              return (
                <li key={p.label} data-open={isOpen || undefined}>
                  <button type="button" aria-expanded={isOpen} aria-controls={`${base}-s${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                    <span className="cur-n num">{i + 1}</span>
                    <span className="cur-l">{p.label}</span>
                    <span className="pm" aria-hidden="true" />
                  </button>
                  <div className="cur-a" id={`${base}-s${i}`} role="region" data-open={isOpen || undefined}>
                    <div>
                      {p.lines.length > 1 ? (
                        <ul>
                          {p.lines.map((l) => (
                            <li key={l}>{l}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>{p.lines[0]}</p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
