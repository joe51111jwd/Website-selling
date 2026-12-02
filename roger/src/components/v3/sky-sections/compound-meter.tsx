"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { wallIdeas } from "@/data/home-v1";

const WEEKS = 26;
const PER_WEEK = 3;
const TOTAL = WEEKS * PER_WEEK;

/**
 * "It compounds", made physical. While the chapter holds on screen, the visitor's own scrolling
 * lays the wall: three bricks a week, week 1 to week 26, 78 in all, and the count climbs beside it.
 * Each brick holds one AI agent use case: point at one (or tap it, or arrow to it) and it lifts,
 * its neighbours lean in, and the idea shows in an ink highlight. With scripts off, or under
 * reduced motion, the finished wall and 78 show straight away.
 */
export function CompoundMeter() {
  const ref = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(1);
  const [active, setActive] = useState<number | null>(null);
  const [cols, setCols] = useState(13);
  const box = useRef<HTMLDivElement>(null);
  // the label lives above the whole wall (rows overlap, so it cannot sit inside one) and follows the brick
  const [tag, setTag] = useState<{ x: number; y: number; side: "l" | "c" | "r" } | null>(null);

  // scroll drives the count while the chapter is held
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pin = el.closest<HTMLElement>(".band-pin");
    if (!pin) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = pin.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      if (run <= 0) return setP(1);
      const k = Math.min(Math.max(-r.top / run, 0), 1);
      setP(Math.min(k / 0.85, 1));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  // how many bricks to a row: wide and low on a desk, tall and narrow on a phone
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const set = () => setCols(mq.matches ? 6 : 13);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  const week = Math.max(1, Math.ceil(p * WEEKS));
  const laid = week * PER_WEEK;
  const rows = Math.ceil(TOTAL / cols);

  // the cursor animation: bricks near the pointer lift a little, the one under it most
  const lean = (x: number | null, y: number | null) => {
    const w = wall.current;
    if (!w) return;
    w.querySelectorAll<HTMLElement>(".brk").forEach((b) => {
      if (x === null || y === null) return b.style.setProperty("--lift", "0");
      const r = b.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      b.style.setProperty("--lift", Math.max(0, 1 - d / 110).toFixed(3));
    });
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    lean(e.clientX, e.clientY);
    const t = (e.target as HTMLElement).closest<HTMLElement>(".brk[data-on]");
    setActive(t ? Number(t.dataset.i) : null);
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    lean(null, null);
    setActive(null);
  };
  const onTap = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    const t = (e.target as HTMLElement).closest<HTMLElement>(".brk[data-on]");
    const i = t ? Number(t.dataset.i) : null;
    setActive((a) => (a === i ? null : i));
  };
  const onKey = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: cols, ArrowDown: -cols };
    if (e.key === "Escape") return setActive(null);
    if (!(e.key in step)) return;
    e.preventDefault();
    setActive((a) => {
      const n = (a ?? -1) + step[e.key];
      return Math.min(Math.max(n, 0), laid - 1);
    });
  };

  // bricks are laid from the bottom row up, left to right, three to a week
  const slots = Array.from({ length: rows * cols }, (_, s) => {
    const row = Math.floor(s / cols); // 0 is the top row on screen
    const fromBottom = rows - 1 - row;
    const i = fromBottom * cols + (s % cols);
    return { s, row, i };
  });
  const idea = active !== null ? wallIdeas[active] : null;
  useLayoutEffect(() => {
    const b = box.current;
    const el = active !== null ? b?.querySelector<HTMLElement>(`.brk[data-i="${active}"]`) : null;
    if (!b || !el) return setTag(null);
    const br = b.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const col = active! % cols;
    setTag({ x: r.left - br.left + r.width / 2, y: r.top - br.top, side: col < cols * 0.3 ? "l" : col >= cols * 0.7 ? "r" : "c" });
  }, [active, cols, laid]);

  return (
    <div ref={ref} className="cmp" style={{ "--p": p } as CSSProperties}>
      <div className="cmp-count">
        <p className="cmp-num num" aria-hidden="true">
          {laid}
        </p>
        <p className="cmp-unit">
          ideas set up by <span className="num">week {week}</span>
        </p>
      </div>

      <div className="wall-box" ref={box}>
        <div
          ref={wall}
          className="wall"
          style={{ "--cols": cols } as CSSProperties}
          role="group"
          aria-label={`A wall of ${TOTAL} ideas, three a week for ${WEEKS} weeks. Use the arrow keys to read them.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          onPointerUp={onTap}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          {Array.from({ length: rows }, (_, r) => (
            <div className="wall-row" key={r} data-odd={r % 2 === 1 || undefined} style={{ zIndex: rows - r }}>
              {slots
                .filter((x) => x.row === r)
                .map(({ i }) => {
                  const on = i < laid && i < TOTAL;
                  return (
                    <span
                      key={i}
                      className="brk"
                      data-i={i}
                      data-on={on || undefined}
                      data-active={active === i || undefined}
                      data-blue={Math.floor(i / PER_WEEK) % 5 === 4 || undefined}
                      style={{ "--d": `${(i % PER_WEEK) * 60}ms` } as CSSProperties}
                    />
                  );
                })}
            </div>
          ))}
        </div>
        {tag && idea && active !== null ? (
          <span className="brk-label" data-side={tag.side} role="status" style={{ left: tag.x, top: tag.y } as CSSProperties}>
            <mark>{idea}</mark>
            <small className="num">
              Week {Math.floor(active / PER_WEEK) + 1}, idea {(active % PER_WEEK) + 1}
            </small>
          </span>
        ) : null}
        <p className="wall-hint">Point at a brick, or tap one, to see an idea.</p>
      </div>
    </div>
  );
}
