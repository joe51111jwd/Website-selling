// What each example makes, drawn in HTML: no photographs, no invented names. Every label is a
// placeholder or a line from that example's own playbook.

/** Three finished vertical Reels, fanned out. */
export function ReelsVisual() {
  const reels = [
    { sky: "/sky2/golden-sm.webp", pos: "30% 40%", text: "A weekend in [your neighbourhood]" },
    { sky: "/sky2/day-sm.webp", pos: "70% 80%", text: "Things I love about the area" },
    { sky: "/sky2/dawn-sm.webp", pos: "60% 85%", text: "Local shops and spots" },
  ];
  return (
    <div className="vis vis-reels" aria-hidden="true">
      {reels.map((r, i) => (
        <div key={i} className="reel" style={{ backgroundImage: `url(${r.sky})`, backgroundPosition: r.pos }}>
          <span className="reel-bar">
            <i style={{ width: `${[64, 38, 82][i]}%` }} />
          </span>
          <span className="reel-text">{r.text}</span>
          <span className="reel-play" />
        </div>
      ))}
      <span className="vis-tag">3 Reels, ready to approve</span>
    </div>
  );
}

/** A Drafts folder with the morning's batch in it, unsent. */
export function DraftsVisual() {
  const rows = [
    ["[TO: contact name]", "[Organization]: a 20-minute call?"],
    ["[contact name]", "[Organization]: a 20-minute call?"],
    ["[contact name]", "[Organization]: a 20-minute call?"],
    ["[contact name]", "[Organization]: a 20-minute call?"],
    ["[contact name]", "[Organization]: a 20-minute call?"],
  ];
  return (
    <div className="vis vis-mail" aria-hidden="true">
      <div className="mail">
        <div className="mail-top">
          <span className="mail-folder">Drafts</span>
          <span className="mail-count num">20 new</span>
        </div>
        <ul>
          {rows.map(([to, subj], i) => (
            <li key={i} style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
              <span className="mail-to">{to}</span>
              <span className="mail-subj">{subj}</span>
              <span className="mail-chip">Unsent</span>
            </li>
          ))}
        </ul>
        <p className="mail-foot">Tracker updated. Nothing sent.</p>
      </div>
    </div>
  );
}

/** One printed page for the kitchen table. */
export function PaperVisual() {
  const sections = [
    ["Today", 3],
    ["Weather", 1],
    ["Meals", 2],
    ["Chores", 2],
    ["Coming up", 1],
    ["Fun corner", 2],
  ] as const;
  return (
    <div className="vis vis-paper" aria-hidden="true">
      <div className="page">
        <p className="page-date">[Day], [date]</p>
        <div className="page-grid">
          {sections.map(([h, n]) => (
            <div key={h} className="page-sec">
              <p className="page-h">{h}</p>
              {Array.from({ length: n }, (_, i) => (
                <i key={i} style={{ width: `${[88, 64, 76][i % 3]}%` }} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <span className="vis-tag">Printed before breakfast</span>
    </div>
  );
}
