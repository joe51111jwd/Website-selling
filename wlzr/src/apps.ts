// The windows each head drives: Video Player (+ video options), Playlist, Equalizer, Visuals, Options,
// the product window and the tour window. They read and write the same state as the heads' screens.

import { PRODUCTS, RECORD, SHOWS, STORE_URL, TRACKS, type Product } from "./data";
import { EQ_BANDS, EQ_LABELS, EQ_PRESETS, EQ_Q, radio } from "./radio";
import { merch, tour } from "./state";
import { clock, tv, type Shelf } from "./tv";
import { ICON, esc, pad2, scrub } from "./ui";
import { compact, focusWindow, isWindowOpen, onWindow, openWindow, windowEl } from "./win";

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
function slider(opts: { label: string; min: number; max: number; step: number; value: number; vertical?: boolean; cls?: string; text?: (v: number) => string; onInput: (v: number) => void }) {
  const s = el(`<div class="sl${opts.vertical ? " sl--v" : ""} ${opts.cls ?? ""}" role="slider" tabindex="0" aria-label="${opts.label}" aria-orientation="${opts.vertical ? "vertical" : "horizontal"}" aria-valuemin="${opts.min}" aria-valuemax="${opts.max}"><i class="sl__fill"></i><b class="sl__knob"></b></div>`);
  let v = opts.value;
  const paint = () => {
    const f = (v - opts.min) / (opts.max - opts.min);
    s.style.setProperty("--f", String(f));
    s.setAttribute("aria-valuenow", String(v));
    s.setAttribute("aria-valuetext", opts.text ? opts.text(v) : String(v));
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
    <div class="vp__screen"><div class="vp__nosig" hidden><canvas width="96" height="54"></canvas><p><b>NO SIGNAL</b><span></span></p></div><button type="button" class="vp__big" aria-label="Play">${ICON.play}</button></div>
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
        frame.src = `https://www.youtube-nocookie.com/embed/${item.youtube}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;
        screen.append(frame);
      }
      v.hidden = true;
    } else {
      frame?.remove();
      frame = null;
      v.hidden = false;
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
  const yt = (func: string) => frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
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
  lifetime("video", body, [off, () => cancelAnimationFrame(raf), () => cancelAnimationFrame(rafT)]);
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

// ================================================================== PLAYLIST

export function openPlaylist() {
  const body = el(`<div class="pl">
    <div class="pl__head"><b>${esc(RECORD.title.toUpperCase())}</b><span>${esc(RECORD.artist)}</span></div>
    <ol class="pl__rows" role="listbox" tabindex="0" aria-label="Playlist"></ol>
    <div class="pl__foot"><span class="pl__sum"></span><span class="pl__mini">
      <button type="button" data-a="prev" aria-label="Previous">${ICON.prev}</button><button type="button" data-a="play" aria-label="Play">${ICON.play}</button><button type="button" data-a="pause" aria-label="Pause">${ICON.pause}</button><button type="button" data-a="stop" aria-label="Stop">${ICON.stop}</button><button type="button" data-a="next" aria-label="Next">${ICON.next}</button></span><time class="pl__t">0:00</time></div>
  </div>`);
  const rows = body.querySelector<HTMLOListElement>(".pl__rows")!;
  const t = body.querySelector<HTMLElement>(".pl__t")!;
  let sel = radio.index;
  const total = TRACKS.reduce((a, _, i) => a + radio.length(i), 0);
  body.querySelector(".pl__sum")!.textContent = `${TRACKS.length} tracks / ${clock(total, false)}`;
  rows.innerHTML = TRACKS.map(
    (x, i) => `<li role="option" id="pl-row-${i}" data-i="${i}"><b>${i + 1}.</b><span>${esc(x.title)}</span><time>${clock(radio.length(i), false)}</time></li>`,
  ).join("");
  // update in place (re-rendering between the two clicks would swallow the double-click)
  const paint = () => {
    rows.querySelectorAll<HTMLElement>("li").forEach((li, i) => {
      li.classList.toggle("cur", i === radio.index);
      li.classList.toggle("sel", i === sel);
      li.setAttribute("aria-selected", String(i === sel));
    });
    rows.setAttribute("aria-activedescendant", `pl-row-${sel}`);
    body.classList.toggle("is-on", radio.playing);
  };
  paint();
  const off = radio.on(paint);
  rows.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("li");
    if (!li) return;
    sel = Number(li.dataset.i);
    // phones and pens: a single tap plays; mouse: click selects, double-click plays (Winamp)
    if ((e as PointerEvent).pointerType && (e as PointerEvent).pointerType !== "mouse") radio.select(sel, true);
    paint();
  });
  rows.addEventListener("dblclick", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>("li");
    if (li) radio.select(Number(li.dataset.i), true);
  });
  rows.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + TRACKS.length) % TRACKS.length;
      paint();
    }
    if (e.key === "Enter") radio.select(sel, true);
  });
  body.querySelector(".pl__mini")!.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.a;
    if (a === "play") radio.play();
    if (a === "pause") radio.pause();
    if (a === "stop") radio.stop();
    if (a === "prev") radio.prev();
    if (a === "next") radio.next();
  });
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const s = clock(radio.time, false);
    if (t.textContent !== s) t.textContent = s;
  };
  tick();
  openWindow({ id: "playlist", title: "Playlist Editor", theme: "music", head: "music", body, width: WIN_W.music(), tabs: MUSIC_TABS() });
  lifetime("playlist", body, [off, () => cancelAnimationFrame(raf)]);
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
  const body = el(`<div class="eq">
    <div class="eq__top">
      <span class="eq__toggles"></span>
      <canvas class="eq__curve" aria-label="Equalizer curve"></canvas>
      <label class="eq__pre"><span class="sr">Preset</span><select aria-label="Preset"><option value="">Presets</option>${Object.keys(EQ_PRESETS).map((p) => `<option>${p}</option>`).join("")}</select></label>
    </div>
    <div class="eq__deck">
      <div class="eq__col eq__col--pre"></div>
      <div class="eq__scale" aria-hidden="true"><span>+12 dB</span><span>+0 dB</span><span>-12 dB</span></div>
      <div class="eq__bands"></div>
    </div>
  </div>`);
  const bandsBox = body.querySelector(".eq__bands")!;
  const preBox = body.querySelector(".eq__col--pre")!;
  const sel = body.querySelector<HTMLSelectElement>("select")!;
  const cv = body.querySelector<HTMLCanvasElement>(".eq__curve")!;
  const toggles = body.querySelector(".eq__toggles")!;
  toggles.append(toggle("ON", radio.eqOn, (on) => radio.setEqOn(on), "tg--led"));
  const reset = el(`<button type="button" class="tg tg--plain">RESET</button>`);
  reset.addEventListener("click", () => radio.applyPreset("Flat"));
  toggles.append(reset);
  const pre = slider({ label: "Preamp", min: -12, max: 12, step: 0.5, value: radio.preamp, vertical: true, text: (x) => `${x} dB`, onInput: (x) => radio.setPreamp(x) });
  preBox.append(pre.el, el(`<span class="eq__lab">PREAMP</span>`));
  const bands = EQ_BANDS.map((_, i) => {
    const s = slider({ label: `${EQ_LABELS[i]} hertz`, min: -12, max: 12, step: 0.5, value: radio.eq[i], vertical: true, text: (x) => `${x} dB`, onInput: (x) => radio.setEq(i, x) });
    const col = el(`<div class="eq__col"></div>`);
    col.append(s.el, el(`<span class="eq__lab">${EQ_LABELS[i]}</span>`));
    bandsBox.append(col);
    return s;
  });
  sel.addEventListener("change", () => sel.value && radio.applyPreset(sel.value));
  const draw = () => {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) ((cv.width = W), (cv.height = H));
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,60,40,.18)";
    g.lineWidth = 1;
    for (let k = 1; k < 4; k++) {
      g.beginPath();
      g.moveTo(0, (H * k) / 4);
      g.lineTo(W, (H * k) / 4);
      g.stroke();
    }
    const gains = radio.eqOn ? radio.eq : radio.eq.map(() => 0);
    g.beginPath();
    for (let x = 0; x <= W; x += 2 * dpr) {
      const f = 20 * Math.pow(1000, x / W);
      const db = Math.max(-18, Math.min(18, eqResponse(f, gains, radio.eqOn ? radio.preamp : 0)));
      const y = H / 2 - (db / 18) * (H / 2 - 2 * dpr);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = radio.eqOn ? "#ff3a2a" : "rgba(255,58,42,.4)";
    g.lineWidth = 1.6 * dpr;
    g.shadowColor = "#ff2a1a";
    g.shadowBlur = 6 * dpr;
    g.stroke();
  };
  const paint = () => {
    bands.forEach((b, i) => b.set(radio.eq[i]));
    pre.set(radio.preamp);
    sel.value = radio.preset && EQ_PRESETS[radio.preset] ? radio.preset : "";
    body.classList.toggle("is-off", !radio.eqOn);
    toggles.querySelector<HTMLElement>(".tg--led")!.setAttribute("aria-pressed", String(radio.eqOn));
    draw();
  };
  const off = radio.on(paint);
  openWindow({ id: "eq", title: "Equalizer", theme: "music", head: "music", body, width: 420, tabs: MUSIC_TABS(), onResize: draw });
  paint();
  requestAnimationFrame(draw);
  lifetime("eq", body, [off]);
}

// ================================================================== VISUALS

type Mode = "spectrum" | "scope" | "lazer";
let visMode: Mode = "spectrum";

export function openVisuals() {
  const body = el(`<div class="vz">
    <div class="vz__stage"><canvas></canvas><p class="vz__idle">PRESS PLAY</p></div>
    <div class="vz__bar" role="toolbar" aria-label="Visualizer">
      <button type="button" data-m="spectrum">SPECTRUM</button><button type="button" data-m="scope">SCOPE</button><button type="button" data-m="lazer">LAZER</button>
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
    if (visMode === "spectrum") {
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
    title: "Visuals",
    theme: "music",
    head: "music",
    body,
    width: Math.round(Math.min(520, Math.max(380, innerWidth * 0.3))),
    resizable: true,
    fullscreen: () => stage,
    tabs: MUSIC_TABS(),
  });
  lifetime("visuals", body, [off, () => ((alive = false), cancelAnimationFrame(raf))]);
}

// ================================================================== OPTIONS

export function openOptions() {
  const body = el(`<div class="op op--music"><div class="op__rows"></div>
    <p class="op__keys"><kbd>Space</kbd> play / pause &nbsp; <kbd>Wheel</kbd> on the dome: volume</p></div>`);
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
  openWindow({ id: "options", title: "Options", theme: "music", head: "music", body, width: 320, tabs: MUSIC_TABS() });
  lifetime("options", body, [off]);
}

// ================================================================== PRODUCT (deck p6)

function shopLink(p: Product | null) {
  return p?.url || STORE_URL;
}

export function openMerch() {
  const body = el(`<div class="mw">
    <div class="mw__scroll" tabindex="0" aria-label="Product">
      <figure class="mw__shot"><span class="mw__stage"></span>
        <button type="button" class="mw__nav mw__nav--l" data-d="-1" aria-label="Previous product">${ICON.chevL}</button>
        <button type="button" class="mw__nav mw__nav--r" data-d="1" aria-label="Next product">${ICON.chevR}</button>
      </figure>
      <div class="mw__info">
        <p class="mw__cat"><span></span><em>SAMPLE</em><b class="mw__count"></b></p>
        <h2 class="mw__title"></h2>
        <p class="mw__detail"></p>
        <ul class="mw__strip" aria-label="More in this category"></ul>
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
    $(".mw__detail").textContent = p ? p.detail : PRODUCTS.length ? `New ${merch.cat.toLowerCase()} are on the way. Pick another category in the goggles.` : "The collection drops soon.";
    $<HTMLElement>(".mw__cat em").hidden = !p;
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
    $(".mw__strip").innerHTML = list
      .map((q, i) => `<li><button type="button" data-i="${i}" class="${q === p ? "on" : ""}" aria-label="${esc(q.title)}"><img src="${q.thumb}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></button></li>`)
      .join("");
  };
  paint();
  const off = merch.on(paint);
  body.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.d) merch.step(Number(b.dataset.d));
    if (b.dataset.size) merch.setSize(merch.size === b.dataset.size ? null : b.dataset.size);
    if (b.dataset.i) merch.set(Number(b.dataset.i));
  });
  body.addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    if (e.key === "ArrowRight") merch.step(1);
    if (e.key === "ArrowLeft") merch.step(-1);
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
    }<p class="tw__note" id="tw-tix-note">${s.tickets ? "" : "Ticket links go live with the on-sale."}</p>`;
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
