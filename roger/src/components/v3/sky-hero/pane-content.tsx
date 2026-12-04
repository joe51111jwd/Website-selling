import type { CSSProperties } from "react";

// What is written on each glass house. Everything is in the HTML from the first paint. Three of
// the panes step through a few states on a slow CSS clock (no script); the first state is the one
// that shows at load, with scripts off and under reduced motion.

/** Delay so that item n of count shows from n * step seconds into a cycle of count * step. */
const at = (n: number, count: number, step: number) =>
  ({ "--cyc": `${count * step}s`, animationDelay: n === 0 ? "0s" : `${n * step - count * step}s` }) as CSSProperties;

// Three ideas from the wall, the kind Peter names: answering new leads, matching listings to buyers, updating sellers.
const ideas = [
  { tab: "Idea 1 of 3", title: "Draft replies to new portal leads" },
  { tab: "Idea 2 of 3", title: "Check new listings against buyer wish lists" },
  { tab: "Idea 3 of 3", title: "Send sellers an update every Friday" },
];

/** This Monday's Cora Curation, one idea at a time. */
export function CurationPane() {
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Monday&rsquo;s Cora Curation</span>
        <span className="pc-dots" aria-hidden="true">
          {ideas.map((_, n) => (
            <i key={n} className="cyc-dot" style={at(n, ideas.length, 4.6)} />
          ))}
        </span>
      </p>
      <div className="pc-swap">
        {ideas.map((e, n) => (
          <div key={n} className="pc-slide cyc" data-n="3" style={at(n, ideas.length, 4.6)}>
            <p className="pc-tab">{e.tab}</p>
            <p className="pc-title">{e.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const steps = [
  { k: "Use", line: "Set up your AI agent" },
  { k: "Collect", line: "Zack reviews your week" },
  { k: "Curate", line: "Cora picks your three ideas" },
  { k: "Deploy", line: "Say yes to the ones you like" },
];

/** The weekly loop, with the active step walking round. */
export function LoopPane() {
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Every week</span>
      </p>
      <div className="pc-steps">
        {steps.map((s, n) => (
          <span key={s.k} className="cyc-pill" style={at(n, steps.length, 2.6)}>
            {s.k}
          </span>
        ))}
      </div>
      <div className="pc-swap">
        {steps.map((s, n) => (
          <p key={s.k} className="pc-slide pc-title cyc" style={at(n, steps.length, 2.6)}>
            {s.line}
          </p>
        ))}
      </div>
    </div>
  );
}

const weeks = [1, 2, 3, 4];

/** The count growing three at a time. */
export function StackPane() {
  return (
    <div className="pc pc-stack">
      <div>
        <p className="pc-label">
          <span>It compounds</span>
        </p>
        <p className="pc-title num pc-swap">
          {weeks.map((w, n) => (
            <span key={w} className="pc-slide cyc" style={at(n, weeks.length, 2.2)}>
              Week {w}
            </span>
          ))}
        </p>
      </div>
      <p className="pc-count num">
        <span className="pc-swap">
          {weeks.map((w, n) => (
            <span key={w} className="pc-slide cyc" style={at(n, weeks.length, 2.2)}>
              {w * 3}
            </span>
          ))}
        </span>
        <small>ideas set up</small>
      </p>
    </div>
  );
}

// Private details come out before the report leaves the agent's account: shown as grey tags.
const reportLines = [
  ["Answered a new lead from ", "client", " in 4 minutes"],
  ["Sent ", "buyer", " three new listings"],
  ["Updated ", "seller", " on this week\u2019s showings"],
];

/** Zack's Sunday write-up, private details already out. */
export function ReportPane() {
  return (
    <div className="pc">
      <p className="pc-label">
        <span>Zack&rsquo;s report, Sunday</span>
      </p>
      <ul className="pc-report">
        {reportLines.map((l, k) => (
          <li key={k}>
            {l[0]}
            <span className="tok" title="Removed by Zack">{l[1]}</span>
            {l[2] ?? ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
