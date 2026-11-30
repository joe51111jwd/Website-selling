"use client";

import { useEffect, useState } from "react";

// What is written on each glass pane. Each one moves on its own clock, slowly, so the sky
// always has something quietly happening in it. With reduced motion each shows one still state.

function useTick(ms: number, still: boolean, count: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % count), ms);
    return () => window.clearInterval(id);
  }, [ms, still, count]);
  return i;
}

const examples = [
  { tab: "On-demand video creation", title: "Phone camera roll to styled Reels" },
  { tab: "20 new prospects every day", title: "Daily prospect outreach drafts" },
  { tab: "A printed daily paper for the family", title: "Printable one-page daily paper for the kitchen table" },
];

/** This Monday's Cora Curation, one idea at a time. */
export function CurationPane({ still }: { still: boolean }) {
  const i = useTick(4600, still, examples.length);
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Cora Curation</span>
        <span className="pc-dots" aria-hidden="true">
          {examples.map((_, n) => (
            <i key={n} data-on={n === i || undefined} />
          ))}
        </span>
      </p>
      <div className="pc-swap">
        {examples.map((e, n) => (
          <div key={n} className="pc-slide" data-on={n === i || undefined}>
            <p className="pc-tab">{e.tab}</p>
            <p className="pc-title">{e.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const steps = [
  { k: "Use", line: "Set up your AI agents" },
  { k: "Collect", line: "Zack reviews your week" },
  { k: "Curate", line: "Cora picks your three ideas" },
  { k: "Deploy", line: "Approve the ideas you like" },
];

/** The weekly loop, with the active step walking round. */
export function LoopPane({ still }: { still: boolean }) {
  const i = useTick(2600, still, steps.length);
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Every week</span>
      </p>
      <div className="pc-steps">
        {steps.map((s, n) => (
          <span key={s.k} data-on={n === i || undefined}>
            {s.k}
          </span>
        ))}
      </div>
      <div className="pc-swap pc-swap-1">
        {steps.map((s, n) => (
          <p key={s.k} className="pc-slide pc-title" data-on={n === i || undefined}>
            {s.line}
          </p>
        ))}
      </div>
    </div>
  );
}

const weeks = [1, 2, 3, 4];

/** The stack growing three at a time. */
export function StackPane({ still }: { still: boolean }) {
  const i = useTick(2200, still, weeks.length + 1);
  const w = still ? 3 : weeks[Math.min(i, weeks.length - 1)];
  const shown = still ? 9 : i >= weeks.length ? 12 : w * 3;
  return (
    <div className="pc pc-stack">
      <div>
        <p className="pc-label">
          <span>It compounds</span>
        </p>
        <p className="pc-title num">
          Week {w}
          <span className="pc-sub"> · {shown} ideas set up</span>
        </p>
      </div>
      <div className="pc-bricks" aria-hidden="true">
        {Array.from({ length: 12 }, (_, n) => (
          <i key={n} data-on={n < shown || undefined} style={{ transitionDelay: `${(n % 3) * 70}ms` }} />
        ))}
      </div>
    </div>
  );
}

const reportLines = [
  ["Made Reels from ", "[album link]", ""],
  ["Drafted outreach to ", "[company]", ""],
  ["Printed the page for ", "[day]", ""],
];

/** Zack's Sunday write-up, line by line, private details already out. */
export function ReportPane({ still }: { still: boolean }) {
  const i = useTick(1500, still, reportLines.length + 3);
  const n = still ? reportLines.length : Math.min(i + 1, reportLines.length);
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Zack&rsquo;s report, Sunday</span>
      </p>
      <ul className="pc-report">
        {reportLines.map((l, k) => (
          <li key={k} data-on={k < n || undefined}>
            {l[0]}
            <span className="tok">{l[1]}</span>
            {l[2]}
          </li>
        ))}
      </ul>
    </div>
  );
}
