import "./style.css";
import "./brand.css";
import { openMerch, openTour, openVideo, videoCmd } from "./apps";
import { productsIn } from "./data";
import { ALL, closeHead, initDrag, isOpen, onHeads, openHead, relayout, setCrop, type HeadId } from "./heads";
import { radio } from "./radio";
import { closeEveryWindow, closeWindow, isWindowOpen, onWindow } from "./win";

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

const globeBtn = app.querySelector<HTMLButtonElement>(".globe")!;

function sectionFromHash(): Section {
  const id = location.hash.replace("#", "");
  if (id === "stack") return "stack";
  if (ICONS.some((i) => i.id === id)) return id as HeadId;
  return null;
}

function sync() {
  const section = sectionFromHash();
  app.querySelectorAll<HTMLElement>(".icon").forEach((b) => {
    const id = b.dataset.id as HeadId;
    const on = section === id;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  globeBtn.classList.toggle("on", ALL.every(isOpen) || (phone() && section === "stack"));
}

function show(section: Section) {
  closeEveryWindow();
  ALL.forEach((id) => closeHead(id));
  document.body.classList.remove("m-video", "m-sheet");
  if (!section) {
    sync();
    return;
  }
  const m = phone();
  if (section === "stack") {
    openHead("music");
    openHead("video");
    relayout();
    sync();
    return;
  }
  if (section === "music") {
    openHead("music");
    sync();
    return;
  }
  if (section === "video") {
    if (m) {
      document.body.classList.add("m-video");
      openHead("music", undefined, { crop: "bottom" });
      openVideo(0, true);
    } else {
      openHead("video");
      openVideo(0, false);
    }
    sync();
    return;
  }
  if (section === "merch") {
    if (m) {
      document.body.classList.add("m-sheet");
      openHead("merch", undefined, { crop: "top" });
    } else openHead("merch");
    openMerch(productsIn("T-Shirts")[0] ?? null);
    sync();
    return;
  }
  if (m) {
    document.body.classList.add("m-sheet");
    openHead("tour", undefined, { crop: "top" });
    openTour(0);
  } else openHead("tour");
  sync();
}

function setHash(hash: string) {
  history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
}

function go(id: HeadId) {
  const next = location.hash === `#${id}` ? "" : `#${id}`;
  setHash(next);
  show(next ? id : null);
}

const icons = [...app.querySelectorAll<HTMLElement>(".icon")];
const clearSel = () => icons.forEach((b) => b.classList.remove("sel"));
icons.forEach((b) => {
  b.addEventListener("click", () => {
    clearSel();
    go(b.dataset.id as HeadId);
  });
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

globeBtn.addEventListener("click", () => {
  const allUp = phone() ? sectionFromHash() === "stack" : ALL.every(isOpen);
  if (allUp) {
    setHash("");
    show(null);
    return;
  }
  if (phone()) {
    setHash("#stack");
    show("stack");
    return;
  }
  setHash("");
  show(null);
  ALL.forEach((id, k) => setTimeout(() => openHead(id), k * 80));
});

onHeads(sync);
onWindow((id, open) => {
  if (phone() && id === "video" && !open) {
    document.body.classList.remove("m-video");
    setCrop("music", false);
  }
  if (phone() && (id === "merch" || id === "tour") && !open) document.body.classList.remove("m-sheet");
  sync();
});

addEventListener("hashchange", () => show(sectionFromHash()));

addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea")) return;
  const hit = ICONS.find((x) => x.key === e.key);
  if (hit) app.querySelector<HTMLElement>(`.icon[data-id="${hit.id}"]`)!.click();
  if (e.key === "a" || e.key === "A") globeBtn.click();
  if (e.key === " " && isOpen("music")) {
    e.preventDefault();
    radio.toggle();
  }
  if (e.key === "Escape") {
    if (isWindowOpen("video")) closeWindow("video");
    else if (location.hash) {
      setHash("");
      show(null);
    }
  }
  if (e.key === "ArrowRight" && isOpen("video")) videoCmd("next");
  if (e.key === "ArrowLeft" && isOpen("video")) videoCmd("prev");
});

initDrag();
let rz = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(rz);
  rz = requestAnimationFrame(() => {
    const section = sectionFromHash();
    if (!phone() && document.body.classList.contains("m-video")) document.body.classList.remove("m-video");
    if (section && section !== "stack") show(section);
    else relayout();
  });
});

show(sectionFromHash());
