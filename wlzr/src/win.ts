// Windows in the deck's style (light frame, navy rules, square _ [] X buttons, a title bar per section:
// navy dither for video, blue for merch, green for music, orange for tour). One per id.
//
// Desktop: a window opens docked beside its head, moves with the head when the head is dragged, and snaps
// (classic player style) to heads, other windows and the screen edges while you drag it; drag it clear to undock.
// Phones: windows become sheets that fill the space the docked head control leaves free.

import { deskArea } from "./ui";
import { raise } from "./z";

export type HeadKey = "video" | "music" | "merch" | "tour";
export type Theme = "video" | "merch" | "music" | "tour";

export type WinOpts = {
  id: string;
  title: string;
  body: HTMLElement;
  theme: Theme;
  head?: HeadKey;
  width: number;
  /** Optional fixed body height (px). */
  height?: number;
  /** Bottom-right grip resizes the window. */
  resizable?: boolean;
  /** The [] button asks for real fullscreen instead of maximise. */
  fullscreen?: HTMLElement | (() => HTMLElement);
  onClose?: () => void;
  onResize?: () => void;
  /** Sheet tabs on phones (the music windows share one sheet). */
  tabs?: { id: string; label: string; open: () => void }[];
  /** Least height the window may dock at (its content shrinks or scrolls below its natural height). */
  minH?: number;
  /** Shown in the title bar while the window is shaded (music windows: time + mini transport). */
  shade?: HTMLElement;
};

/** Music windows wear the player skin (ridged bar, minimise / shade / close); the others the deck chrome. */
const isAmp = (o: WinOpts) => o.theme === "music";

const SHADE_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 3h8M2 6h8" stroke="currentColor" stroke-width="1.4"/></svg>`;

function barHtml(o: WinOpts) {
  if (isAmp(o)) {
    return `<header class="win__bar"><i class="win__ridge" aria-hidden="true"></i><span class="win__title"></span><i class="win__ridge" aria-hidden="true"></i><span class="win__shadebox"></span><span class="win__btns">
      <button type="button" class="win__btn" data-a="hide" aria-label="Minimise ${o.title}">${ICON.min}</button>
      <button type="button" class="win__btn" data-a="shade" aria-label="Shade ${o.title}" aria-pressed="false">${SHADE_ICON}</button>
      <button type="button" class="win__btn" data-a="close" aria-label="Close ${o.title}">${ICON.close}</button></span></header>`;
  }
  return `<header class="win__bar"><span class="win__title"></span><i class="win__fade" aria-hidden="true"></i><span class="win__btns">
      <button type="button" class="win__btn" data-a="min" aria-label="Shade (collapse) window">${ICON.min}</button>
      <button type="button" class="win__btn" data-a="max" aria-label="${o.fullscreen ? "Full screen" : "Maximise"}">${ICON.max}</button>
      <button type="button" class="win__btn" data-a="close" aria-label="Close ${o.title}">${ICON.close}</button></span></header>`;
}

function setShade(w: Win, on: boolean) {
  w.el.classList.toggle("win--shade", on);
  w.el.querySelector('[data-a="shade"]')?.setAttribute("aria-pressed", String(on));
  if (!on) fit(w);
}

type Win = {
  el: HTMLElement;
  o: WinOpts;
  x: number;
  y: number;
  dock: { head: HeadKey; dx: number; dy: number } | null;
};

const wins = new Map<string, Win>();
const hooks = new Set<(id: string, open: boolean) => void>();
let headRect: (h: HeadKey) => DOMRect | null = () => null;
let headZ: (h: HeadKey) => number = () => 0;

/** Phones (either way up) and portrait tablets: one section at a time, its control band docked to an edge
 *  and its window as a full-screen sheet. Wide screens get the free-floating desktop. */
export const compact = () => innerWidth < 760 || innerHeight < 520 || (innerWidth < 1100 && innerHeight > innerWidth * 1.15);

export function setHeadGeometry(rect: (h: HeadKey) => DOMRect | null, z: (h: HeadKey) => number) {
  headRect = rect;
  headZ = z;
}
export function onWindow(fn: (id: string, open: boolean) => void) {
  hooks.add(fn);
  return () => void hooks.delete(fn);
}
export const isWindowOpen = (id: string) => wins.has(id);
export const windowEl = (id: string) => wins.get(id)?.el ?? null;
export const openWindowIds = () => [...wins.keys()];
const tell = (id: string, open: boolean) => hooks.forEach((f) => f(id, open));

const ICON = {
  min: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 9.5h8" stroke="currentColor" stroke-width="1.6"/></svg>`,
  max: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2.5h8v7H2z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M2 3h8" stroke="currentColor" stroke-width="2.2"/></svg>`,
  close: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.6"/></svg>`,
};

function place(w: Win) {
  w.el.style.transform = `translate3d(${Math.round(w.x)}px, ${Math.round(w.y)}px, 0)`;
}

function clampToView(w: Win) {
  const r = w.el.getBoundingClientRect();
  const vw = innerWidth, vh = innerHeight;
  w.x = Math.max(8 - r.width + 120, Math.min(vw - 120, w.x));
  w.y = Math.max(4, Math.min(vh - 40, w.y));
}

/** Keep an automatically placed window inside the desktop area (above the footer, left of the icons). */
function clampAuto(w: Win) {
  const A = deskArea();
  const W = w.el.offsetWidth;
  w.x = Math.max(A.l, Math.min(A.r - W, w.x));
  // keep the spot the dock chose unless that leaves too little of the window above the footer (it scrolls)
  w.y = Math.max(A.t, Math.min(A.b - Math.min(w.el.scrollHeight, 200), w.y));
}

/** The least height a window is allowed to shrink to when it docks (it scrolls inside below that). */
const minFit = (A: ReturnType<typeof deskArea>) => Math.max(220, (A.b - A.t) * 0.5);

/** Cap the window's height so its bottom stays above the footer; the body scrolls inside. */
function fit(w: Win) {
  if (compact()) {
    w.el.style.maxHeight = "";
    return;
  }
  const A = deskArea();
  w.el.style.maxHeight = `${Math.max(180, Math.round(A.b - w.y))}px`;
}

/** Natural height of a window (ignoring the current cap). */
function natural(w: Win | HTMLElement) {
  const el = "el" in w ? w.el : w;
  const old = el.style.maxHeight;
  el.style.maxHeight = "none";
  const h = el.offsetHeight;
  el.style.maxHeight = old;
  return h;
}

/** Where a window of this width docks next to its head (right side first, then left, then over). */
function dockSpot(head: HeadKey, width: number, id: string, height = 240, minH?: number) {
  const r = headRect(head);
  if (!r) return null;
  const A = deskArea();
  const gap = 6;
  const need = Math.min(height, minH ?? minFit(A));
  const sameHead = [...wins.values()].filter((w) => w.dock?.head === head && w.o.id !== id);
  let side: "right" | "left" = r.right + gap + width <= A.r ? "right" : r.left - gap - width >= A.l ? "left" : "right";
  if (sameHead.length) {
    // stack with the head's existing windows on their side, like the classic main / EQ / playlist stack
    side = sameHead[0].x >= r.left + r.width / 2 ? "right" : "left";
  }
  // beside the head's top; a tall window moves up only as far as it needs to show most of itself (it scrolls)
  const top = Math.max(A.t, Math.min(r.top + r.height * 0.06, A.b - Math.min(height, (A.b - A.t) * 0.8)));
  // layout boxes, not getBoundingClientRect: a window that just opened is still scaling in
  const boxes = sameHead.map((w) => new DOMRect(w.x, w.y, w.el.offsetWidth, w.el.offsetHeight));
  let x = side === "right" ? r.right + gap : r.left - gap - width;
  // columns: fill downwards, then start a new column further out
  for (let col = 0; col < 4; col++) {
    const cx = side === "right" ? Math.max(A.l, Math.min(x, A.r - width)) : Math.min(A.r - width, Math.max(A.l, x));
    const inCol = boxes.filter((b) => b.left < cx + width && b.right > cx).sort((a, b) => a.top - b.top);
    let y = inCol.length ? Math.max(A.t, r.top + r.height * 0.06) : top;
    for (const b of inCol) if (b.top < y + height && b.bottom + 2 > y) y = b.bottom + 2;
    if (y + need <= A.b) return { x: cx, y, r };
    if (!inCol.length) break;
    x = side === "right" ? Math.max(...inCol.map((b) => b.right)) + 2 : Math.min(...inCol.map((b) => b.left)) - 2 - width;
    if (side === "right" ? x + width > A.r : x < A.l) break;
  }
  // no room beside the head: try its other side, then sit over the lower half of the head (the face, not
  // the controls or the other windows), cascading
  const other = side === "right" ? r.left - gap - width : r.right + gap;
  if (other >= A.l && other + width <= A.r) {
    const inCol = boxes.filter((b) => b.left < other + width && b.right > other);
    let y = top;
    for (const b of inCol.sort((a, b) => a.top - b.top)) if (b.top < y + height && b.bottom + 2 > y) y = b.bottom + 2;
    if (y + need <= A.b) return { x: other, y, r };
  }
  // still no room: cascade over this head's own windows on their side (classic player style), keeping the head's
  // controls clear
  if (sameHead.length) {
    const colX = side === "right" ? r.right + gap : r.left - gap - width;
    if (colX >= A.l && colX + width <= A.r) {
      const n = sameHead.length;
      return {
        x: Math.max(A.l, Math.min(A.r - width, colX + (side === "right" ? 1 : -1) * n * 22)),
        y: Math.max(A.t, Math.min(A.b - need, top + n * 30)),
        r,
      };
    }
  }
  const n = sameHead.filter((w) => w.y > r.top + r.height * 0.3).length;
  return {
    x: Math.max(A.l, Math.min(A.r - width, r.left + r.width / 2 - width / 2 + n * 24)),
    y: Math.max(A.t, Math.min(A.b - need, r.top + r.height * 0.42 + n * 24)),
    r,
  };
}

export function openWindow(o: WinOpts): HTMLElement {
  const had = wins.get(o.id);
  if (had) {
    had.o = o;
    had.el.querySelector(".win__body")!.replaceChildren(o.body);
    had.el.querySelector(".win__title")!.textContent = o.title;
    had.el.setAttribute("aria-label", o.title);
    if (o.shade) had.el.querySelector(".win__shadebox")?.replaceChildren(o.shade);
    setShade(had, false);
    tabs(had);
    raise(had.el);
    return had.el;
  }
  if (compact()) {
    // one sheet at a time on phones
    for (const id of [...wins.keys()]) closeWindow(id, true);
  }
  const el = document.createElement("section");
  el.className = `win win--${o.theme} win--id-${o.id} win--in`;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", o.title);
  el.tabIndex = -1;
  el.innerHTML = `${barHtml(o)}
    <nav class="win__tabs" hidden></nav>
    <div class="win__body"></div>${o.resizable ? `<span class="win__grip" aria-hidden="true"></span>` : ""}`;
  el.querySelector(".win__title")!.textContent = o.title;
  if (isAmp(o)) el.classList.add("win--amp");
  if (o.shade) el.querySelector(".win__shadebox")?.append(o.shade);
  el.querySelector(".win__body")!.append(o.body);
  el.style.width = `${Math.min(o.width, innerWidth - 16)}px`;
  if (o.height) el.style.setProperty("--win-h", `${o.height}px`);
  document.getElementById("layer")!.append(el);
  const w: Win = { el, o, x: 0, y: 0, dock: null };
  wins.set(o.id, w);
  if (compact()) {
    el.classList.add("win--sheet");
  } else {
    const spot = o.head ? dockSpot(o.head, el.offsetWidth, o.id, natural(el), o.minH) : null;
    if (spot) {
      w.x = spot.x;
      w.y = spot.y;
      w.dock = { head: o.head!, dx: w.x - spot.r.left, dy: w.y - spot.r.top };
    } else {
      w.x = (innerWidth - el.offsetWidth) / 2;
      w.y = innerHeight * 0.12;
    }
    clampAuto(w);
    fit(w);
    if (w.dock) {
      const r = headRect(w.dock.head)!;
      w.dock.dx = w.x - r.left;
      w.dock.dy = w.y - r.top;
    }
    place(w);
  }
  tabs(w);
  raise(el);
  wire(w);
  tell(o.id, true);
  return el;
}

function tabs(w: Win) {
  const nav = w.el.querySelector<HTMLElement>(".win__tabs")!;
  const t = w.o.tabs;
  if (!t || !compact()) {
    nav.hidden = true;
    return;
  }
  nav.hidden = false;
  nav.innerHTML = t.map((x) => `<button type="button" data-tab="${x.id}" class="${x.id === w.o.id ? "on" : ""}" aria-pressed="${x.id === w.o.id}">${x.label}</button>`).join("");
  nav.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      const x = t.find((y) => y.id === b.dataset.tab);
      if (x && x.id !== w.o.id) x.open();
    }),
  );
}

function wire(w: Win) {
  const { el } = w;
  el.addEventListener("pointerdown", () => raise(el));
  el.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeWindow(w.o.id);
    }
  });
  el.querySelector('[data-a="close"]')!.addEventListener("click", () => closeWindow(w.o.id));
  el.querySelector('[data-a="min"]')?.addEventListener("click", () => {
    if (compact()) closeWindow(w.o.id);
    else setShade(w, !el.classList.contains("win--shade"));
  });
  // player skin: minimise hides the window back into its head (the head's LED goes out), shade rolls it up
  el.querySelector('[data-a="hide"]')?.addEventListener("click", () => closeWindow(w.o.id));
  el.querySelector('[data-a="shade"]')?.addEventListener("click", () => {
    if (compact()) closeWindow(w.o.id);
    else setShade(w, !el.classList.contains("win--shade"));
  });
  el.querySelector('[data-a="max"]')?.addEventListener("click", () => {
    const fs = w.o.fullscreen;
    if (fs) {
      const target = typeof fs === "function" ? fs() : fs;
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (target.requestFullscreen) void target.requestFullscreen().catch(() => el.classList.toggle("win--max"));
      else el.classList.toggle("win--max");
      return;
    }
    el.classList.toggle("win--max");
    w.o.onResize?.();
  });

  const bar = el.querySelector<HTMLElement>(".win__bar")!;
  bar.addEventListener("dblclick", (e) => {
    if ((e.target as HTMLElement).closest("button") || compact()) return;
    setShade(w, !el.classList.contains("win--shade"));
  });
  bar.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button") || compact() || el.classList.contains("win--max") || e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX - w.x, sy = e.clientY - w.y;
    bar.setPointerCapture(e.pointerId);
    el.classList.add("win--drag");
    const move = (m: PointerEvent) => {
      w.x = m.clientX - sx;
      w.y = m.clientY - sy;
      snap(w);
      place(w);
    };
    const up = () => {
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerup", up);
      bar.removeEventListener("pointercancel", up);
      el.classList.remove("win--drag");
      clampToView(w);
      place(w);
      fit(w);
      if (w.dock) {
        const r = headRect(w.dock.head);
        if (r) {
          w.dock.dx = w.x - r.left;
          w.dock.dy = w.y - r.top;
        }
      }
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
  });

  // keyboard move: Alt + arrows
  el.addEventListener("keydown", (e) => {
    if (!e.altKey || compact() || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const d = e.shiftKey ? 40 : 10;
    if (e.key === "ArrowLeft") w.x -= d;
    if (e.key === "ArrowRight") w.x += d;
    if (e.key === "ArrowUp") w.y -= d;
    if (e.key === "ArrowDown") w.y += d;
    clampToView(w);
    place(w);
  });

  const grip = el.querySelector<HTMLElement>(".win__grip");
  grip?.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    grip.setPointerCapture(e.pointerId);
    const r0 = el.getBoundingClientRect();
    const body = el.querySelector<HTMLElement>(".win__body")!;
    const b0 = body.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const move = (m: PointerEvent) => {
      el.style.width = `${Math.max(260, Math.min(innerWidth - 16, r0.width + m.clientX - sx))}px`;
      el.style.setProperty("--win-h", `${Math.max(120, Math.min(innerHeight - 80, b0.height + m.clientY - sy))}px`);
      w.o.onResize?.();
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
  });
}

/** Magnetic edges (classic player style): heads (docks), other windows, the screen. */
function snap(w: Win) {
  const T = 14;
  const me = w.el.getBoundingClientRect();
  const W = me.width, H = me.height;
  let dock: Win["dock"] = null;
  let bx = Infinity, by = Infinity;
  const tryX = (target: number, d: number) => {
    if (Math.abs(d) < T && Math.abs(d) < Math.abs(bx)) {
      bx = d;
      return target;
    }
    return null;
  };
  const tryY = (d: number) => {
    if (Math.abs(d) < T && Math.abs(d) < Math.abs(by)) {
      by = d;
      return true;
    }
    return false;
  };
  let nx: number | null = null, ny: number | null = null;
  const overlapsY = (r: DOMRect) => w.y < r.bottom && w.y + H > r.top;
  const overlapsX = (r: DOMRect) => w.x < r.right && w.x + W > r.left;
  // heads
  for (const h of ["video", "music", "merch", "tour"] as HeadKey[]) {
    const r = headRect(h);
    if (!r || !overlapsY(r)) continue;
    const a = tryX(r.right, r.right - w.x);
    if (a !== null) { nx = r.right; dock = { head: h, dx: 0, dy: 0 }; }
    const b = tryX(r.left - W, r.left - (w.x + W));
    if (b !== null) { nx = r.left - W; dock = { head: h, dx: 0, dy: 0 }; }
  }
  // other windows (flush edges, classic player stacks)
  for (const o of wins.values()) {
    if (o === w || o.el.classList.contains("win--sheet")) continue;
    const r = o.el.getBoundingClientRect();
    if (overlapsY(r)) {
      if (tryX(r.right, r.right - w.x) !== null) { nx = r.right; dock = o.dock ? { ...o.dock } : dock; }
      if (tryX(r.left - W, r.left - (w.x + W)) !== null) { nx = r.left - W; dock = o.dock ? { ...o.dock } : dock; }
      if (tryY(r.top - w.y)) ny = r.top;
    }
    if (overlapsX(r)) {
      if (tryY(r.bottom - w.y)) { ny = r.bottom; if (o.dock) dock = { ...o.dock }; }
      if (tryY(r.top - (w.y + H))) { ny = r.top - H; if (o.dock) dock = { ...o.dock }; }
      if (Math.abs(r.left - w.x) < T) nx = r.left;
    }
  }
  // screen edges
  if (Math.abs(w.x - 8) < T) nx = 8;
  if (Math.abs(innerWidth - 8 - (w.x + W)) < T) nx = innerWidth - 8 - W;
  if (Math.abs(w.y - 8) < T) ny = 8;
  if (nx !== null) w.x = nx;
  if (ny !== null) w.y = ny;
  w.dock = dock;
  w.el.classList.toggle("win--docked", !!dock);
}

/** A head moved (drag or relayout): its docked windows follow. */
export function headMoved(h: HeadKey) {
  if (compact()) return;
  const r = headRect(h);
  if (!r) return;
  for (const w of wins.values()) {
    if (w.dock?.head !== h) continue;
    w.x = r.left + w.dock.dx;
    w.y = r.top + w.dock.dy;
    place(w);
  }
}

/** A head came to the front: bring its windows above it. */
export function headRaised(h: HeadKey) {
  const z = headZ(h);
  for (const w of wins.values()) if (w.dock?.head === h || w.o.head === h) if (Number(w.el.style.zIndex) < z) raise(w.el);
}

/** Re-dock every window of a head next to it (after the head jumped, e.g. on resize). */
export function redock(h: HeadKey) {
  if (compact()) return;
  const mine = [...wins.values()].filter((w) => w.o.head === h);
  // undock them all first, then stack them again in opening order
  mine.forEach((w) => (w.dock = null));
  for (const w of mine) {
    const spot = dockSpot(h, w.el.offsetWidth, w.o.id, natural(w), w.o.minH);
    if (!spot) continue;
    w.x = spot.x;
    w.y = spot.y;
    clampAuto(w);
    w.dock = { head: h, dx: w.x - spot.r.left, dy: w.y - spot.r.top };
    place(w);
    fit(w);
  }
}

/** Switch every open window between floating and sheet layout (viewport crossed the phone breakpoint). */
export function relayoutWindows() {
  const c = compact();
  for (const w of wins.values()) {
    w.el.classList.toggle("win--sheet", c);
    w.el.style.width = `${Math.min(w.o.width, innerWidth - 16)}px`;
    tabs(w);
    if (!c) {
      if (w.o.head && w.dock) headMoved(w.dock.head);
      clampAuto(w);
      place(w);
      fit(w);
    } else fit(w);
    w.o.onResize?.();
  }
}

export function closeWindow(id: string, quiet = false) {
  const w = wins.get(id);
  if (!w) return;
  wins.delete(id);
  if (document.fullscreenElement && w.el.contains(document.fullscreenElement)) void document.exitFullscreen();
  w.o.onClose?.();
  const had = w.el.contains(document.activeElement);
  if (quiet) w.el.remove();
  else {
    w.el.classList.add("win--out");
    setTimeout(() => w.el.remove(), 160);
  }
  tell(id, false);
  if (had) (document.querySelector<HTMLElement>(`.head[data-id="${w.o.head}"] .hot`) ?? document.body).focus?.({ preventScroll: true });
}

/** Bring an open window forward (and out of shade). */
export function focusWindow(id: string) {
  const w = wins.get(id);
  if (!w) return;
  w.el.classList.remove("win--shade");
  raise(w.el);
}

export function closeEveryWindow() {
  [...wins.keys()].forEach((id) => closeWindow(id, true));
}

export function closeWindowsOf(h: HeadKey) {
  for (const w of [...wins.values()]) if (w.o.head === h) closeWindow(w.o.id);
}

/** The window on top (for Escape). */
export function topWindow() {
  let best: Win | null = null;
  for (const w of wins.values()) if (!best || Number(w.el.style.zIndex) > Number(best.el.style.zIndex)) best = w;
  return best?.o.id ?? null;
}
