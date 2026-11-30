"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { Idea } from "@/data/sample-ideas";
import { PasteBlock } from "./idea-card";

/**
 * One idea, taken apart. The parts are tabs down the side; the page on the right shows one part at a
 * time and never changes height, so the whole anatomy fits on a screen.
 */
export function Anatomy({ idea, prefaceLabel, preface, pasteNote }: { idea: Idea; prefaceLabel: string; preface: string; pasteNote: string }) {
  const parts = [...idea.playbook.map((p) => ({ label: p.label, note: p.note })), { label: "Paste to install", note: pasteNote }];
  const [at, setAt] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (ev: KeyboardEvent) => {
    let i = at;
    if (ev.key === "ArrowDown" || ev.key === "ArrowRight") i = (at + 1) % parts.length;
    else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") i = (at - 1 + parts.length) % parts.length;
    else if (ev.key === "Home") i = 0;
    else if (ev.key === "End") i = parts.length - 1;
    else return;
    ev.preventDefault();
    setAt(i);
    refs.current[i]?.focus();
  };
  const p = idea.playbook[at];

  return (
    <div className="anat">
      <div className="anat-tabs" role="tablist" aria-orientation="vertical" aria-label="Parts of an idea" onKeyDown={onKey}>
        {parts.map((x, i) => (
          <button
            key={x.label}
            ref={(el) => void (refs.current[i] = el)}
            role="tab"
            type="button"
            id={`${base}-t${i}`}
            aria-selected={i === at}
            aria-controls={`${base}-p`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
          >
            <span className="anat-n num">{i + 1}</span>
            <span>{x.label}</span>
          </button>
        ))}
      </div>
      <div className="anat-paper doc-paper">
        <p className="preface">
          <b>{prefaceLabel}</b>
          {preface}
        </p>
        <h3 className="doc-title">{idea.title}</h3>
        <div className="anat-part" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t${at}`} key={at}>
          <p className="anat-lab">
            <span className="anat-n num">{at + 1}</span>
            <b>{parts[at].label}</b>
            <small>{parts[at].note}</small>
          </p>
          <div className="anat-body">
            {p ? (
              <>
                {p.text && <p>{p.text}</p>}
                {p.items &&
                  (p.ordered ? (
                    <ol>
                      {p.items.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ol>
                  ) : (
                    <ul>
                      {p.items.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  ))}
              </>
            ) : (
              <PasteBlock idea={idea} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
