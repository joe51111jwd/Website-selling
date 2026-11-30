// The windows each head drives: Video Player (+ video options), Playlist, Equalizer, Visuals, Options,
// the product window and the tour window. They read and write the same state as the heads' screens.

import { CATS, PRODUCTS, SHOWS, STORE_URL, TRACKS, VIDEOS, productsIn, type Category, type Product } from "./data";
import { EQ_BANDS, EQ_LABELS, EQ_PRESETS, EQ_Q, radio } from "./radio";
import { merch, tour } from "./state";
import { clock, tv, type Shelf } from "./tv";
import { ICON, esc, pad2, scrub } from "./ui";
import { closeWindow, compact, focusWindow, isWindowOpen, onWindow, openWindow, windowEl } from "./win";

const el = (html: string) => {
  const d = document.createElement("div");
  d.innerHTML = html.trim();
  return d.firstElementChild as HTMLElement;
};

/** Width of each section's companion window (heads.ts leaves room for it when it places a head). */
export const WIN_W: Record<"video" | "music" | "merch" | "tour", () => number> = {
  video: () => Math.round(Math.min(900, Math.max(480, innerWidth * 0.36))),
  music: () => 356,
  merch: () => Math.round(Math.min(640, Math.max(400, innerWidth * 0.3))),
  tour: () => Math.round(Math.min(560, Math.max(380, innerWidth * 0.26))),
};

/** main.ts registers how to open another section (tour window -> add-on merch). */
let openSection: (id: "merch" | "music" | "video" | "tour") => void = () => {};
export function setSectionOpener(fn: typeof openSection) {
  openSection = fn;
}

/** Cleanup that runs when a window closes or its body is replaced. */
function lifetime(id: string, body: HTMLElement, fns: (() => void)[]) {
  const done = () => {
    fns.forEach((f) => f());
    fns.length = 0;
    offWin();
    obs.disconnect();
  };
  const offWin = onWindow((w, open) => w === id && !open && done());
  const obs = new MutationObserver(() => {
    if (!body.isConnected) done();
  });
  queueMicrotask(() => body.parentElement && obs.observe(body.parentElement, { childList: true }));
}

/** Accessible slider: horizontal or vertical, pointer + keyboard. value in [min, max]. */
function slider(opts: { label: string; min: number; max: number; step: number; value: number; vertical?: boolean; cls?: string; text?: (v: number) => string; color?: (v: number) => string; onInput: (v: number) => void }) {
  const s = el(`<div class="sl${opts.vertical ? " sl--v" : ""} ${opts.cls ?? ""}" role="slider" tabindex="0" aria-label="${opts.label}" aria-orientation="${opts.vertical ? "vertical" : "horizontal"}" aria-valuemin="${opts.min}" aria-valuemax="${opts.max}"><i class="sl__fill"></i><b class="sl__knob"></b></div>`);
  let v = opts.value;
  const paint = () => {
    const f = (v - opts.min) / (opts.max - opts.min);
    s.style.setProperty("--f", String(f));
    s.setAttribute("aria-valuenow", String(v));
    s.setAttribute("aria-valuetext", opts.text ? opts.text(v) : String(v));
    if (opts.color) s.style.setProperty("--knob", opts.color(v));
  };
  const set = (nv: number, fire = true) => {
    nv = Math.max(opts.min, Math.min(opts.max, Math.round(nv / opts.step) * opts.step));
    if (nv === v && fire) return;
    v = nv;
    paint();
    if (fire) opts.onInput(v);
  };
  s.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    s.focus({ preventScroll: true });
    s.setPointerCapture(e.pointerId);
    const at = (m: PointerEvent) => {
      const r = s.getBoundingClientRect();
      const f = opts.vertical ? 1 - (m.clientY - r.top) / r.height : (m.clientX - r.left) / r.width;
      set(opts.min + Math.max(0, Math.min(1, f)) * (opts.max - opts.min));
    };
    at(e);
    const up = () => {
      s.removeEventListener("pointermove", at);
      s.removeEventListener("pointerup", up);
    };
    s.addEventListener("pointermove", at);
    s.addEventListener("pointerup", up);
  });
  s.addEventListener("keydown", (e) => {
    const big = (opts.max - opts.min) / 10;
    const k: Record<string, number> = { ArrowUp: opts.step, ArrowRight: opts.step, ArrowDown: -opts.step, ArrowLeft: -opts.step, PageUp: big, PageDown: -big };
    if (e.key in k) {
      e.preventDefault();
      e.stopPropagation();
      set(v + k[e.key]);
    }
    if (e.key === "Home") set(opts.min);
    if (e.key === "End") set(opts.max);
  });
  paint();
  return { el: s, set: (nv: number) => set(nv, false) };
}

function toggle(label: string, on: boolean, onChange: (on: boolean) => void, cls = "") {
  const b = el(`<button type="button" class="tg ${cls}" aria-pressed="${on}"><i aria-hidden="true"></i>${label}</button>`);
  b.addEventListener("click", () => {
    const next = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(next));
    onChange(next);
  });
  return b;
}

const MUSIC_TABS = () => [
  { id: "playlist", label: "PLAYLIST", open: openPlaylist },
  { id: "eq", label: "EQ", open: openEq },
  { id: "visuals", label: "VISUALS", open: openVisuals },
  { id: "options", label: "OPTIONS", open: openOptions },
];

export type MenuItem = { label: string; act: () => void; checked?: boolean; disabled?: boolean } | "-";

/** A small popup menu (player style) above or below its button. Closes on pick, outside press or Escape. */
export function popMenu(anchor: HTMLElement, items: MenuItem[], label: string) {
  document.querySelector(".pmenu")?.remove();
  const m = el(`<div class="pmenu" role="menu" aria-label="${esc(label)}"></div>`);
  for (const it of items) {
    if (it === "-") {
      m.append(el(`<hr role="separator">`));
      continue;
    }
    const b = el(`<button type="button" role="${it.checked === undefined ? "menuitem" : "menuitemcheckbox"}"${
      it.checked !== undefined ? ` aria-checked="${it.checked}"` : ""
    }${it.disabled ? " disabled" : ""}><i aria-hidden="true">${it.checked ? "✓" : ""}</i>${esc(it.label)}</button>`);
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
      it.act();
      anchor.focus({ preventScroll: true });
    });
    m.append(b);
  }
  const host = anchor.closest(".win") ?? document.body;
  host.append(m);
  const a = anchor.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  const mw = m.offsetWidth;
  let mh = m.offsetHeight;
  // open towards the side with more room; scroll inside when the list is taller than the viewport allows
  const below = innerHeight - a.bottom - 6, above = a.top - 6;
  const down = below >= mh || below >= above;
  const room = down ? below : above;
  if (mh > room) {
    m.style.maxHeight = `${Math.max(120, room)}px`;
    m.style.overflowY = "auto";
    mh = Math.max(120, room);
  }
  const top = down ? a.bottom - h.top + 2 : a.top - h.top - mh - 2;
  m.style.left = `${Math.max(0, Math.min(h.width - mw, a.left - h.left))}px`;
  m.style.top = `${top}px`;
  anchor.setAttribute("aria-expanded", "true");
  const outside = (e: Event) => {
    if (!m.contains(e.target as Node) && e.target !== anchor) close();
  };
  const key = (e: KeyboardEvent) => {
    const btns = [...m.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
    const at = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") (e.preventDefault(), e.stopPropagation(), close(), anchor.focus());
    if (e.key === "ArrowDown") (e.preventDefault(), e.stopPropagation(), btns[(at + 1) % btns.length]?.focus());
    if (e.key === "ArrowUp") (e.preventDefault(), e.stopPropagation(), btns[(at - 1 + btns.length) % btns.length]?.focus());
  };
  const close = () => {
    m.remove();
    anchor.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside, true);
    m.removeEventListener("keydown", key);
  };
  setTimeout(() => document.addEventListener("pointerdown", outside, true));
  m.addEventListener("keydown", key);
  m.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus({ preventScroll: true });
  return close;
}

/** The shaded music window bar: elapsed time and a mini transport. */
function musicShade(fns: (() => void)[]) {
  const s = el(`<span class="ash"><time class="ash__t">0:00</time><span class="ash__ctl">
    <button type="button" data-a="prev" aria-label="Previous">${ICON.prev}</button><button type="button" data-a="play" aria-label="Play">${ICON.play}</button><button type="button" data-a="pause" aria-label="Pause">${ICON.pause}</button><button type="button" data-a="stop" aria-label="Stop">${ICON.stop}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></span></span>`);
  s.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.a;
    if (!a) return;
    e.stopPropagation();
    if (a === "prev") radio.prev();
    if (a === "play") radio.play();
    if (a === "pause") radio.pause();
    if (a === "stop") radio.stop();
    if (a === "next") radio.next();
  });
  s.addEventListener("dblclick", (e) => e.stopPropagation());
  const t = s.querySelector<HTMLElement>(".ash__t")!;
  const iv = window.setInterval(() => {
    const x = (radio.playing || radio.time > 0 ? "" : "") + clock(radio.time, false);
    if (t.textContent !== x) t.textContent = x;
  }, 250);
  fns.push(() => clearInterval(iv));
  return s;
}

/** Green-to-yellow-to-red, by value (the classic EQ / volume bar colours). */
export const levelColor = (v: number, min = -12, max = 12) => {
  const f = Math.max(0, Math.min(1, (v - min) / (max - min)));
  return `hsl(${Math.round(120 - 120 * f)} 95% ${f > 0.45 && f < 0.6 ? 52 : 46}%)`;
};

// ================================================================== VIDEO PLAYER (deck p3)

export function openVideo(showShelf = false) {
  if (isWindowOpen("video")) {
    const w = windowEl("video")!;
    if (showShelf) w.querySelector<HTMLElement>(".vp__shelf")!.hidden = false;
    if (tv.cur !== tv.sel) tv.load(tv.sel, true);
    focusWindow("video");
    return;
  }
  const body = el(`<div class="vp">
    <div class="vp__rule"></div>
    <div class="vp__screen"><a class="vp__yt" target="_blank" rel="noopener" hidden><img alt="" loading="lazy"><span><b>Watch on YouTube</b><small></small></span></a><div class="vp__nosig" hidden><canvas width="96" height="54"></canvas><p><b>NO SIGNAL</b><span></span></p></div><button type="button" class="vp__big" aria-label="Play">${ICON.play}</button></div>
    <div class="vp__rule"></div>
    <div class="vp__seek" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>
    <div class="vp__times"><span class="vp__now">0:00</span><span class="vp__title"></span><span class="vp__dur">0:00</span></div>
    <div class="vp__ctl">
      <span class="vp__grp"><button type="button" data-a="first" aria-label="Previous video">${ICON.prev}</button><button type="button" data-a="rew" aria-label="Back 10 seconds"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12L4 12zM20 6v12l-8-6z" fill="currentColor"/></svg></button></span>
      <span class="vp__grp"><button type="button" data-a="play" aria-label="Play">${ICON.play}</button><button type="button" data-a="pause" aria-label="Pause">${ICON.pause}</button></span>
      <span class="vp__grp"><button type="button" data-a="ffw" aria-label="Forward 10 seconds"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6v12l8-6zM12 6v12l8-6z" fill="currentColor"/></svg></button><button type="button" data-a="last" aria-label="Next video">${ICON.next}</button></span>
      <span class="vp__grp"><button type="button" data-a="list" aria-label="Current and archive videos" aria-pressed="false">${ICON.list}</button></span>
      <span class="vp__vol"><button type="button" data-a="mute" aria-label="Mute">${ICON.vol}</button></span>
    </div>
    <div class="vp__shelf" hidden>
      <div class="vp__tabs" role="tablist"><button type="button" role="tab" data-shelf="current">Current</button><button type="button" role="tab" data-shelf="archive">Archive</button></div>
      <ol class="vp__rows"></ol>
    </div>
  </div>`);
  const $ = <T extends HTMLElement>(s: string) => body.querySelector<T>(s)!;
  const screen = $(".vp__screen");
  const nosig = $(".vp__nosig");
  const ytCard = $<HTMLAnchorElement>(".vp__yt");
  const big = $(".vp__big");
  const seek = $(".vp__seek");
  const sFill = seek.querySelector<HTMLElement>("i")!;
  const sKnob = seek.querySelector<HTMLElement>("b")!;
  const now = $(".vp__now");
  const dur = $(".vp__dur");
  const title = $(".vp__title");
  const shelf = $(".vp__shelf");
  const rows = $<HTMLOListElement>(".vp__rows");
  const v = tv.video();
  screen.prepend(v);
  let frame: HTMLIFrameElement | null = null;
  /** The embed that has answered our hello (YouTube only talks after it hears one). */
  let ytHeard: HTMLIFrameElement | null = null;
  const vol = slider({ label: "Volume", min: 0, max: 100, step: 5, value: Math.round(v.volume * 100), cls: "vp__volsl", text: (x) => `${x}%`, onInput: (x) => ((v.volume = x / 100), (v.muted = x === 0)) });
  $(".vp__vol").append(vol.el);
  if (showShelf) shelf.hidden = false;

  const paint = () => {
    const item = tv.item(tv.cur >= 0 ? tv.cur : tv.sel);
    const st = tv.state();
    title.textContent = item ? item.title : "";
    // YouTube rows play in an embed
    if (item?.youtube) {
      if (!frame || frame.dataset.id !== item.youtube) {
        frame?.remove();
        frame = document.createElement("iframe");
        frame.dataset.id = item.youtube;
        frame.title = item.title;
        frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        frame.src = `https://www.youtube-nocookie.com/embed/${item.youtube}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
        // ask the embed to report its state (time, length, playing, errors) back to this page
        // like YouTube's own API script: say hello until the player answers, then subscribe to its events
        const f = frame;
        let tries = 0;
        const hello = () => {
          if (frame !== f || ytHeard === f || tries++ > 120) return;
          const w = f.contentWindow;
          w?.postMessage(JSON.stringify({ event: "listening", id: "wlzr", channel: "widget" }), "*");
          for (const ev of ["onError", "onStateChange"]) w?.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: [ev], id: "wlzr", channel: "widget" }), "*");
          setTimeout(hello, 250);
        };
        f.addEventListener("load", hello);
        tv.yt = { id: item.youtube, now: 0, dur: 0, playing: false, error: 0 };
        screen.append(frame);
      }
      v.hidden = true;
    } else {
      frame?.remove();
      frame = null;
      v.hidden = false;
    }
    // a video its owner won't let play in embeds still gets a way to watch it
    const blocked = !!item?.youtube && tv.yt.id === item.youtube && tv.yt.error > 0;
    ytCard.hidden = !blocked;
    if (frame) frame.hidden = blocked;
    if (blocked && item?.youtube) {
      ytCard.href = `https://www.youtube.com/watch?v=${item.youtube}`;
      const img = ytCard.querySelector("img")!;
      if (item.poster && img.getAttribute("src") !== item.poster) img.src = item.poster;
      ytCard.querySelector("small")!.textContent = item.title;
    }
    const dead = !item || st.failed;
    nosig.hidden = !dead || !!item?.youtube;
    nosig.querySelector("span")!.textContent = !tv.list.length ? "No videos loaded yet" : item ? item.title : "";
    big.hidden = dead || st.playing || !!item?.youtube;
    v.classList.toggle("fill", tv.fill === true);
    v.classList.toggle("fit", tv.fill === false);
    body.classList.toggle("is-on", st.playing);
    $('[data-a="play"]').classList.toggle("on", st.playing);
    $('[data-a="pause"]').classList.toggle("on", !st.playing && st.now > 0);
    $('[data-a="mute"]').classList.toggle("on", st.muted);
    $('[data-a="list"]').setAttribute("aria-pressed", String(!shelf.hidden));
    vol.set(st.muted ? 0 : Math.round(st.volume * 100));
    body.querySelectorAll<HTMLElement>("[data-shelf]").forEach((b) => {
      b.classList.toggle("on", b.dataset.shelf === tv.shelf);
      b.setAttribute("aria-selected", String(b.dataset.shelf === tv.shelf));
    });
    const list = tv.shelfRows(tv.shelf);
    rows.innerHTML = list.length
      ? list
          .map(({ v: it, i }) => `<li class="${i === tv.cur ? "cur" : ""} ${i === tv.sel ? "sel" : ""}"><button type="button" data-k="${i}">${
            it.poster ? `<img src="${it.poster}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<i class="vp__ph"></i>`
          }<span>${esc(it.title)}</span><time>${it.seconds ? clock(it.seconds, false) : ""}</time></button></li>`)
          .join("")
      : `<li class="vp__none">${tv.shelf === "archive" ? "Older videos will be filed here." : "No videos on this shelf yet."}</li>`;
  };
  paint();
  const off = tv.on(paint);

  // no-signal static
  const ns = nosig.querySelector("canvas")!;
  const ng = ns.getContext("2d")!;
  const img = ng.createImageData(96, 54);
  let raf = 0;
  const noise = () => {
    raf = requestAnimationFrame(noise);
    if (nosig.hidden || document.hidden) return;
    for (let i = 0; i < img.data.length; i += 4) {
      const c = Math.random() * 120;
      img.data[i] = c * 0.8;
      img.data[i + 1] = c * 0.85;
      img.data[i + 2] = c;
      img.data[i + 3] = 255;
    }
    ng.putImageData(img, 0, 0);
  };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) noise();

  let last = 0;
  const tick = () => {
    rafT = requestAnimationFrame(tick);
    const t = performance.now();
    if (t - last < 100) return;
    last = t;
    const st = tv.state();
    const f = st.dur ? st.now / st.dur : 0;
    sFill.style.width = `${f * 100}%`;
    sKnob.style.left = `${f * 100}%`;
    seek.setAttribute("aria-valuenow", String(Math.round(f * 100)));
    seek.setAttribute("aria-valuetext", `${clock(st.now, false)} of ${clock(st.dur, false)}`);
    now.textContent = clock(st.now, false);
    dur.textContent = clock(st.dur, false);
  };
  let rafT = requestAnimationFrame(tick);

  scrub(seek, (f) => {
    const st = tv.state();
    if (st.dur) tv.seek(f * st.dur);
  });
  seek.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") (e.preventDefault(), tv.nudge(5));
    if (e.key === "ArrowLeft") (e.preventDefault(), tv.nudge(-5));
  });
  const yt = (func: string, args: unknown[] = []) => frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
  tv.ytCommand = yt;
  const onYt = (e: MessageEvent) => {
    if (!frame || e.source !== frame.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    ytHeard = frame;
    let m: { event?: string; info?: unknown };
    try {
      m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
    } catch {
      return;
    }
    const y = tv.yt;
    if (m.event === "onError") y.error = Number(m.info) || 1;
    else if (m.event === "onStateChange") y.playing = m.info === 1;
    else if (m.event === "infoDelivery" && m.info && typeof m.info === "object") {
      const i = m.info as { currentTime?: number; duration?: number; playerState?: number; videoData?: { errorCode?: string | null } };
      // the embed reports a refusal here (e.g. playback limited by YouTube's checks), not always as onError
      if (i.videoData?.errorCode) y.error = y.error || 1;
      if (typeof i.currentTime === "number") y.now = i.currentTime;
      if (typeof i.duration === "number" && i.duration > 0) y.dur = i.duration;
      if (typeof i.playerState === "number") y.playing = i.playerState === 1;
    } else return;
    tv.emit();
  };
  addEventListener("message", onYt);
  body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) {
      if ((e.target as HTMLElement) === v) tv.toggle();
      return;
    }
    if (b.dataset.k) {
      const k = Number(b.dataset.k);
      tv.load(k, true);
      return;
    }
    if (b.dataset.shelf) {
      tv.shelf = b.dataset.shelf as Shelf;
      tv.emit();
      return;
    }
    const a = b === big ? "play" : b.dataset.a;
    if (a === "play") {
      if (frame) yt("playVideo");
      else if (tv.cur !== tv.sel || tv.cur < 0) tv.load(tv.sel, true);
      else void v.play().catch(() => {});
    }
    if (a === "pause") frame ? yt("pauseVideo") : v.pause();
    if (a === "rew") tv.nudge(-10);
    if (a === "ffw") tv.nudge(10);
    if (a === "first") tv.load(tv.cur - 1, true);
    if (a === "last") tv.load(tv.cur + 1, true);
    if (a === "list") {
      shelf.hidden = !shelf.hidden;
      paint();
    }
    if (a === "mute") v.muted = !v.muted;
  });
  // swipe the picture to change video (phones)
  let sx = 0, sy = 0;
  screen.addEventListener("pointerdown", (e) => ((sx = e.clientX), (sy = e.clientY)));
  screen.addEventListener("pointerup", (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.5) tv.load(tv.cur + (dx < 0 ? 1 : -1), true);
  });
  body.addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).closest(".sl, .vp__seek")) return;
    if (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON") (e.preventDefault(), tv.toggle());
    if (e.key === "ArrowRight") tv.nudge(5);
    if (e.key === "ArrowLeft") tv.nudge(-5);
  });

  openWindow({
    id: "video",
    title: "Video Player",
    theme: "video",
    head: "video",
    body,
    width: WIN_W.video(),
    resizable: true,
    fullscreen: () => screen,
    onClose: () => {
      v.pause();
      frame?.remove();
      v.remove();
    },
  });
  lifetime("video", body, [off, () => cancelAnimationFrame(raf), () => cancelAnimationFrame(rafT), () => removeEventListener("message", onYt), () => (tv.ytCommand = null)]);
  if (tv.cur < 0 || tv.cur !== tv.sel) tv.load(tv.sel, true);
}

export function openVideoOptions() {
  const body = el(`<div class="op op--video"><div class="op__rows"></div></div>`);
  const rows = body.querySelector(".op__rows")!;
  const v = tv.video();
  const vol = slider({ label: "Volume", min: 0, max: 100, step: 5, value: Math.round(v.volume * 100), text: (x) => `${x}%`, onInput: (x) => ((v.volume = x / 100), (v.muted = x === 0)) });
  const row = (label: string, ctl: HTMLElement) => {
    const r = el(`<div class="op__row"><span>${label}</span></div>`);
    r.append(ctl);
    rows.append(r);
  };
  row("Volume", vol.el);
  row("Loop video", toggle("Loop", tv.loop, (on) => tv.setLoop(on)));
  row("Play next when done", toggle("Auto next", tv.autoNext, (on) => tv.setAutoNext(on)));
  row("Fill the screen", toggle("Fill", tv.fill ?? (compact() && innerHeight > innerWidth), (on) => tv.setFill(on)));
  openWindow({ id: "vopt", title: "Video Options", theme: "video", head: "video", body, width: 300 });
}

// ================================================================== PLAYLIST EDITOR

export function openPlaylist() {
  const fns: (() => void)[] = [];
  const body = el(`<div class="apl">
    <ol class="apl__rows" role="listbox" aria-multiselectable="true" tabindex="0" aria-label="Playlist"></ol>
    <div class="apl__vis" aria-hidden="true"><canvas></canvas><p class="apl__idle">PRESS PLAY</p></div>
    <a class="apl__am" target="_blank" rel="noopener" hidden><img src="brand/apple-music-badge.svg" alt="Listen on Apple Music" width="141" height="41"><span>Previews provided courtesy of iTunes</span></a>
    <div class="apl__bar">
      <span class="apl__menus">
        <button type="button" class="abtn" data-m="add" aria-haspopup="menu">ADD</button><button type="button" class="abtn" data-m="rem" aria-haspopup="menu">REM</button><button type="button" class="abtn" data-m="sel" aria-haspopup="menu">SEL</button><button type="button" class="abtn" data-m="misc" aria-haspopup="menu">MISC</button>
      </span>
      <span class="apl__info">
        <time class="apl__t">0:00/0:00</time>
        <span class="apl__ctl"><button type="button" data-a="prev" aria-label="Previous">${ICON.prev}</button><button type="button" data-a="play" aria-label="Play">${ICON.play}</button><button type="button" data-a="pause" aria-label="Pause">${ICON.pause}</button><button type="button" data-a="stop" aria-label="Stop">${ICON.stop}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></span>
      </span>
      <button type="button" class="abtn apl__opts" data-m="opts" aria-haspopup="menu">LIST OPTS</button>
    </div>
  </div>`);
  const rows = body.querySelector<HTMLOListElement>(".apl__rows")!;
  const t = body.querySelector<HTMLElement>(".apl__t")!;
  const selected = new Set<number>([radio.index]);
  let cursor = radio.index;
  let anchor = radio.index;
  let drawn = "";
  const paint = () => {
    const key = radio.queue.join();
    if (key !== drawn) {
      drawn = key;
      rows.innerHTML = radio.queue.length
        ? radio.queue
            .map((i, k) => `<li role="option" id="apl-${i}" data-i="${i}"><b>${k + 1}.</b><span>${esc(TRACKS[i].artist)} - ${esc(TRACKS[i].title)}</span><time>${clock(radio.length(i), false)}</time></li>`)
            .join("")
        : `<li class="apl__empty">Playlist is empty. ADD brings the tracks back.</li>`;
    }
    rows.querySelectorAll<HTMLElement>("li[data-i]").forEach((li) => {
      const i = Number(li.dataset.i);
      li.classList.toggle("cur", i === radio.index);
      li.classList.toggle("sel", selected.has(i));
      li.classList.toggle("cursor", i === cursor);
      li.setAttribute("aria-selected", String(selected.has(i)));
    });
    rows.setAttribute("aria-activedescendant", radio.queue.includes(cursor) ? `apl-${cursor}` : "");
    body.classList.toggle("is-on", radio.playing);
  };
  paint();
  fns.push(radio.on(paint));

  const pick = (i: number, e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) => {
    if (e.shiftKey) {
      const a = radio.queue.indexOf(anchor), b = radio.queue.indexOf(i);
      selected.clear();
      for (let k = Math.min(a, b); k <= Math.max(a, b); k++) if (k >= 0) selected.add(radio.queue[k]);
    } else if (e.ctrlKey || e.metaKey) {
      selected.has(i) ? selected.delete(i) : selected.add(i);
      anchor = i;
    } else {
      selected.clear();
      selected.add(i);
      anchor = i;
    }
    cursor = i;
    paint();
  };
  rows.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
    if (!li) return;
    const i = Number(li.dataset.i);
    // touch: a tap plays; mouse: click selects (shift / ctrl extend), double-click plays
    if ((e as PointerEvent).pointerType && (e as PointerEvent).pointerType !== "mouse") {
      pick(i, { shiftKey: false, ctrlKey: false, metaKey: false });
      radio.select(i, true);
      return;
    }
    pick(i, e);
  });
  rows.addEventListener("dblclick", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
    if (li) radio.select(Number(li.dataset.i), true);
  });
  rows.addEventListener("keydown", (e) => {
    const q = radio.queue;
    const at = Math.max(0, q.indexOf(cursor));
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const nx = q[Math.max(0, Math.min(q.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))];
      if (nx !== undefined) pick(nx, { shiftKey: e.shiftKey, ctrlKey: false, metaKey: false });
      rows.querySelector(`[data-i="${cursor}"]`)?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && q.length) radio.select(cursor, true);
    if (e.key === "Delete" || e.key === "Backspace") (e.preventDefault(), removeSel());
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") (e.preventDefault(), selectAll());
  });

  const all = () => TRACKS.map((_, i) => i);
  const selectAll = () => (radio.queue.forEach((i) => selected.add(i)), paint());
  const removeSel = () => radio.setQueue(radio.queue.filter((i) => !selected.has(i)));
  const menus: Record<string, () => MenuItem[]> = {
    add: () => {
      const missing = all().filter((i) => !radio.queue.includes(i));
      return [
        { label: "Add all tracks", act: () => radio.setQueue([...radio.queue, ...missing]), disabled: !missing.length },
        ...missing.map((i) => ({ label: `Add "${TRACKS[i].title}"`, act: () => radio.setQueue([...radio.queue, i]) })),
      ];
    },
    rem: () => [
      { label: "Remove selected", act: removeSel, disabled: !selected.size },
      { label: "Crop (keep selected)", act: () => radio.setQueue(radio.queue.filter((i) => selected.has(i))), disabled: !selected.size },
      { label: "Clear playlist", act: () => radio.setQueue([]) },
    ],
    sel: () => [
      { label: "Select all", act: selectAll },
      { label: "Select none", act: () => (selected.clear(), paint()) },
      { label: "Invert selection", act: () => (radio.queue.forEach((i) => (selected.has(i) ? selected.delete(i) : selected.add(i))), paint()) },
    ],
    misc: () => [
      { label: "Sort by title", act: () => radio.setQueue([...radio.queue].sort((a, b) => TRACKS[a].title.localeCompare(TRACKS[b].title))) },
      { label: "Reverse list", act: () => radio.setQueue([...radio.queue].reverse()) },
      { label: "Randomize list", act: () => radio.setQueue([...radio.queue].sort(() => Math.random() - 0.5)) },
    ],
    opts: () => [
      { label: "Reset playlist", act: () => radio.setQueue(all()) },
      "-",
      { label: "Repeat", act: () => radio.setRepeat(!radio.repeat), checked: radio.repeat },
      { label: "Shuffle", act: () => radio.setShuffle(!radio.shuffle), checked: radio.shuffle },
    ],
  };
  body.querySelector(".apl__bar")!.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.m) popMenu(b, menus[b.dataset.m](), `${b.textContent} menu`);
    const a = b.dataset.a;
    if (a === "play") radio.play();
    if (a === "pause") radio.pause();
    if (a === "stop") radio.stop();
    if (a === "prev") radio.prev();
    if (a === "next") radio.next();
  });
  const iv = window.setInterval(() => {
    const s = `${clock(radio.time, false)}/${clock(radio.total, false)}`;
    if (t.textContent !== s) t.textContent = s;
  }, 200);
  fns.push(() => clearInterval(iv));
  // phones: the room the list doesn't need shows the classic analyzer (hidden on desktop, where Visuals is its own window)
  const vis = body.querySelector<HTMLElement>(".apl__vis")!;
  const vc = vis.querySelector("canvas")!;
  const vg = vc.getContext("2d", { alpha: false })!;
  const idle = vis.querySelector<HTMLElement>(".apl__idle")!;
  let vraf = 0;
  const vframe = () => {
    vraf = requestAnimationFrame(vframe);
    if (document.hidden || !vis.offsetParent) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(vc.clientWidth * dpr), H = Math.round(vc.clientHeight * dpr);
    if (W < 40 || H < 40) return;
    if (vc.width !== W || vc.height !== H) ((vc.width = W), (vc.height = H));
    classic(vg, W, H, dpr, radio.playing);
  };
  vraf = requestAnimationFrame(vframe);
  const idleSync = () => (idle.hidden = radio.playing);
  idleSync();
  // Apple's terms for previews: a badge linking straight to the track, and the iTunes credit
  const am = body.querySelector<HTMLAnchorElement>(".apl__am")!;
  const amSync = () => {
    const tr = radio.track;
    am.hidden = !tr.preview || !tr.link;
    if (tr.link && am.href !== tr.link) am.href = tr.link;
    am.setAttribute("aria-label", `Listen to ${tr.title} on Apple Music`);
  };
  amSync();
  fns.push(radio.on(idleSync), radio.on(amSync), () => cancelAnimationFrame(vraf));
  openWindow({ id: "playlist", title: "WLZR.TV PLAYLIST", theme: "music", head: "music", body, width: WIN_W.music(), resizable: true, minH: 160, tabs: MUSIC_TABS(), shade: musicShade(fns) });
  lifetime("playlist", body, fns);
}

// ================================================================== EQUALIZER

/** Magnitude (dB) of the 10-band chain at frequency f, RBJ biquads, same settings as radio.ts. */
function eqResponse(f: number, gains: number[], pre: number) {
  const fs = 48000;
  let db = pre;
  EQ_BANDS.forEach((f0, i) => {
    const g = gains[i];
    if (!g) return;
    const A = Math.pow(10, g / 40);
    const w0 = (2 * Math.PI * f0) / fs;
    const cs = Math.cos(w0), sn = Math.sin(w0);
    let b0, b1, b2, a0, a1, a2;
    if (i === 0 || i === EQ_BANDS.length - 1) {
      const alpha = (sn / 2) * Math.sqrt((A + 1 / A) * (1 / EQ_Q - 1) + 2);
      const s2 = 2 * Math.sqrt(A) * alpha;
      if (i === 0) {
        b0 = A * (A + 1 - (A - 1) * cs + s2); b1 = 2 * A * (A - 1 - (A + 1) * cs); b2 = A * (A + 1 - (A - 1) * cs - s2);
        a0 = A + 1 + (A - 1) * cs + s2; a1 = -2 * (A - 1 + (A + 1) * cs); a2 = A + 1 + (A - 1) * cs - s2;
      } else {
        b0 = A * (A + 1 + (A - 1) * cs + s2); b1 = -2 * A * (A - 1 + (A + 1) * cs); b2 = A * (A + 1 + (A - 1) * cs - s2);
        a0 = A + 1 - (A - 1) * cs + s2; a1 = 2 * (A - 1 - (A + 1) * cs); a2 = A + 1 - (A - 1) * cs - s2;
      }
    } else {
      const alpha = sn / (2 * EQ_Q);
      b0 = 1 + alpha * A; b1 = -2 * cs; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * cs; a2 = 1 - alpha / A;
    }
    const w = (2 * Math.PI * f) / fs;
    const c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2b = Math.sin(2 * w);
    const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2b);
    const dr = a0 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2b);
    db += 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di));
  });
  return db;
}

export function openEq() {
  const fns: (() => void)[] = [];
  const body = el(`<div class="aeq">
    <div class="aeq__top">
      <button type="button" class="aeq__tg" data-a="on" aria-pressed="true"><i aria-hidden="true"></i>ON</button>
      <button type="button" class="aeq__tg" data-a="auto" aria-pressed="false"><i aria-hidden="true"></i>AUTO</button>
      <canvas class="aeq__curve" aria-label="Equalizer curve"></canvas>
      <button type="button" class="abtn aeq__presets" data-a="presets" aria-haspopup="menu">PRESETS</button>
    </div>
    <div class="aeq__deck">
      <div class="aeq__col aeq__col--pre"></div>
      <div class="aeq__scale" aria-hidden="true"><span>+12db</span><span>+0db</span><span>-12db</span></div>
      <div class="aeq__bands"></div>
    </div>
  </div>`);
  const bandsBox = body.querySelector(".aeq__bands")!;
  const preBox = body.querySelector(".aeq__col--pre")!;
  const cv = body.querySelector<HTMLCanvasElement>(".aeq__curve")!;
  const color = (v: number) => levelColor(v);
  const pre = slider({ label: "Preamp", min: -12, max: 12, step: 0.5, value: radio.preamp, vertical: true, text: (x) => `${x} dB`, color, onInput: (x) => radio.setPreamp(x) });
  preBox.append(pre.el, el(`<span class="aeq__lab">PREAMP</span>`));
  const bands = EQ_BANDS.map((_, i) => {
    const s = slider({ label: `${EQ_LABELS[i]} hertz`, min: -12, max: 12, step: 0.5, value: radio.eq[i], vertical: true, text: (x) => `${x} dB`, color, onInput: (x) => radio.setEq(i, x) });
    const col = el(`<div class="aeq__col"></div>`);
    col.append(s.el, el(`<span class="aeq__lab">${EQ_LABELS[i]}</span>`));
    bandsBox.append(col);
    return s;
  });
  body.querySelector(".aeq__top")!.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.a === "on") radio.setEqOn(!radio.eqOn);
    if (b.dataset.a === "auto") radio.setAutoEq(!radio.autoEq);
    if (b.dataset.a === "presets") {
      popMenu(
        b,
        [
          { label: "Reset to flat", act: () => radio.applyPreset("Flat") },
          "-",
          ...Object.keys(EQ_PRESETS).map((name) => ({ label: name, act: () => radio.applyPreset(name), checked: radio.preset === name })),
        ],
        "Presets",
      );
    }
  });
  const draw = () => {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) ((cv.width = W), (cv.height = H));
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(90,140,90,.25)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, H / 2);
    g.lineTo(W, H / 2);
    g.stroke();
    const gains = radio.eqOn ? radio.eq : radio.eq.map(() => 0);
    // the curve, coloured by height like the classic display
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#ff3a1e");
    grad.addColorStop(0.5, "#e8e020");
    grad.addColorStop(1, "#2bd61a");
    g.beginPath();
    for (let x = 0; x <= W; x += dpr) {
      const f = 30 * Math.pow(18000 / 30, x / W);
      const db = Math.max(-14, Math.min(14, eqResponse(f, gains, 0)));
      const y = H / 2 - (db / 14) * (H / 2 - dpr);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = radio.eqOn ? grad : "rgba(120,120,120,.6)";
    g.lineWidth = 1.4 * dpr;
    g.stroke();
    // preamp line
    const py = H / 2 - (radio.preamp / 14) * (H / 2 - dpr);
    g.strokeStyle = "rgba(200,200,200,.35)";
    g.setLineDash([2 * dpr, 2 * dpr]);
    g.beginPath();
    g.moveTo(0, py);
    g.lineTo(W, py);
    g.stroke();
    g.setLineDash([]);
  };
  const paint = () => {
    bands.forEach((b, i) => b.set(radio.eq[i]));
    pre.set(radio.preamp);
    body.classList.toggle("is-off", !radio.eqOn);
    body.querySelector('[data-a="on"]')!.setAttribute("aria-pressed", String(radio.eqOn));
    body.querySelector('[data-a="auto"]')!.setAttribute("aria-pressed", String(radio.autoEq));
    draw();
  };
  fns.push(radio.on(paint));
  openWindow({ id: "eq", title: "WLZR.TV EQUALIZER", theme: "music", head: "music", body, width: 420, tabs: MUSIC_TABS(), onResize: draw, shade: musicShade(fns) });
  paint();
  requestAnimationFrame(draw);
  lifetime("eq", body, fns);
}

// ================================================================== VISUALS

type Mode = "classic" | "spectrum" | "scope" | "lazer";
let visMode: Mode = "classic";

/** The classic analyzer: 19 wide bars, green at the bottom through yellow to red, with falling peak dots. */
const classicBins = new Uint8Array(1024);
const classicPeaks = new Float32Array(19);
const classicFall = new Float32Array(19);
function classic(g: CanvasRenderingContext2D, W: number, H: number, dpr: number, on: boolean) {
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  // the dotted grid of the classic display
  g.fillStyle = "rgba(60,70,60,.35)";
  const step = 4 * dpr;
  for (let y = step; y < H; y += step) for (let x = step; x < W; x += step * 2) g.fillRect(x, y, dpr, dpr);
  radio.spectrum(classicBins);
  const n = 19, gap = Math.max(1, Math.round(W / n / 8));
  const bw = W / n;
  const nyq = (radio.ctx?.sampleRate ?? 48000) / 2;
  const grad = g.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, "#139a1a");
  grad.addColorStop(0.35, "#3cd320");
  grad.addColorStop(0.58, "#d8d81c");
  grad.addColorStop(0.78, "#e88a12");
  grad.addColorStop(1, "#e2241a");
  const pad = 3 * dpr;
  for (let i = 0; i < n; i++) {
    const f0 = 45 * Math.pow(14000 / 45, i / n), f1 = 45 * Math.pow(14000 / 45, (i + 1) / n);
    const a = Math.floor((f0 / nyq) * classicBins.length), b = Math.max(a + 1, Math.floor((f1 / nyq) * classicBins.length));
    let m = 0;
    for (let j = a; j < b && j < classicBins.length; j++) m = Math.max(m, classicBins[j]);
    const v = Math.max(0, Math.min(1, ((m / 255 - 0.18) / 0.78) * (0.9 + (0.6 * i) / n)));
    const h = v * (H - 2 * pad);
    const x = Math.round(i * bw + gap / 2);
    const w = Math.round(bw - gap);
    g.fillStyle = grad;
    g.fillRect(x, H - pad - h, w, h);
    // peak dots fall with gravity
    if (h >= classicPeaks[i]) {
      classicPeaks[i] = h;
      classicFall[i] = 0;
    } else {
      classicFall[i] += 0.09 * dpr;
      classicPeaks[i] = Math.max(0, classicPeaks[i] - classicFall[i]);
    }
    if (on && classicPeaks[i] > 1) {
      g.fillStyle = "#c8c8c8";
      g.fillRect(x, H - pad - classicPeaks[i] - 2 * dpr, w, 2 * dpr);
    }
  }
}

export function openVisuals() {
  const body = el(`<div class="vz">
    <div class="vz__stage"><canvas></canvas><p class="vz__idle">PRESS PLAY</p></div>
    <div class="vz__bar" role="toolbar" aria-label="Visualizer">
      <button type="button" data-m="classic">CLASSIC</button><button type="button" data-m="spectrum">SPECTRUM</button><button type="button" data-m="scope">SCOPE</button><button type="button" data-m="lazer">LAZER</button>
      <button type="button" data-a="play" class="vz__play" aria-label="Play">${ICON.play}</button>
      <button type="button" data-a="fs" class="vz__fs" aria-label="Full screen">FULL SCREEN</button>
    </div>
  </div>`);
  const stage = body.querySelector<HTMLElement>(".vz__stage")!;
  const cv = body.querySelector("canvas")!;
  const idle = body.querySelector<HTMLElement>(".vz__idle")!;
  const g = cv.getContext("2d", { alpha: false })!;
  const paintBar = () => {
    body.querySelectorAll<HTMLElement>("[data-m]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === visMode)));
    const p = body.querySelector<HTMLElement>('[data-a="play"]')!;
    p.innerHTML = radio.playing ? ICON.pause : ICON.play;
    p.setAttribute("aria-label", radio.playing ? "Pause" : "Play");
    idle.hidden = radio.playing;
  };
  paintBar();
  const off = radio.on(paintBar);
  const fns: (() => void)[] = [];
  body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.m) {
      visMode = b.dataset.m as Mode;
      paintBar();
    }
    if (b.dataset.a === "play") radio.toggle();
    if (b.dataset.a === "fs") {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void stage.requestFullscreen?.().catch(() => {});
    }
  });
  stage.addEventListener("dblclick", () => (document.fullscreenElement ? void document.exitFullscreen() : void stage.requestFullscreen?.().catch(() => {})));

  const spec = new Uint8Array(1024);
  const wave = new Float32Array(2048);
  const peaks = new Float32Array(64);
  let raf = 0;
  let alive = true;
  let hue = 0;
  const frame = (t: number) => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(stage.clientWidth * dpr), H = Math.round(stage.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) ((cv.width = W), (cv.height = H));
    const on = radio.playing;
    if (visMode === "classic") {
      classic(g, W, H, dpr, on);
    } else if (visMode === "spectrum") {
      g.fillStyle = "#050203";
      g.fillRect(0, 0, W, H);
      radio.spectrum(spec);
      const n = 48;
      const bw = W / n;
      const nyq = (radio.ctx?.sampleRate ?? 48000) / 2;
      for (let i = 0; i < n; i++) {
        const f0 = 40 * Math.pow(16000 / 40, i / n), f1 = 40 * Math.pow(16000 / 40, (i + 1) / n);
        const a = Math.floor((f0 / nyq) * spec.length), b = Math.max(a + 1, Math.floor((f1 / nyq) * spec.length));
        let m = 0;
        for (let j = a; j < b && j < spec.length; j++) m = Math.max(m, spec[j]);
        const v = Math.max(0, Math.min(1, ((m / 255 - 0.2) / 0.75) * (0.85 + (0.7 * i) / n)));
        peaks[i] = Math.max(v, peaks[i] - 0.008);
        const segs = 28;
        const sh = (H - 12 * dpr) / segs;
        const lit = Math.round(v * segs);
        for (let s = 0; s < segs; s++) {
          const y = H - 6 * dpr - (s + 1) * sh;
          const hot = s / segs;
          g.fillStyle = s < lit ? (hot > 0.82 ? "#fff0b0" : hot > 0.6 ? "#ffb020" : hot > 0.35 ? "#ff5a1e" : "#ff2418") : "rgba(255,36,24,.07)";
          g.fillRect(i * bw + bw * 0.12, y + sh * 0.18, bw * 0.76, sh * 0.64);
        }
        if (on) {
          g.fillStyle = "#ffffff";
          g.fillRect(i * bw + bw * 0.12, H - 6 * dpr - (Math.round(peaks[i] * segs) + 1) * sh + sh * 0.18, bw * 0.76, sh * 0.3);
        }
      }
    } else if (visMode === "scope") {
      g.fillStyle = "rgba(4,2,3,.34)";
      g.fillRect(0, 0, W, H);
      radio.waveform(wave);
      g.lineWidth = 2.2 * dpr;
      g.strokeStyle = "#33ff2a";
      g.shadowColor = "#33ff2a";
      g.shadowBlur = 14 * dpr;
      g.beginPath();
      const step = wave.length / W;
      for (let x = 0; x < W; x++) {
        const y = H / 2 + wave[Math.floor(x * step)] * H * 0.42;
        if (x) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(51,255,42,.12)";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, H / 2);
      g.lineTo(W, H / 2);
      g.stroke();
    } else {
      // LAZER: radial beams from the centre, length by band, rotating with the beat
      g.fillStyle = "rgba(3,1,8,.28)";
      g.fillRect(0, 0, W, H);
      radio.spectrum(spec);
      let bass = 0;
      for (let j = 2; j < 12; j++) bass += spec[j];
      bass /= 10 * 255;
      hue = (hue + 0.4 + bass * 3) % 360;
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.48;
      const n = 72;
      g.save();
      g.translate(cx, cy);
      g.rotate(t / 4000);
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < n; i++) {
        const v = spec[Math.floor((i % (n / 2)) * 6) + 2] / 255;
        const len = R * (0.15 + v * 0.95);
        const ang = (i / n) * Math.PI * 2;
        g.strokeStyle = `hsla(${(hue + i * 5) % 360},100%,${45 + v * 30}%,${0.25 + v * 0.75})`;
        g.lineWidth = (1 + v * 4) * dpr;
        g.beginPath();
        g.moveTo(Math.cos(ang) * R * 0.08, Math.sin(ang) * R * 0.08);
        g.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
        g.stroke();
      }
      g.fillStyle = `hsla(${hue},100%,60%,${0.2 + bass * 0.8})`;
      g.beginPath();
      g.arc(0, 0, R * (0.06 + bass * 0.12), 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.globalCompositeOperation = "source-over";
    }
  };
  raf = requestAnimationFrame(frame);
  openWindow({
    id: "visuals",
    title: "WLZR.TV VISUALS",
    shade: musicShade(fns),
    theme: "music",
    head: "music",
    body,
    width: Math.round(Math.min(520, Math.max(380, innerWidth * 0.3))),
    resizable: true,
    fullscreen: () => stage,
    minH: 200,
    tabs: MUSIC_TABS(),
  });
  lifetime("visuals", body, [off, () => ((alive = false), cancelAnimationFrame(raf)), ...fns]);
}

// ================================================================== OPTIONS

export function openOptions() {
  const body = el(`<div class="op op--music"><div class="op__rows"></div>
    <p class="op__keys"><kbd>Z</kbd> prev <kbd>X</kbd> play <kbd>C</kbd> pause <kbd>V</kbd> stop <kbd>B</kbd> next <kbd>J</kbd> jump to file <kbd>&uarr;&darr;</kbd> volume <kbd>&larr;&rarr;</kbd> seek 5 s</p></div>`);
  const rows = body.querySelector(".op__rows")!;
  const row = (label: string, ctl: HTMLElement) => {
    const r = el(`<div class="op__row"><span>${label}</span></div>`);
    r.append(ctl);
    rows.append(r);
  };
  const vol = slider({ label: "Volume", min: 0, max: 100, step: 1, value: Math.round(radio.volume * 100), text: (x) => `${x}%`, onInput: (x) => radio.setVolume(x / 100) });
  const bal = slider({ label: "Balance", min: -100, max: 100, step: 5, value: Math.round(radio.balance * 100), cls: "sl--mid", text: (x) => (x === 0 ? "centre" : x < 0 ? `${-x}% left` : `${x}% right`), onInput: (x) => radio.setBalance(x / 100) });
  row("Volume", vol.el);
  row("Balance", bal.el);
  row("Repeat playlist", toggle("Repeat", radio.repeat, (on) => radio.setRepeat(on)));
  row("Shuffle", toggle("Shuffle", radio.shuffle, (on) => radio.setShuffle(on)));
  row("Crossfade tracks", toggle("Crossfade", radio.crossfade, (on) => radio.setCrossfade(on)));
  row("Equalizer", toggle("EQ on", radio.eqOn, (on) => radio.setEqOn(on)));
  const paint = () => {
    vol.set(Math.round(radio.volume * 100));
    bal.set(Math.round(radio.balance * 100));
    const tgs = rows.querySelectorAll<HTMLElement>(".tg");
    [radio.repeat, radio.shuffle, radio.crossfade, radio.eqOn].forEach((v, i) => tgs[i]?.setAttribute("aria-pressed", String(v)));
  };
  const off = radio.on(paint);
  const fns: (() => void)[] = [off];
  openWindow({ id: "options", title: "WLZR.TV OPTIONS", theme: "music", head: "music", body, width: 320, tabs: MUSIC_TABS(), shade: musicShade(fns) });
  lifetime("options", body, fns);
}

// ================================================================== JUMP TO FILE (J)

/** Type to filter, Up / Down to choose, Enter plays. kind: the music playlist or the video list. */
export function openJump(kind: "music" | "video") {
  const items =
    kind === "music"
      ? radio.queue.map((i, k) => ({ id: i, text: `${k + 1}. ${TRACKS[i].artist} - ${TRACKS[i].title}`, time: clock(radio.length(i), false) }))
      : VIDEOS.map((v, i) => ({ id: i, text: `${i + 1}. ${v.title}`, time: v.seconds ? clock(v.seconds, false) : "" }));
  const body = el(`<div class="jmp">
    <label class="jmp__q"><span>Search for:</span><input type="text" autocomplete="off" spellcheck="false" aria-controls="jmp-list" aria-label="Search for"></label>
    <ol class="jmp__list" id="jmp-list" role="listbox" aria-label="${kind === "music" ? "Tracks" : "Videos"}"></ol>
    <div class="jmp__btns"><button type="button" class="abtn" data-a="go">${kind === "music" ? "Play" : "Play video"}</button><button type="button" class="abtn" data-a="close">Close</button></div>
  </div>`);
  const input = body.querySelector("input")!;
  const list = body.querySelector<HTMLOListElement>(".jmp__list")!;
  let shown = items;
  let at = 0;
  const paint = () => {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((x) => !q || q.split(/\s+/).every((w) => x.text.toLowerCase().includes(w)));
    at = Math.min(at, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length
      ? shown.map((x, k) => `<li role="option" id="jmp-${k}" data-k="${k}" aria-selected="${k === at}" class="${k === at ? "sel" : ""}"><span>${esc(x.text)}</span><time>${x.time}</time></li>`).join("")
      : `<li class="jmp__none">No match</li>`;
    input.setAttribute("aria-activedescendant", shown.length ? `jmp-${at}` : "");
    list.querySelector("li.sel")?.scrollIntoView({ block: "nearest" });
  };
  const go = () => {
    const x = shown[at];
    if (!x) return;
    if (kind === "music") radio.select(x.id, true);
    else {
      tv.load(x.id, true);
      openVideo(false);
    }
    closeJump();
  };
  const closeJump = () => closeWindow("jump");
  input.addEventListener("input", () => ((at = 0), paint()));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") (e.preventDefault(), (at = Math.min(shown.length - 1, at + 1)), paint());
    if (e.key === "ArrowUp") (e.preventDefault(), (at = Math.max(0, at - 1)), paint());
    if (e.key === "Enter") (e.preventDefault(), go());
  });
  list.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("[data-k]");
    if (!li) return;
    at = Number(li.dataset.k);
    paint();
  });
  list.addEventListener("dblclick", (e) => (e.target as HTMLElement).closest("[data-k]") && go());
  body.querySelector(".jmp__btns")!.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.a;
    if (a === "go") go();
    if (a === "close") closeJump();
  });
  paint();
  openWindow({ id: "jump", title: kind === "music" ? "WLZR.TV JUMP TO FILE" : "Jump to video", theme: kind === "music" ? "music" : "video", head: kind, body, width: 340 });
  requestAnimationFrame(() => input.focus({ preventScroll: true }));
}

// ================================================================== PRODUCT (deck p6)

function shopLink(p: Product | null) {
  return p?.url || STORE_URL;
}

const q = (b: HTMLElement) => Number(b.dataset.i);

export function openMerch() {
  const body = el(`<div class="mw">
    <div class="mw__tabs" role="tablist" aria-label="What are you looking for?">${CATS.map(
      (c) => `<button type="button" role="tab" data-cat="${esc(c)}"><span>${esc(c)}</span><b>${productsIn(c).length}</b></button>`,
    ).join("")}</div>
    <div class="mw__scroll" tabindex="0" aria-label="Product">
      <figure class="mw__shot"><span class="mw__stage"></span>
        <button type="button" class="mw__nav mw__nav--l" data-d="-1" aria-label="Previous product">${ICON.chevL}</button>
        <button type="button" class="mw__nav mw__nav--r" data-d="1" aria-label="Next product">${ICON.chevR}</button>
      </figure>
      <ul class="mw__strip" aria-label="Everything in this category"></ul>
      <div class="mw__info">
        <p class="mw__cat"><span></span><b class="mw__count"></b></p>
        <h2 class="mw__title"></h2>
        <p class="mw__price"></p>
        <p class="mw__detail"></p>
      </div>
    </div>
    <div class="mw__bar">
      <div class="mw__sizes" role="radiogroup" aria-label="Size"></div>
      <div class="mw__buy"></div>
    </div>
  </div>`);
  const $ = <T extends HTMLElement>(s: string) => body.querySelector<T>(s)!;
  const stage = $(".mw__stage");
  let shown = "";
  const paint = () => {
    const p = merch.product();
    const list = merch.list();
    body.classList.toggle("is-empty", !p);
    body.classList.toggle("is-single", list.length <= 1);
    $(".mw__cat span").textContent = merch.cat;
    $(".mw__count").textContent = list.length ? `${pad2((merch.i % list.length) + 1)}/${pad2(list.length)}` : "";
    $(".mw__title").textContent = p ? p.title : `${merch.cat}`;
    $(".mw__detail").textContent = p ? p.detail : PRODUCTS.length ? `New ${merch.cat.toLowerCase()} are on the way. Pick another tab above, or a category in the goggles.` : "The collection drops soon.";
    const price = $<HTMLElement>(".mw__price");
    price.hidden = p?.price == null;
    price.textContent = p?.price != null ? `$${p.price % 1 ? p.price.toFixed(2) : p.price} USD` : "";
    const key = p?.slug ?? `none-${merch.cat}`;
    if (key !== shown) {
      shown = key;
      const slide = document.createElement("span");
      slide.className = "mw__slide";
      slide.innerHTML = p
        ? `<img src="${p.image}" alt="${esc(p.title)}" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'mw__ghost'}))">`
        : `<i class="mw__ghost"></i>`;
      stage.append(slide);
      const all = stage.querySelectorAll(".mw__slide");
      if (all.length > 1) {
        all[0].classList.add("out");
        setTimeout(() => all[0].remove(), 380);
      }
    }
    const sizes = $(".mw__sizes");
    sizes.hidden = !p?.sizes;
    sizes.innerHTML = p?.sizes
      ? `<span class="mw__lab">SIZE</span>${p.sizes.map((s) => `<button type="button" role="radio" aria-checked="${merch.size === s}" data-size="${s}">${s}</button>`).join("")}`
      : "";
    const href = shopLink(p);
    const need = p?.sizes && !merch.size;
    $(".mw__buy").innerHTML = !p
      ? ""
      : href
        ? `<a class="mw__shop${need ? " is-wait" : ""}" href="${href}" target="_blank" rel="noopener">Shop${merch.size ? ` / ${merch.size}` : ""}</a><span class="mw__note">Opens the Pleasure portal</span>`
        : `<button type="button" class="mw__shop is-off" aria-disabled="true">Shop</button><span class="mw__note">The Pleasure portal opens soon.</span>`;
    const strip = $(".mw__strip");
    const stripKey = `${merch.cat}:${list.length}`;
    if (strip.dataset.key !== stripKey) {
      strip.dataset.key = stripKey;
      strip.innerHTML = list
        .map((q, i) => `<li><button type="button" data-i="${i}" aria-label="${esc(q.title)}"><img src="${q.thumb}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></button></li>`)
        .join("");
      strip.scrollLeft = 0;
    }
    strip.querySelectorAll<HTMLElement>("[data-i]").forEach((b) => {
      const on = q(b) === (merch.i % Math.max(1, list.length));
      b.classList.toggle("on", on);
      b.setAttribute("aria-current", String(on));
      if (on) {
        // keep the chosen thumbnail in view without moving the page
        const l = b.offsetLeft, r = l + b.offsetWidth;
        if (l < strip.scrollLeft) strip.scrollLeft = l - 6;
        else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth + 6;
      }
    });
    body.querySelectorAll<HTMLElement>("[data-cat]").forEach((t) => {
      const on = t.dataset.cat === merch.cat;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
  };
  paint();
  const off = merch.on(paint);
  body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.d) merch.step(Number(b.dataset.d));
    if (b.dataset.size) merch.setSize(merch.size === b.dataset.size ? null : b.dataset.size);
    if (b.dataset.i) merch.set(Number(b.dataset.i));
    if (b.dataset.cat) merch.setCat(b.dataset.cat as Category);
  });
  body.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    // the category tabs: arrows move between them (and pick), like any tab strip
    if (t.closest(".mw__tabs")) {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      merch.stepCat(d);
      body.querySelector<HTMLElement>(".mw__tabs .on")?.focus();
      return;
    }
    if (t.closest("button, a")) return;
    if (e.key === "ArrowRight") merch.step(1);
    if (e.key === "ArrowLeft") merch.step(-1);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") (e.preventDefault(), merch.stepCat(e.key === "ArrowDown" ? 1 : -1));
  });
  let sx = 0, sy = 0;
  const shot = $(".mw__shot");
  shot.addEventListener("pointerdown", (e) => ((sx = e.clientX), (sy = e.clientY)));
  shot.addEventListener("pointerup", (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - sy) * 1.4) merch.step(dx < 0 ? 1 : -1);
  });
  openWindow({ id: "merch", title: `Merch / ${merch.cat}`, theme: "merch", head: "merch", body, width: WIN_W.merch() });
  const offTitle = merch.on(() => {
    const w = windowEl("merch");
    if (w) w.querySelector(".win__title")!.textContent = `Merch / ${merch.cat}`;
  });
  lifetime("merch", body, [off, offTitle]);
}

// ================================================================== TOUR

export function openTour(focus?: "tickets") {
  const body = el(`<div class="tw">
    <section class="tw__card" aria-live="polite">
      <p class="tw__date"><b class="tw__md"></b><span class="tw__yr"></span></p>
      <h2 class="tw__city"></h2>
      <p class="tw__venue"></p>
      <div class="tw__acts"></div>
    </section>
    <ol class="tw__list" aria-label="All dates">${SHOWS.map(
      (s, i) => `<li><button type="button" data-row="${i}"><span class="tw__d">${esc(s.date)}</span><span class="tw__w"><b>${esc(s.city)}</b><span>${esc(s.venue)}</span></span></button></li>`,
    ).join("")}</ol>
  </div>`);
  const $ = <T extends HTMLElement>(s: string) => body.querySelector<T>(s)!;
  const paint = () => {
    const s = SHOWS[tour.row];
    const [md, yr] = s.date.split(", ");
    $(".tw__md").textContent = md.replace(".", "");
    $(".tw__yr").textContent = yr ?? "";
    $(".tw__city").textContent = s.city;
    $(".tw__venue").textContent = s.venue;
    const merchHref = s.merch || STORE_URL;
    $(".tw__acts").innerHTML = `${
      s.tickets
        ? `<a class="tw__btn tw__btn--tix" href="${s.tickets}" target="_blank" rel="noopener">Tickets</a>`
        : `<button type="button" class="tw__btn tw__btn--tix is-off" aria-disabled="true" aria-describedby="tw-tix-note">Tickets</button>`
    }${
      merchHref
        ? `<a class="tw__btn" href="${merchHref}" target="_blank" rel="noopener">Add-on merch</a>`
        : `<button type="button" class="tw__btn" data-a="merch">Add-on merch</button>`
    }<p class="tw__note" id="tw-tix-note">${esc(s.note ?? (s.tickets ? "" : "Ticket links go live with the on-sale."))}</p>`;
    body.querySelectorAll<HTMLElement>("[data-row]").forEach((b) => {
      const on = Number(b.dataset.row) === tour.row;
      b.parentElement!.classList.toggle("on", on);
      b.setAttribute("aria-current", String(on));
    });
  };
  paint();
  const off = tour.on(paint);
  body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.row) tour.set(Number(b.dataset.row));
    if (b.dataset.a === "merch") openSection("merch");
  });
  openWindow({ id: "tour", title: "Tour", theme: "tour", head: "tour", body, width: WIN_W.tour() });
  lifetime("tour", body, [off]);
  if (focus === "tickets") $(".tw__btn--tix").focus({ preventScroll: true });
}

export const musicWindowsOpen = () => ["playlist", "eq", "visuals", "options"].some(isWindowOpen);
export const isPhone = compact;
