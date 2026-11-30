"use client";

import { useMemo, useState } from "react";
import type { UseCase } from "@/data/library-sample";

/** The public library, as rows: who ran it and where, what it did, and the person's own post. */
export function LibraryList({ items }: { items: UseCase[] }) {
  const [cat, setCat] = useState("All");
  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = cat === "All" ? items : items.filter((i) => i.category === cat);
  return (
    <>
      <div className="lib-filters" role="group" aria-label="Filter by kind of work">
        {cats.map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <ul className="lib-list" aria-live="polite">
        {shown.map((u) => (
          <li key={u.url}>
            <article className="lib-row">
              <p className="who">{u.agent}<span>{u.category}</span></p>
              <div>
                <h3 className="t-title">{u.title}</h3>
                <p className="t-small" style={{ marginTop: "0.25rem", maxWidth: "44rem" }}>{u.desc}</p>
              </div>
              <a className="src" href={u.url} target="_blank" rel="noopener noreferrer nofollow">
                {u.handle}
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5h6.5V10M12.5 3.5 4 12" /></svg>
                <span className="sr-only">Read the original post (opens in a new tab)</span>
              </a>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
