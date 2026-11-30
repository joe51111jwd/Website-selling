// The four crew heads are the players. Each is the client's own art (public/heads, built by
// tools/heads_build.py) with its screen glass punched out; the live screen UI (screens.ts) sits under the
// picture so the real bezel frames it. Painted buttons get hotspots. Desktop: heads float, drag (alpha
// hit-tested) and carry their docked windows. Phones: only the head's control band stays, docked to an edge.

import "@fontsource/barlow-semi-condensed/latin-500.css";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource/barlow-semi-condensed/latin-700.css";
import "@fontsource/pixelify-sans/latin-500.css";
import "@fontsource/pixelify-sans/latin-600.css";
import "@fontsource/silkscreen/latin-400.css";
import "./players.css";
import HEADS from "../public/heads/heads.json";
import { WIN_W } from "./apps";
import { hotAction, mountScreen } from "./screens";
import { deskArea } from "./ui";
import { closeWindowsOf, compact, headMoved, headRaised, onWindow, redock, setHeadGeometry, type HeadKey } from "./win";
import { raise } from "./z";
import { mountSpeakers } from "./speakers";

export type HeadId = HeadKey;
// Opening order for "all heads": music first so it sits behind the others, as in the deck.
export const ALL: HeadId[] = ["music", "tour", "video", "merch"];

type Box = { x: number; y: number; w: number; h: number };
type ScreenSpec = Box & { under: boolean; clip: [number, number][] };
type HotSpec = Box & { id: string; label: string };
type HeadSpec = {
  member: string;
  w: number;
  h: number;
  aspect: number;
  files: { w: number; file: string; v?: string }[];
  screens: Record<string, ScreenSpec>;
  hot: HotSpec[];
  leds: Record<string, [number, number]>;
  band: [number, number];
  keepx: [number, number];
  hit: { w: number; h: number; bits: string };
};

const DATA = HEADS as unknown as Record<HeadId, HeadSpec>;

const SECTION: Record<HeadId, string> = { video: "Video", music: "Music", merch: "Merch", tour: "Tour" };
/** Height as a share of the viewport when the head is on its own (desktop). */
const SIZE: Record<HeadId, number> = { video: 0.76, music: 0.74, merch: 0.84, tour: 0.78 };
/** Vertical centre (share of the viewport) when the head is on its own; its window docks beside it. */
const SOLO_Y: Record<HeadId, number> = { video: 0.52, music: 0.47, merch: 0.53, tour: 0.52 };
/**
 * Several heads out (deck p5 / p7): [centre x as a share of the layout area left of the icon column,
 * centre y as a share of the viewport, height as a share of the viewport]. Music sits behind, high,
 * over the MAJOR LAZER wordmark; tour, video and merch overlap it lower down, as in the deck.
 */
const CROWD: Record<HeadId, [number, number, number]> = {
  tour: [0.15, 0.56, 0.62],
  video: [0.37, 0.68, 0.6],
  music: [0.55, 0.31, 0.58],
  merch: [0.83, 0.6, 0.66],
};

/** Automatic desktop box (x, y, height) for a head, from the heads that are out right now. */
function autoBox(id: HeadId): { x: number; y: number; h: number } {
  const A = deskArea();
  const vh = A.vh;
  const W = A.r - A.l;
  const a = DATA[id].aspect;
  const out = [...live.values()].filter((h) => !h.dock).map((h) => h.id);
  if (out.length <= 1) {
    // alone: the head and its companion window side by side, left of the icons
    const win = WIN_W[id]();
    let h = Math.min(vh * SIZE[id], 1100);
    let w = h * a;
    if (w + 8 + win > W) {
      w = Math.max(W * 0.36, W - 8 - win);
      h = w / a;
    }
    const x = A.l + Math.max(0, W - (w + 8 + win)) * 0.42;
    const y = Math.max(A.t - h * 0.02, Math.min(vh - h * 0.98, SOLO_Y[id] * vh - h / 2));
    return { x, y, h };
  }
  // crowd: one scale for everyone, small enough that each head stays inside the area horizontally
  let k = 1;
  for (const o of out) {
    const [cx, , hf] = CROWD[o];
    const w = vh * hf * DATA[o].aspect;
    k = Math.min(k, (2 * Math.min(cx, 1 - cx) * W) / w);
  }
  const [cx, cy, hf] = CROWD[id];
  const h = vh * hf * k;
  const w = h * a;
  const x = A.l + cx * W - w / 2;
  const y = Math.max(4, Math.min(vh - h - 2, cy * vh - h / 2));
  return { x, y, h };
}

type Dock = "top" | "bottom" | "left" | null;

const live = new Map<HeadId, Head>();
const listeners = new Set<() => void>();
export const onHeads = (fn: () => void) => listeners.add(fn);
const changed = () => listeners.forEach((fn) => fn());
export const isOpen = (id: HeadId) => live.has(id);
export const openHeads = () => [...live.keys()];

function srcset(d: HeadSpec) {
  return d.files.map((f) => `heads/${f.file}${f.v ? `?v=${f.v}` : ""} ${f.w}w`).join(", ");
}

class Head {
  el: HTMLElement;
  bob: HTMLElement;
  img: HTMLImageElement;
  d: HeadSpec;
  /** displayed full-head size and position (desktop) */
  w = 0;
  h = 0;
  x = 0;
  y = 0;
  dock: Dock = null;
  moved = false;
  cleanups: (() => void)[] = [];
  uis: { el: HTMLElement; spec: ScreenSpec }[] = [];

  constructor(public id: HeadId, from?: DOMRect | null, dock: Dock = null) {
    this.d = DATA[id];
    const el = (this.el = document.createElement("section"));
    el.className = `head head--${id}`;
    el.dataset.id = id;
    el.setAttribute("aria-label", `${SECTION[id]} player (${this.d.member})`);
    el.innerHTML = `<div class="head__bob"><div class="head__under"></div><img class="head__img" alt="" draggable="false" decoding="async"><div class="head__over"></div><div class="head__leds"></div><div class="head__hot" role="group" aria-label="${SECTION[id]} controls"></div></div>`;
    this.bob = el.querySelector(".head__bob")!;
    this.img = el.querySelector(".head__img")!;
    this.img.sizes = "600px";
    this.img.srcset = srcset(this.d);
    this.img.src = `heads/${this.d.files[0].file}`;
    this.img.addEventListener("load", () => el.classList.add("head--ready"), { once: true });
    document.getElementById("layer")!.append(el);
    this.screens();
    this.hotspots();
    this.leds();
    if (id === "music") this.cleanups.push(mountSpeakers(this.el.querySelector(".head__over")!, this.img, this.d.aspect));
    this.setDock(dock);
    if (!dock) this.spawn(from ?? null);
    raise(el);
  }

  // ---------------------------------------------------------------- layout

  /** Full-head width for the desktop layout. */
  layout(reset = false) {
    if (this.dock) return this.setDock(this.dock);
    const vw = innerWidth, vh = innerHeight;
    const box = autoBox(this.id);
    let h = box.h;
    if (compact()) {
      // phones, heads floating over the home screen (deck p9 / p11): music on top, video at the bottom
      const w0 = Math.min(vw * (this.id === "music" ? 0.98 : 0.88), vh * 0.5 * this.d.aspect);
      h = w0 / this.d.aspect;
      const w1 = h * this.d.aspect;
      if (reset || !this.moved) {
        this.x = (vw - w1) / 2;
        this.y = this.id === "music" ? vh * 0.035 : this.id === "video" ? vh - h * 0.94 : (vh - h) / 2;
      }
    }
    const w = h * this.d.aspect;
    if (!compact() && (reset || !this.moved)) {
      this.x = box.x;
      this.y = box.y;
    } else if (!compact()) {
      // keep the head where the user dropped it, scaled about its centre
      const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
      this.x = cx - w / 2;
      this.y = cy - h / 2;
    }
    this.w = w;
    this.h = h;
    this.clamp();
    Object.assign(this.el.style, { width: `${w}px`, height: `${h}px`, left: "0px", top: "0px", right: "", bottom: "" });
    Object.assign(this.bob.style, { width: "100%", height: "100%", transform: "" });
    this.scaleScreens(w);
    this.img.sizes = `${Math.round(w)}px`;
    this.place();
  }

  clamp() {
    const vw = innerWidth, vh = innerHeight;
    this.x = Math.max(-this.w * 0.4, Math.min(vw - this.w * 0.6, this.x));
    this.y = Math.max(-this.h * 0.3, Math.min(vh - this.h * 0.35, this.y));
  }

  place() {
    if (this.dock) return;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
    headMoved(this.id);
  }

  /** Phones: keep only the control band, docked to an edge, at full width. Returns the strip size. */
  setDock(dock: Dock) {
    this.dock = dock;
    this.el.classList.toggle("head--dock", !!dock);
    this.el.dataset.dock = dock ?? "";
    if (!dock) {
      this.layout(true);
      return;
    }
    const vw = innerWidth, vh = innerHeight;
    const [y0, y1] = this.d.band;
    const [x0, x1] = this.d.keepx;
    const a = this.d.aspect;
    let fw: number;
    let sw: number, sh: number, left: number, top: number;
    if (dock === "left") {
      const maxW = vw * 0.5;
      fw = Math.min(((vh * 0.98) / (y1 - y0)) * a, maxW / (x1 - x0));
      const fh = fw / a;
      sw = Math.min(maxW, (x1 - x0) * fw);
      sh = vh;
      left = sw / 2 - ((x0 + x1) / 2) * fw;
      top = (vh - (y1 - y0) * fh) / 2 - y0 * fh;
    } else {
      const maxH = vh * (this.id === "music" ? 0.4 : this.id === "merch" ? 0.3 : 0.36);
      fw = Math.min(vw / (x1 - x0), (maxH * a) / (y1 - y0));
      const fh = fw / a;
      sw = vw;
      sh = Math.round((y1 - y0) * fh);
      left = vw / 2 - ((x0 + x1) / 2) * fw;
      top = -y0 * fh;
    }
    const fh = fw / a;
    this.w = fw;
    this.h = fh;
    Object.assign(this.el.style, {
      width: `${sw}px`,
      height: `${sh}px`,
      transform: "none",
      left: "0px",
      right: "",
      top: dock === "bottom" ? "auto" : "0px",
      bottom: dock === "bottom" ? "0px" : "",
    });
    Object.assign(this.bob.style, { width: `${fw}px`, height: `${fh}px`, transform: `translate(${left}px, ${top}px)` });
    this.scaleScreens(fw);
    this.img.sizes = `${Math.round(fw)}px`;
    const root = document.documentElement.style;
    root.setProperty("--sheet-top", dock === "top" ? `${sh}px` : "0px");
    root.setProperty("--sheet-bottom", dock === "bottom" ? `${sh}px` : "0px");
    root.setProperty("--sheet-left", dock === "left" ? `${sw}px` : "0px");
  }

  private scaleScreens(fw: number) {
    const k = fw / this.d.w;
    this.el.style.setProperty("--k", String(k));
    for (const u of this.uis) u.el.dispatchEvent(new CustomEvent("scale", { detail: k }));
  }

  spawn(from: DOMRect | null) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dx = from ? from.left + from.width / 2 - (this.x + this.w / 2) : 0;
    const dy = from ? from.top + from.height / 2 - (this.y + this.h / 2) : 30;
    this.bob.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 320, easing: "cubic-bezier(.2,.9,.25,1.05)" },
    );
  }

  close() {
    this.cleanups.forEach((fn) => fn());
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || this.dock) {
      this.el.remove();
      return;
    }
    const a = this.bob.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.94)" }], { duration: 150, easing: "ease-in" });
    a.onfinish = () => this.el.remove();
  }

  /** Solid bounds (alpha), in viewport px. */
  private solid: [number, number, number, number] | null = null;
  rect(): DOMRect | null {
    // from the layout (not getBoundingClientRect: the spawn animation scales the picture)
    const r = this.dock ? this.bob.getBoundingClientRect() : new DOMRect(this.x, this.y, this.w, this.h);
    if (!r.width) return null;
    if (!this.solid) {
      const m = this.d.hit;
      let minx = m.w, miny = m.h, maxx = 0, maxy = 0;
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++)
          if (m.bits.charCodeAt(y * m.w + x) === 49) {
            if (x < minx) minx = x;
            if (x > maxx) maxx = x;
            if (y < miny) miny = y;
            if (y > maxy) maxy = y;
          }
      this.solid = [minx / m.w, miny / m.h, (maxx + 1) / m.w, (maxy + 1) / m.h];
    }
    const [a, b, c, d] = this.solid;
    return new DOMRect(r.left + a * r.width, r.top + b * r.height, (c - a) * r.width, (d - b) * r.height);
  }

  hit(px: number, py: number) {
    const r = this.dock ? this.bob.getBoundingClientRect() : new DOMRect(this.x, this.y, this.w, this.h);
    const u = (px - r.left) / r.width;
    const v = (py - r.top) / r.height;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
    const m = this.d.hit;
    return m.bits.charCodeAt(Math.floor(v * m.h) * m.w + Math.floor(u * m.w)) === 49;
  }

  // ---------------------------------------------------------------- parts

  screens() {
    for (const [name, spec] of Object.entries(this.d.screens)) {
      const s = document.createElement("div");
      s.className = `scr scr--${this.id}-${name}`;
      s.dataset.screen = name;
      Object.assign(s.style, { left: `${spec.x * 100}%`, top: `${spec.y * 100}%`, width: `${spec.w * 100}%`, height: `${spec.h * 100}%` });
      // clip to the glass outline; under the art it reaches a hair past the hole so its soft edge has no seam
      const grow = spec.under ? 0.012 : 0;
      s.style.clipPath = `polygon(${spec.clip.map(([x, y]) => `${((0.5 + (x - 0.5) * (1 + grow)) * 100).toFixed(2)}% ${((0.5 + (y - 0.5) * (1 + grow)) * 100).toFixed(2)}%`).join(",")})`;
      const ui = document.createElement("div");
      ui.className = "scr__ui";
      ui.style.width = `${Math.round(spec.w * this.d.w)}px`;
      ui.style.height = `${Math.round(spec.h * this.d.h)}px`;
      s.append(ui);
      (spec.under ? this.el.querySelector(".head__under")! : this.el.querySelector(".head__over")!).append(s);
      this.uis.push({ el: ui, spec });
      const w = Math.round(spec.w * this.d.w), h = Math.round(spec.h * this.d.h);
      this.cleanups.push(mountScreen(this.id, name, ui, { close: () => closeHead(this.id), clip: spec.under ? null : spec.clip.map(([x, y]) => [x * w, y * h] as [number, number]) }));
    }
  }

  hotspots() {
    const box = this.el.querySelector(".head__hot")!;
    for (const hot of this.d.hot) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hot";
      b.dataset.hot = hot.id;
      b.setAttribute("aria-label", hot.label);
      b.title = hot.label;
      Object.assign(b.style, { left: `${hot.x * 100}%`, top: `${hot.y * 100}%`, width: `${hot.w * 100}%`, height: `${hot.h * 100}%` });
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        raise(this.el);
        headRaised(this.id);
        hotAction(this.id, hot.id);
        b.classList.remove("hot--tap");
        void b.offsetWidth;
        b.classList.add("hot--tap");
      });
      box.append(b);
    }
  }

  leds() {
    const box = this.el.querySelector(".head__leds")!;
    for (const [id, [x, y]] of Object.entries(this.d.leds)) {
      const i = document.createElement("i");
      i.className = "led";
      i.dataset.led = id;
      i.style.left = `${x * 100}%`;
      i.style.top = `${y * 100}%`;
      box.append(i);
    }
  }

  setLed(id: string, on: boolean) {
    this.el.querySelector(`.led[data-led="${id}"]`)?.classList.toggle("on", on);
    this.el.querySelector(`.hot[data-hot="${id}"]`)?.setAttribute("aria-expanded", String(on));
  }
}

// ------------------------------------------------------------------ public API

export function openHead(id: HeadId, opts: { from?: DOMRect | null; dock?: Dock } = {}) {
  const had = live.get(id);
  if (had) {
    if ((opts.dock ?? null) !== had.dock) had.setDock(opts.dock ?? null);
    raise(had.el);
    headRaised(id);
    return had;
  }
  const h = new Head(id, opts.from, opts.dock ?? null);
  live.set(id, h);
  // a second head arriving: everyone that hasn't been moved by hand goes to the crowd layout
  if (!compact() && live.size > 1) live.forEach((o) => !o.dock && !o.moved && o.layout(true));
  live.forEach((o) => !o.dock && redock(o.id));
  syncLeds(h);
  changed();
  return h;
}

export function closeHead(id: HeadId) {
  const h = live.get(id);
  if (!h) return;
  live.delete(id);
  h.close();
  closeWindowsOf(id);
  changed();
}

export function setDock(id: HeadId, dock: Dock) {
  live.get(id)?.setDock(dock);
}

export function relayout() {
  live.forEach((h) => h.layout(false));
  live.forEach((h) => !h.dock && redock(h.id));
}

export function headEl(id: HeadId) {
  return live.get(id)?.el ?? null;
}

const LED_WINDOWS: Record<string, string> = { playlist: "playlist", equalizer: "eq", visuals: "visuals", options: "options" };
function syncLeds(h: Head) {
  for (const [led, win] of Object.entries(LED_WINDOWS)) h.setLed(led, !!document.querySelector(`.win--id-${win}`));
}
onWindow((id, open) => {
  const h = live.get("music");
  if (!h) return;
  for (const [led, win] of Object.entries(LED_WINDOWS)) if (win === id) h.setLed(led, open);
});

setHeadGeometry(
  (id) => {
    const h = live.get(id);
    return h && !h.dock ? h.rect() : null;
  },
  (id) => Number(live.get(id)?.el.style.zIndex ?? 0),
);

// ------------------------------------------------------------------ drag

export function initDrag() {
  let drag: { h: Head; sx: number; sy: number; ox: number; oy: number; moved: boolean; raf: number; px: number; py: number } | null = null;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || compact()) return;
      const t = e.target as HTMLElement;
      if (t.closest(".win, button, a, input, select, .scr, .icon, .globe")) return;
      const order = [...live.values()].filter((h) => !h.dock).sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex));
      const h = order.find((x) => x.hit(e.clientX, e.clientY));
      if (!h) return;
      e.preventDefault();
      raise(h.el);
      headRaised(h.id);
      drag = { h, sx: e.clientX, sy: e.clientY, ox: h.x, oy: h.y, moved: false, raf: 0, px: e.clientX, py: e.clientY };
    },
    true,
  );
  document.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.px = e.clientX;
    drag.py = e.clientY;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.h.el.classList.add("head--drag");
    }
    if (drag.raf) return;
    drag.raf = requestAnimationFrame(() => {
      if (!drag) return;
      drag.raf = 0;
      drag.h.x = drag.ox + drag.px - drag.sx;
      drag.h.y = drag.oy + drag.py - drag.sy;
      drag.h.moved = true;
      drag.h.place();
    });
  });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    d.h.el.classList.remove("head--drag");
    if (!d.moved) return;
    d.h.clamp();
    d.h.place();
    addEventListener("click", (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true });
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);

  // keyboard: focus a head's control and press Alt + arrows to move it
  document.addEventListener("keydown", (e) => {
    if (!e.altKey || !e.key.startsWith("Arrow") || compact()) return;
    const head = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(".head");
    const h = head && live.get(head.dataset.id as HeadId);
    if (!h || h.dock) return;
    e.preventDefault();
    const s = e.shiftKey ? 48 : 12;
    if (e.key === "ArrowLeft") h.x -= s;
    if (e.key === "ArrowRight") h.x += s;
    if (e.key === "ArrowUp") h.y -= s;
    if (e.key === "ArrowDown") h.y += s;
    h.moved = true;
    h.clamp();
    h.place();
  });
}

/** Warm the cache for a head before it opens (hover / focus on its icon). */
const warmed = new Set<HeadId>();
export function prefetchHead(id: HeadId) {
  if (warmed.has(id)) return;
  warmed.add(id);
  const i = new Image();
  i.decoding = "async";
  i.sizes = `${Math.round(innerHeight * SIZE[id] * DATA[id].aspect)}px`;
  i.srcset = srcset(DATA[id]);
}
