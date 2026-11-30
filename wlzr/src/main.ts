import "./style.css";
import { openMerch, openPlaylist, openTour, openVideo, setSectionOpener } from "./apps";
import { ALL, closeHead, headEl, initDrag, isOpen, onHeads, openHead, openHeads, prefetchHead, relayout, type HeadId } from "./heads";
import { radio } from "./radio";
import { closeEveryWindow, closeWindow, closeWindowsOf, compact, onWindow, openWindowIds, relayoutWindows, topWindow } from "./win";

const ICONS: { id: HeadId; label: string; src: string; key: string }[] = [
  { id: "tour", label: "Tour", src: "brand/icon-tour.png", key: "1" },
  { id: "video", label: "Videos", src: "brand/icon-video.png", key: "2" },
  { id: "music", label: "Music", src: "brand/icon-music.png", key: "3" },
  { id: "merch", label: "Merch", src: "brand/icon-merch.png", key: "4" },
];

const phone = () => innerWidth < 760;
type Section = HeadId | "stack" | null;

const app = document.getElementById("app")!;
app.innerHTML = `
  <img class="lockup" src="brand/lockup.png" alt="Major Lazer">
  <button class="globe" type="button" aria-label="Open or close the players"><img src="brand/globe.png" alt=""></button>
  <h1 class="ml"><img src="brand/major-lazer.png" alt="Major Lazer"></h1>
  <div class="wlzr"><img src="brand/wlzr.png" alt="WLZR.TV"></div>
  <nav class="icons" aria-label="Players">${ICONS.map(
    (i) => `<button class="icon" type="button" data-id="${i.id}" aria-pressed="false" aria-label="${i.label}"><img src="${i.src}" alt=""></button>`,
  ).join("")}</nav>
  <footer class="shock"><img src="brand/shock.png" alt="Shock The System"></footer>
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

app.querySelectorAll<HTMLElement>(".icon").forEach((b) => {
  const id = b.dataset.id ?? "";
  if (!isHead(id)) return;
  b.addEventListener("click", () => toggleSection(id));
  b.addEventListener("pointerenter", () => prefetchHead(id));
  b.addEventListener("focus", () => prefetchHead(id));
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
  if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [role=slider], [role=listbox]")) return;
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
});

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
