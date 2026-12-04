import { PER_WEEK, TOTAL, WEEKS } from "./wall-size";

/**
 * The brick wall's behaviour, loaded only as "It compounds" comes near (see wall-loader.tsx). The wall
 * itself is server-rendered and its labels are plain CSS (:hover with a mouse, :focus on a tap), so this
 * only adds what CSS cannot do:
 *  - the visitor's scrolling lays the wall, three bricks a week, and the count follows;
 *  - a second tap on the same brick, or a tap anywhere else, closes its label;
 *  - the arrow keys walk the wall, Escape closes;
 *  - with a mouse, bricks near the pointer lean up a little.
 * Returns a function that takes it all off again.
 */
export function attachWall(cmp: HTMLElement): () => void {
  const box = cmp.querySelector<HTMLElement>(".wall-box");
  const walls = Array.from(cmp.querySelectorAll<HTMLElement>(".wall"));
  if (!box || walls.length === 0) return () => {};
  const bricks = walls.flatMap((w) => Array.from(w.querySelectorAll<HTMLElement>(".brk[data-i]")));
  const num = cmp.querySelector<HTMLElement>(".cmp-num");
  const weekEl = cmp.querySelector<HTMLElement>(".cmp-unit .num");
  const pin = cmp.closest<HTMLElement>(".band-pin");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // only one of the two layouts is displayed at a time
  const shown = () => walls.find((w) => w.offsetParent !== null) ?? walls[0];
  const colsOf = (w: HTMLElement) => Number(w.style.getPropertyValue("--cols")) || 13;
  const focusedBrick = () => {
    const a = document.activeElement;
    return a instanceof HTMLElement && a.classList.contains("brk") && cmp.contains(a) ? a : null;
  };

  // ---- laying the wall as the visitor scrolls through the held chapter ----
  let laid = -1;
  const lay = (n: number) => {
    if (n === laid) return;
    laid = n;
    for (const b of bricks) b.toggleAttribute("data-on", Number(b.dataset.i) < n);
    if (num) num.textContent = String(n);
    if (weekEl) weekEl.textContent = `week ${Math.ceil(n / PER_WEEK)}`;
    const f = focusedBrick();
    if (f && !f.hasAttribute("data-on")) f.blur();
  };
  let raf = 0;
  const measure = () => {
    raf = 0;
    // the wall is laid by scrolling only while its chapter is held on screen (not on short screens
    // or with reduced motion, where the stylesheet lets it scroll by); otherwise it is simply whole
    const held = pin?.firstElementChild;
    if (!pin || !held || reduce.matches || getComputedStyle(held).position !== "sticky") return lay(TOTAL);
    const r = pin.getBoundingClientRect();
    const run = r.height - window.innerHeight;
    if (run <= 0) return lay(TOTAL);
    const k = Math.min(Math.max(-r.top / run, 0), 1);
    lay(Math.max(1, Math.ceil(Math.min(k / 0.85, 1) * WEEKS)) * PER_WEEK);
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };
  measure();
  cmp.dataset.live = "";

  // ---- labels: open on a tap, close on a second tap or a tap anywhere else ----
  let wasOpen: HTMLElement | null = null;
  const onDown = (e: PointerEvent) => {
    const t = (e.target as Element).closest<HTMLElement>(".brk[data-on]");
    wasOpen = t && t === document.activeElement ? t : null;
  };
  const onClick = (e: MouseEvent) => {
    const t = (e.target as Element).closest<HTMLElement>(".brk[data-on]");
    if (!t) return;
    if (t === wasOpen) t.blur();
    else t.focus({ preventScroll: true });
    wasOpen = null;
  };
  // iOS does not move focus when a tap lands on something that cannot take it, so close by hand
  const onOutside = (e: PointerEvent) => {
    const f = focusedBrick();
    if (f && !(e.target as Element).closest?.(".brk[data-on]")) f.blur();
  };

  // ---- keys: arrows walk the laid bricks, Escape closes ----
  const onKey = (e: KeyboardEvent) => {
    const f = focusedBrick();
    if (e.key === "Escape") {
      if (f) box.focus({ preventScroll: true });
      return;
    }
    const w = shown();
    const cols = colsOf(w);
    const step = ({ ArrowRight: 1, ArrowLeft: -1, ArrowUp: cols, ArrowDown: -cols } as Record<string, number>)[e.key];
    if (step === undefined || laid < 1) return;
    e.preventDefault();
    const cur = f && w.contains(f) ? Number(f.dataset.i) : -1;
    const next = cur < 0 ? 0 : Math.min(Math.max(cur + step, 0), laid - 1);
    w.querySelector<HTMLElement>(`.brk[data-i="${next}"]`)?.focus({ preventScroll: true });
  };

  // ---- with a mouse, bricks near the pointer lean up, the one under it most ----
  let px: number | null = null;
  let py = 0;
  let leanRaf = 0;
  const lean = () => {
    leanRaf = 0;
    for (const b of shown().querySelectorAll<HTMLElement>(".brk[data-i]")) {
      if (px === null) {
        b.style.removeProperty("--lift");
        continue;
      }
      const r = b.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
      b.style.setProperty("--lift", Math.max(0, 1 - d / 110).toFixed(3));
    }
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    px = e.clientX;
    py = e.clientY;
    if (!leanRaf) leanRaf = requestAnimationFrame(lean);
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    px = null;
    if (!leanRaf) leanRaf = requestAnimationFrame(lean);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  reduce.addEventListener("change", onScroll);
  box.addEventListener("pointerdown", onDown);
  box.addEventListener("click", onClick);
  box.addEventListener("keydown", onKey);
  box.addEventListener("pointermove", onMove);
  box.addEventListener("pointerleave", onLeave);
  document.addEventListener("pointerdown", onOutside, true);

  return () => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(leanRaf);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    reduce.removeEventListener("change", onScroll);
    box.removeEventListener("pointerdown", onDown);
    box.removeEventListener("click", onClick);
    box.removeEventListener("keydown", onKey);
    box.removeEventListener("pointermove", onMove);
    box.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("pointerdown", onOutside, true);
  };
}
