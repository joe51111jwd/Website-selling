import "./style.css";
import "./brand.css";
import { openJump, openMerch, openPlaylist, openTour, openVideo, setSectionOpener } from "./apps";
import { ALL, closeHead, headEl, initDrag, isOpen, onHeads, openHead, openHeads, prefetchHead, relayout, type HeadId } from "./heads";
import { radio } from "./radio";
import { tv } from "./tv";
import { closeEveryWindow, closeWindow, closeWindowsOf, compact, isWindowOpen, onWindow, openWindowIds, relayoutWindows, topWindow } from "./win";

// Desktop icons: pixel art recovered from the deck. Icons sit on a 32 x 36 pixel canvas; lw is the
// width of the label art in pixels (see public/brand and brand.css).
const ICONS: { id: HeadId; label: string; key: string; lw: number }[] = [
  { id: "tour", label: "Tour", key: "1", lw: 30 },
  { id: "video", label: "Videos", key: "2", lw: 48 },
  { id: "music", label: "Music", key: "3", lw: 42 },
  { id: "merch", label: "Merch", key: "4", lw: 42 },
];
const pix = (src: string, cls = "") => `<img${cls && ` class="${cls}"`} src="brand/${src}.svg" alt="" draggable="false">`;

const phone = () => innerWidth < 760;
type Section = HeadId | "stack" | null;

const app = document.getElementById("app")!;
app.innerHTML = `
  <div class="home">
    <h1 class="ml"><img src="brand/major-lazer.svg" alt="Major Lazer" width="1000" height="123"></h1>
    <div class="wlzr"><img src="brand/wlzr.svg" alt="WLZR.TV" width="190" height="75"></div>
    <button class="globe" type="button" aria-label="Open or close the players"><img src="brand/globe.svg" alt="" width="100" height="121"></button>
    <nav class="icons" aria-label="Players">${ICONS.map(
      (i) => `<button class="icon" type="button" data-id="${i.id}" aria-pressed="false" aria-label="${i.label}" aria-keyshortcuts="${i.key}" style="--lw:${i.lw}">` +
        `<span class="icon__art">${pix(`icon-${i.id}`)}${pix(`icon-${i.id}-sel`, "icon__sel")}</span>` +
        `<span class="icon__label">${pix(`label-${i.id}`)}</span></button>`,
    ).join("")}</nav>
    <footer class="shock"><img src="brand/shock.svg" alt="Shock The System" width="2000" height="810"></footer>
  </div>
  <div id="layer"></div>`;

if (new URLSearchParams(location.search).has("boxes")) document.body.classList.add("boxes");

const globeBtn = app.querySelector<HTMLButtonElement>(".globe");
const iconFor = (id: HeadId) => app.querySelector<HTMLElement>(`.icon[data-id="${id}"]`);
const landscape = () => compact() && innerWidth > innerHeight;
const isHead = (s: string): s is HeadId => (ALL as string[]).includes(s);

/** Phones: which edge each section's control band docks to. */
function dockFor(id: HeadId) {
  if (!phone()) return "left" as const; // short and wide: a phone on its side

  return id === "music" || id === "video" ? ("bottom" as const) : ("top" as const);
}

/** The window each section opens with: the player and its window work as a pair. */
function companion(id: HeadId) {
  if (id === "music") openPlaylist();
  if (id === "video") openVideo(false);
  if (id === "merch") openMerch();
  if (id === "tour") openTour();
}

let current: Section = null;

function sectionFromHash(): Section {
  const id = location.hash.replace("#", "");
  if (id === "stack") return "stack";
  return isHead(id) ? id : null;
}

function setHash(s: Section) {
  history.replaceState(null, "", `${location.pathname}${location.search}${s ? `#${s}` : ""}`);
}

function sync() {
  const open = openHeads();
  app.querySelectorAll<HTMLElement>(".icon").forEach((b) => {
    const on = isHead(b.dataset.id ?? "") && open.includes(b.dataset.id as HeadId);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  globeBtn?.classList.toggle("on", ALL.every(isOpen) || current === "stack");
  globeBtn?.setAttribute("aria-pressed", String(ALL.every(isOpen) || current === "stack"));
  const docked = compact() && current && current !== "stack";
  document.body.classList.toggle("m-open", !!docked);
  document.body.dataset.section = docked ? String(current) : "";
  document.body.dataset.dock = docked ? dockFor(current as HeadId) : "";
}

/** Open a section. Phones: one at a time, control band docked. Desktop: heads add up. */
function enter(id: HeadId, from?: DOMRect | null) {
  if (compact()) {
    closeEveryWindow();
    ALL.filter((x) => x !== id).forEach(closeHead);
    current = id;
    openHead(id, { dock: dockFor(id) });
    companion(id);
  } else {
    current = id;
    openHead(id, { from });
    companion(id);
  }
  setHash(id);
  sync();
}

function leave(id: HeadId) {
  closeWindowsOf(id);
  closeHead(id);
  if (current === id) current = (openHeads().slice(-1)[0] as HeadId | undefined) ?? null;
  setHash(current);
  sync();
}

function leaveAll() {
  closeEveryWindow();
  ALL.forEach(closeHead);
  current = null;
  setHash(null);
  sync();
}

/** Phones: music + video heads stacked over the home screen (deck p11). */
function stack() {
  leaveAll();
  current = "stack";
  openHead("music");
  openHead("video");
  setHash("stack");
  sync();
}

function show(s: Section) {
  if (!s) return leaveAll();
  if (s === "stack") return compact() ? stack() : allHeads();
  enter(s);
}

function allHeads() {
  closeEveryWindow();
  current = null;
  ALL.forEach((id, k) => setTimeout(() => {
    openHead(id, { from: iconFor(id)?.getBoundingClientRect() ?? null });
    sync();
  }, k * 70));
  setHash(null);
}

setSectionOpener((id) => enter(id, iconFor(id)?.getBoundingClientRect()));

/** A desktop icon (or its number key): open the section, or close it if it is already in front. */
function toggleSection(id: HeadId) {
  if (compact()) return current === id ? leaveAll() : enter(id);
  if (!isOpen(id)) return enter(id, iconFor(id)?.getBoundingClientRect());
  const front = openHeads().sort((a, c) => Number(headEl(c)?.style.zIndex) - Number(headEl(a)?.style.zIndex))[0];
  if (front === id) leave(id);
  else enter(id);
}

const icons = [...app.querySelectorAll<HTMLElement>(".icon")];
const clearSel = () => icons.forEach((b) => b.classList.remove("sel"));
icons.forEach((b) => {
  const id = b.dataset.id ?? "";
  if (!isHead(id)) return;
  b.addEventListener("click", () => {
    clearSel();
    toggleSection(id);
  });
  b.addEventListener("pointerenter", () => prefetchHead(id));
  b.addEventListener("focus", () => prefetchHead(id));
});

// Arrow keys move between desktop icons (column on desktop, 2x2 grid on phones), like a Win98 desktop.
app.querySelector(".icons")!.addEventListener("keydown", (ev) => {
  const e = ev as KeyboardEvent;
  const at = icons.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  let to = -1;
  if (e.key === "Home") to = 0;
  else if (e.key === "End") to = icons.length - 1;
  else if (e.key.startsWith("Arrow")) {
    const r = icons[at].getBoundingClientRect();
    const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key] ?? [0, 0];
    let best = Infinity;
    icons.forEach((b, k) => {
      const q = b.getBoundingClientRect();
      const ox = q.left + q.width / 2 - (r.left + r.width / 2);
      const oy = q.top + q.height / 2 - (r.top + r.height / 2);
      const along = ox * dx + oy * dy;
      if (k === at || along < 4) return;
      const score = along + 2 * Math.abs(ox * dy + oy * dx);
      if (score < best) [best, to] = [score, k];
    });
    if (to < 0) to = (at + (dx + dy > 0 ? 1 : icons.length - 1)) % icons.length;
  } else return;
  e.preventDefault();
  e.stopPropagation();
  icons[to].focus();
});

// Rubber-band selection on the empty desktop (mouse only, while no player is open).
const home = app.querySelector<HTMLElement>(".home")!;
home.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button !== 0 || (e.target as HTMLElement).closest("button, a")) return;
  clearSel();
  if (document.querySelector("#layer > *")) return;
  const x0 = e.clientX;
  const y0 = e.clientY;
  let band: HTMLElement | null = null;
  const move = (m: PointerEvent) => {
    const [l, t] = [Math.min(x0, m.clientX), Math.min(y0, m.clientY)];
    const [w, h] = [Math.abs(m.clientX - x0), Math.abs(m.clientY - y0)];
    if (!band && w + h < 6) return;
    if (!band) home.append((band = Object.assign(document.createElement("div"), { className: "marquee" })));
    Object.assign(band.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
    icons.forEach((b) => {
      const q = b.getBoundingClientRect();
      b.classList.toggle("sel", q.right > l && q.left < l + w && q.bottom > t && q.top < t + h);
    });
  };
  const up = () => {
    band?.remove();
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
});

globeBtn?.addEventListener("click", () => {
  if (compact()) return current === "stack" ? leaveAll() : stack();
  if (ALL.every(isOpen)) leaveAll();
  else allHeads();
});

// phones: a tap on a stacked (undocked) head opens its section
document.addEventListener(
  "click",
  (e) => {
    if (!compact() || current !== "stack") return;
    const head = (e.target as HTMLElement).closest<HTMLElement>(".head");
    const id = head?.dataset.id ?? "";
    if (!isHead(id)) return;
    e.preventDefault();
    e.stopPropagation();
    enter(id);
  },
  true,
);

onHeads(() => {
  // a head closed from its own screen (the X on the display): drop its windows, fix the route
  ALL.forEach((id) => !isOpen(id) && closeWindowsOf(id));
  if (current && current !== "stack" && !isOpen(current)) {
    if (compact()) leaveAll();
    else {
      current = (openHeads().slice(-1)[0] as HeadId | undefined) ?? null;
      setHash(current);
    }
  }
  sync();
});

onWindow((_id, open) => {
  // phones: closing the section's sheet returns home (tabs swap sheets within the same tick)
  if (!open && compact() && current && current !== "stack") {
    setTimeout(() => {
      if (compact() && current && current !== "stack" && openWindowIds().length === 0) leaveAll();
    }, 0);
  }
  sync();
});

addEventListener("hashchange", () => {
  const s = sectionFromHash();
  if (s !== current) show(s);
});

addEventListener("keydown", (e) => {
  const t = e.target as HTMLElement;
  if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
  // sliders, lists and menus keep their own arrow / space / home / end keys
  if (t.closest("[role=slider], [role=listbox], [role=menu]") && (e.key.startsWith("Arrow") || [" ", "Home", "End", "Enter", "Delete", "Backspace"].includes(e.key))) return;
  const hit = ICONS.find((x) => x.key === e.key);
  if (hit) toggleSection(hit.id);
  if (e.key === "a" || e.key === "A") globeBtn ? globeBtn.click() : allHeads();
  if (e.key === " " && isOpen("music") && !t.closest("button, a, .win--id-video")) {
    e.preventDefault();
    radio.toggle();
  }
  if (e.key === "Escape") {
    const top = topWindow();
    if (top) closeWindow(top);
    else if (compact()) leaveAll();
    else {
      const front = openHeads().sort((a, c) => Number(headEl(c)?.style.zIndex) - Number(headEl(a)?.style.zIndex))[0];
      if (front) leave(front);
    }
  }
  playerKeys(e, t);
});

/**
 * Classic player hotkeys: Z prev, X play, C pause, V stop, B next, Up / Down volume, Left / Right seek 5 s,
 * J jump to file. They drive the Video Player when it is the front window, otherwise the music player
 * while its head is out.
 */
function playerKeys(e: KeyboardEvent, t: HTMLElement) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!["z", "x", "c", "v", "b", "j", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) return;
  const video = isWindowOpen("video") && topWindow() === "video";
  if (!video && !isOpen("music")) return;
  // arrows stay with whatever has focus inside the other windows (merch, tour, menus)
  const inWin = t.closest<HTMLElement>(".win, .pmenu");
  if (k.startsWith("Arrow") && inWin && !inWin.matches(".win--music, .win--id-video")) return;
  if (k.startsWith("Arrow") && t.closest(".icons")) return;
  e.preventDefault();
  if (video) {
    const v = tv.video();
    if (k === "z") tv.load(tv.cur - 1, true);
    if (k === "x") tv.cur === tv.sel && tv.cur >= 0 ? void v.play().catch(() => {}) : tv.load(tv.sel, true);
    if (k === "c") v.pause();
    if (k === "v") tv.stop();
    if (k === "b") tv.load(tv.cur + 1, true);
    if (k === "ArrowUp") v.volume = Math.min(1, v.volume + 0.05);
    if (k === "ArrowDown") v.volume = Math.max(0, v.volume - 0.05);
    if (k === "ArrowRight") tv.nudge(5);
    if (k === "ArrowLeft") tv.nudge(-5);
    if (k === "j") openJump("video");
    return;
  }
  if (k === "z") radio.prev();
  if (k === "x") radio.time > 0 && !radio.playing ? radio.play() : radio.playing ? radio.seekTo(0) : radio.play();
  if (k === "c") radio.playing ? radio.pause() : radio.time > 0 && radio.play();
  if (k === "v") radio.stop();
  if (k === "b") radio.next();
  if (k === "ArrowUp") radio.setVolume(radio.volume + 0.05);
  if (k === "ArrowDown") radio.setVolume(radio.volume - 0.05);
  if (k === "ArrowRight") radio.seekTo(radio.time + 5);
  if (k === "ArrowLeft") radio.seekTo(radio.time - 5);
  if (k === "j") openJump("music");
}

initDrag();

let wasCompact = compact();
let wasLandscape = landscape();
let rz = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(rz);
  rz = requestAnimationFrame(() => {
    const c = compact();
    if (c !== wasCompact || (c && landscape() !== wasLandscape)) {
      wasCompact = c;
      wasLandscape = landscape();
      const s = current;
      leaveAll();
      if (s) show(s === "stack" && !c ? null : s);
      return;
    }
    if (c && current && current !== "stack") openHead(current, { dock: dockFor(current) });
    else relayout();
    relayoutWindows();
  });
});

show(sectionFromHash());
