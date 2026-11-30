// The live displays inside the heads. Each one is laid out in the art's own pixel space (the screen box in
// source pixels, scaled by --k to the head's size), so every element sits where the designer drew it:
// the America dome LCD, the Diplo visor, the Walshy goggle lenses, the Ape tour visor.

import { openEq, openMerch, openOptions, openPlaylist, openTour, openVideo, openVideoOptions, openVisuals } from "./apps";
import { CATS, SHOWS, TRACKS, type Category } from "./data";
import { radio } from "./radio";
import { merch, tour } from "./state";
import { clock, tv } from "./tv";
import { ICON, esc, hiDpi, loop, pad2, reduced, scrub } from "./ui";
import { closeWindow, isWindowOpen, onWindow } from "./win";

type Ctx = { close: () => void; clip: [number, number][] | null };

/** Scroll a list (only the list, never its clipped ancestors) so a row is in view. */
function keepVisible(list: HTMLElement, row: Element | null) {
  if (!(row instanceof HTMLElement)) return;
  const top = row.offsetParent === list ? row.offsetTop : row.offsetTop - list.offsetTop;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + row.offsetHeight - list.clientHeight;
}

/** The goggles' HUD frame: the lens outline, inset, as a glowing line (drawn over the lens edge in the art). */
function hud(ui: HTMLElement, clip: [number, number][] | null) {
  const box = ui.querySelector(".lz__hud");
  if (!box || !clip) return;
  const w = parseFloat(ui.style.width), h = parseFloat(ui.style.height);
  const cx = w / 2, cy = h / 2;
  const inset = (k: number) => clip.map(([x, y]) => `${(cx + (x - cx) * (1 - k / w * 2)).toFixed(1)},${(cy + (y - cy) * (1 - k / h * 2)).toFixed(1)}`).join(" ");
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polygon points="${inset(3)}" fill="none" stroke="#ff3a2c" stroke-width="5" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px rgba(255,40,30,.95))"/><polygon points="${inset(13)}" fill="none" stroke="rgba(255,70,55,.4)" stroke-width="2" stroke-dasharray="40 10 4 10"/></svg>`;
}

export function mountScreen(id: string, name: string, ui: HTMLElement, ctx: Ctx): () => void {
  if (id === "music") return musicLcd(ui, ctx);
  if (id === "video") return videoVisor(ui, ctx);
  if (id === "tour") return tourVisor(ui, ctx);
  if (id === "merch" && name === "lensL") return merchMenu(ui, ctx);
  if (id === "merch" && name === "lensR") return merchShow(ui, ctx);
  return () => {};
}

// ================================================================== MUSIC: the America dome LCD

/** "1. Major Lazer - Rotate (1:46)": the classic main-window title line. */
export function songLine(i: number) {
  const tr = TRACKS[i];
  const pos = radio.queue.indexOf(i);
  return `${pos >= 0 ? pos + 1 : i + 1}. ${tr.artist} - ${tr.title} (${clock(radio.length(i), false)})`;
}

/** A thin horizontal control (volume / balance) inside the dome. */
function thinSlider(el: HTMLElement, get: () => number, set: (f: number) => void, text: () => string) {
  const knob = el.querySelector<HTMLElement>("b")!;
  const paint = () => {
    const f = get();
    el.style.setProperty("--f", String(f));
    knob.style.left = `${f * 100}%`;
    el.setAttribute("aria-valuenow", String(Math.round(f * 100)));
    el.setAttribute("aria-valuetext", text());
  };
  scrub(el, set);
  el.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 0.05 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -0.05 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    set(Math.max(0, Math.min(1, get() + d)));
  });
  return paint;
}

function musicLcd(ui: HTMLElement, ctx: Ctx) {
  ui.classList.add("lcd");
  ui.innerHTML = `
    <div class="lcd__glow" aria-hidden="true"></div>
    <div class="lcd__win">
      <button type="button" data-a="min" aria-label="Minimise the music player">${ICON.min}</button>
      <button type="button" data-a="close" aria-label="Close the music player">${ICON.close}</button>
    </div>
    <div class="lcd__time" aria-hidden="true"><span class="lcd__ghost">88:88</span><span class="lcd__t">00:00</span><i class="lcd__state"></i></div>
    <canvas class="lcd__spec" aria-hidden="true"></canvas>
    <div class="lcd__marq" aria-live="polite"><div class="lcd__mi"><span></span><span aria-hidden="true"></span></div><p class="lcd__msg" hidden></p></div>
    <div class="lcd__info" aria-label="Stream">
      <span class="lcd__rd"><b class="lcd__kbps">--</b><i>kbps</i></span>
      <span class="lcd__rd"><b class="lcd__khz">--</b><i>kHz</i></span>
      <span class="lcd__ch"><i data-ch="1">mono</i><i data-ch="2">stereo</i></span>
      <em class="lcd__tag">SAMPLE AUDIO</em>
    </div>
    <div class="lcd__mix">
      <span class="lcd__vol" role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></span>
      <span class="lcd__bal" role="slider" tabindex="0" aria-label="Balance" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></span>
      <button type="button" class="lcd__pill" data-a="eq" aria-label="Equalizer" aria-pressed="false">EQ</button><button type="button" class="lcd__pill" data-a="pl" aria-label="Playlist" aria-pressed="false">PL</button>
    </div>
    <ol class="lcd__list" aria-label="Tracks"></ol>
    <div class="lcd__ctl">
      <button type="button" class="lcd__b lcd__b--flat" data-a="repeat" aria-label="Repeat playlist" aria-pressed="false">${ICON.repeat}</button>
      <button type="button" class="lcd__b" data-a="prev" aria-label="Previous track">${ICON.prev}</button>
      <button type="button" class="lcd__b lcd__b--play" data-a="play" aria-label="Play">${ICON.play}</button>
      <button type="button" class="lcd__b" data-a="stop" aria-label="Stop">${ICON.stop}</button>
      <button type="button" class="lcd__b" data-a="next" aria-label="Next track">${ICON.next}</button>
      <button type="button" class="lcd__b lcd__b--flat" data-a="shuffle" aria-label="Shuffle" aria-pressed="false">${ICON.shuffle}</button>
    </div>
    <div class="lcd__seek" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>`;
  const $ = <T extends HTMLElement>(s: string) => ui.querySelector<T>(s)!;
  const t = $(".lcd__t");
  const state = $(".lcd__state");
  const marq = $(".lcd__mi");
  const msg = $(".lcd__msg");
  const tag = $(".lcd__tag");
  const kbps = $(".lcd__kbps");
  const khz = $(".lcd__khz");
  const list = $<HTMLOListElement>(".lcd__list");
  const play = $('[data-a="play"]');
  const seek = $(".lcd__seek");
  const fill = seek.querySelector<HTMLElement>("i")!;
  const thumb = seek.querySelector<HTMLElement>("b")!;
  const spec = $<HTMLCanvasElement>(".lcd__spec");
  const fit = hiDpi(spec, ui);
  const paintVol = thinSlider($(".lcd__vol"), () => radio.volume, (f) => radio.setVolume(f), () => `${Math.round(radio.volume * 100)}%`);
  const balText = () => (radio.balance === 0 ? "centre" : `${Math.round(Math.abs(radio.balance) * 100)}% ${radio.balance < 0 ? "left" : "right"}`);
  const paintBal = thinSlider($(".lcd__bal"), () => (radio.balance + 1) / 2, (f) => radio.setBalance(f * 2 - 1), balText);

  let title = "";
  let drawn = "";
  const sync = () => {
    const line = `${songLine(radio.index)}  ***  `;
    if (line !== title) {
      title = line;
      marq.querySelectorAll("span").forEach((s) => (s.textContent = line));
    }
    ui.classList.toggle("is-on", radio.playing);
    play.innerHTML = radio.playing ? ICON.pause : ICON.play;
    play.setAttribute("aria-label", radio.playing ? "Pause" : "Play");
    state.className = `lcd__state lcd__state--${radio.playing ? "play" : radio.time > 0 ? "pause" : "stop"}`;
    // honest labels: the stand-in beat says SAMPLE AUDIO, a 30-second store clip says PREVIEW
    const tagText = radio.isSample ? "SAMPLE AUDIO" : radio.track.preview ? "PREVIEW" : "";
    if (tag.textContent !== tagText) tag.textContent = tagText;
    tag.hidden = !tagText;
    kbps.textContent = radio.isSample || radio.kbps === null ? "--" : String(radio.kbps);
    khz.textContent = radio.khz === null ? "--" : String(radio.khz);
    ui.querySelector('[data-a="repeat"]')!.setAttribute("aria-pressed", String(radio.repeat));
    ui.querySelector('[data-a="shuffle"]')!.setAttribute("aria-pressed", String(radio.shuffle));
    for (const [a, id] of [["eq", "eq"], ["pl", "playlist"]]) {
      const b = ui.querySelector(`[data-a="${a}"]`)!;
      b.classList.toggle("on", isWindowOpen(id));
      b.setAttribute("aria-pressed", String(isWindowOpen(id)));
    }
    paintVol();
    paintBal();
    const key = radio.queue.join() + "|" + radio.index;
    if (key !== drawn) {
      drawn = key;
      list.innerHTML = radio.queue
        .map((i, k) => {
          const x = TRACKS[i];
          return `<li class="${i === radio.index ? "on" : ""}"><button type="button" data-i="${i}" aria-current="${i === radio.index}"><b>${pad2(k + 1)}</b><span>${esc(x.artist)} - ${esc(x.title)}</span><time>${clock(radio.length(i), false)}</time></button></li>`;
        })
        .join("");
      keepVisible(list, list.querySelector("li.on"));
    }
  };
  sync();
  const off = radio.on(sync);
  const offWin = onWindow(sync);

  ui.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.i) {
      const i = Number(b.dataset.i);
      if (i === radio.index) radio.toggle();
      else radio.select(i, true);
      return;
    }
    const a = b.dataset.a;
    if (a === "play") radio.toggle();
    if (a === "stop") radio.stop();
    if (a === "prev") radio.prev();
    if (a === "next") radio.next();
    if (a === "repeat") radio.setRepeat(!radio.repeat);
    if (a === "shuffle") radio.setShuffle(!radio.shuffle);
    if (a === "eq") isWindowOpen("eq") ? closeWindow("eq") : openEq();
    if (a === "pl") isWindowOpen("playlist") ? closeWindow("playlist") : openPlaylist();
    if (a === "min" || a === "close") ctx.close();
  });
  // mouse wheel over the dome = volume
  ui.addEventListener(
    "wheel",
    (e) => {
      if ((e.target as HTMLElement).closest(".lcd__list")) return;
      e.preventDefault();
      radio.setVolume(radio.volume - Math.sign(e.deltaY) * 0.05);
    },
    { passive: false },
  );
  scrub(seek, (f) => radio.seek(f));
  seek.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") (e.preventDefault(), e.stopPropagation(), radio.seekTo(radio.time + 5));
    if (e.key === "ArrowLeft") (e.preventDefault(), e.stopPropagation(), radio.seekTo(radio.time - 5));
  });

  const lv = new Float32Array(14);
  const peaks = new Float32Array(14);
  const g = spec.getContext("2d")!;
  let ch: 0 | 1 | 2 = 0;
  let chAt = 0;
  const chEls = [...ui.querySelectorAll<HTMLElement>("[data-ch]")];
  const stop = loop((now) => {
    const tm = radio.time;
    const shown = clock(tm);
    if (t.textContent !== shown) t.textContent = shown;
    const f = radio.length() ? tm / radio.length() : 0;
    fill.style.width = `${f * 100}%`;
    thumb.style.left = `${f * 100}%`;
    seek.setAttribute("aria-valuenow", String(Math.round(f * 100)));
    seek.setAttribute("aria-valuetext", `${clock(tm, false)} of ${clock(radio.length(), false)}`);
    // VOLUME / BALANCE take over the title line for a moment while they change
    const v = now - radio.volAt < 1100, b = now - radio.balAt < 1100;
    msg.hidden = !(v || b);
    marq.style.visibility = v || b ? "hidden" : "";
    if (v || b) {
      const text = v ? `VOLUME: ${Math.round(radio.volume * 100)}%` : `BALANCE: ${radio.balance === 0 ? "CENTER" : `${Math.round(Math.abs(radio.balance) * 100)}% ${radio.balance < 0 ? "LEFT" : "RIGHT"}`}`;
      if (msg.textContent !== text) msg.textContent = text;
    }
    // mono / stereo: measured from the signal, held between quiet moments
    if (now - chAt > 300) {
      chAt = now;
      const c = radio.channels();
      if (c || !radio.playing) ch = c;
      chEls.forEach((e) => e.classList.toggle("on", Number(e.dataset.ch) === ch));
      const k = radio.khz === null ? "--" : String(radio.khz);
      if (khz.textContent !== k) khz.textContent = k;
    }
    // spectrum: 14 LED columns, ghost segments always lit faintly
    fit();
    const W = spec.width, H = spec.height;
    g.clearRect(0, 0, W, H);
    radio.levels(14, lv);
    const cols = 14, rows = 10;
    const cw = W / cols, rh = H / rows;
    for (let i = 0; i < cols; i++) {
      const lvl = Math.min(1, lv[i] * 1.15);
      peaks[i] = Math.max(lvl, peaks[i] - 0.012);
      const on = Math.round(lvl * rows);
      const pk = Math.min(rows - 1, Math.round(peaks[i] * rows));
      for (let r = 0; r < rows; r++) {
        const lit = r < on;
        g.fillStyle = lit ? (r >= rows - 2 ? "#ffd2c8" : r >= rows - 4 ? "#ff6a52" : "#ff2d1e") : "rgba(255,45,30,.13)";
        g.fillRect(i * cw + cw * 0.14, H - (r + 1) * rh + rh * 0.22, cw * 0.72, rh * 0.62);
      }
      if (radio.playing && pk > 0) {
        g.fillStyle = "#ffe4dc";
        g.fillRect(i * cw + cw * 0.14, H - (pk + 1) * rh + rh * 0.22, cw * 0.72, rh * 0.3);
      }
    }
  });
  return () => {
    off();
    offWin();
    stop();
  };
}

// ================================================================== VIDEO: the Diplo visor

function videoVisor(ui: HTMLElement, ctx: Ctx) {
  ui.classList.add("vis0r");
  ui.innerHTML = `
    <header class="vz__top">
      <b class="vz__label">VIDEOS</b>
      <span class="vz__count"></span>
      <button type="button" class="vz__shelf" data-a="shelf" aria-label="Switch between current and archived videos"></button>
      <span class="vz__win"><button type="button" data-a="min" aria-label="Minimise the video player">${ICON.min}</button><button type="button" data-a="max" aria-label="Open the video window">${ICON.max}</button><button type="button" data-a="close" aria-label="Close the video player">${ICON.close}</button></span>
    </header>
    <div class="vz__body">
      <div class="vz__view"><img class="vz__poster" alt=""><canvas class="vz__mirror"></canvas><p class="vz__cap"></p><p class="vz__empty" hidden>NO VIDEOS LOADED</p></div>
      <ol class="vz__list" aria-label="Videos"></ol>
    </div>
    <div class="vz__seek" role="slider" tabindex="0" aria-label="Seek video" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>
    <p class="vz__time"><span class="vz__now">00:00</span> / <span class="vz__dur">00:00</span></p>`;
  const $ = <T extends HTMLElement>(s: string) => ui.querySelector<T>(s)!;
  const list = $<HTMLOListElement>(".vz__list");
  const view = $(".vz__view");
  const poster = $<HTMLImageElement>(".vz__poster");
  const mirror = $<HTMLCanvasElement>(".vz__mirror");
  const cap = $(".vz__cap");
  const empty = $(".vz__empty");
  const seek = $(".vz__seek");
  const fill = seek.querySelector<HTMLElement>("i")!;
  const thumb = seek.querySelector<HTMLElement>("b")!;
  const now = $(".vz__now");
  const dur = $(".vz__dur");
  const count = $(".vz__count");
  const fit = hiDpi(mirror, ui);
  poster.addEventListener("error", () => (poster.hidden = true));

  const shelfBtn = $(".vz__shelf");
  let drawn = "";
  const paint = () => {
    const rows = tv.shelfRows(tv.shelf);
    const other = tv.shelf === "current" ? "archive" : "current";
    shelfBtn.textContent = tv.shelf === "current" ? "CURRENT" : "ARCHIVE";
    shelfBtn.title = `Show ${other} videos`;
    const pos = rows.findIndex((r) => r.i === tv.sel);
    count.textContent = rows.length ? `${pad2(Math.max(0, pos) + 1)}/${pad2(rows.length)}` : "00/00";
    // FILES = picture + list side by side, VIEW = the picture across the whole visor
    list.hidden = tv.mode !== "list";
    ui.dataset.mode = tv.mode;
    const st = tv.state();
    const key = [tv.shelf, tv.sel, tv.cur, st.playing, [...tv.failed].join()].join("|");
    if (key !== drawn) {
      drawn = key;
      list.innerHTML = rows.length
        ? rows
            .map(({ v, i }) => {
              const cls = [i === tv.sel ? "sel" : "", i === tv.cur ? "cur" : "", tv.failed.has(i) ? "dead" : ""].join(" ");
              const mark = i === tv.cur ? (st.playing ? ICON.play : ICON.pause) : `<b>${pad2(i + 1)}</b>`;
              return `<li class="${cls}"><button type="button" data-i="${i}" aria-current="${i === tv.sel}"><i>${mark}</i><span class="vz__title">${esc(v.title)}</span><time>${
                v.seconds ? clock(v.seconds) : "--:--"
              }</time></button></li>`;
            })
            .join("")
        : `<li class="vz__none">${tv.list.length ? (tv.shelf === "archive" ? "OLDER VIDEOS LAND HERE" : "NOTHING ON THIS SHELF") : "NO VIDEOS YET"}</li>`;
      keepVisible(list, list.querySelector("li.sel"));
    }
    const item = tv.item(tv.sel);
    empty.hidden = !!item?.poster || !!(tv.el && tv.cur === tv.sel && tv.el.readyState >= 2);
    empty.textContent = !tv.list.length ? "NO VIDEOS YET" : st.failed && tv.cur === tv.sel ? "NO SIGNAL" : item ? item.title.toUpperCase() : "";
    if (item?.poster) {
      poster.hidden = false;
      if (!poster.src.endsWith(item.poster)) poster.src = item.poster;
    } else poster.hidden = true;
    cap.textContent = item ? item.title : "";
    view.classList.toggle("is-live", tv.cur === tv.sel && st.playing);
    ui.classList.toggle("is-on", st.playing);
    ui.classList.toggle("is-dead", st.failed);
  };
  paint();
  const off = tv.on(paint);

  ui.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) {
      if ((e.target as HTMLElement).closest(".vz__view")) {
        if (tv.cur !== tv.sel) tv.load(tv.sel, true);
        openVideo(false);
      }
      return;
    }
    if (b.dataset.i) {
      const i = Number(b.dataset.i);
      if (i === tv.sel) {
        tv.load(i, true);
        openVideo(false);
      } else tv.select(i);
      return;
    }
    const a = b.dataset.a;
    if (a === "shelf") {
      tv.shelf = tv.shelf === "current" ? "archive" : "current";
      tv.mode = "list";
      const first = tv.shelfRows(tv.shelf)[0];
      if (first) tv.sel = first.i;
      tv.emit();
      return;
    }
    if (a === "max") openVideo(false);
    if (a === "min" || a === "close") ctx.close();
  });
  ui.addEventListener("dblclick", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
    if (b) {
      tv.load(Number(b.dataset.i), true);
      openVideo(false);
    }
  });
  scrub(seek, (f) => {
    const s = tv.state();
    if (s.dur) tv.seek(f * s.dur);
  });
  seek.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") tv.nudge(5);
    if (e.key === "ArrowLeft") tv.nudge(-5);
  });

  const g = mirror.getContext("2d")!;
  let lastDraw = 0;
  const stop = loop((t) => {
    const s = tv.state();
    const f = s.dur ? s.now / s.dur : 0;
    fill.style.width = `${f * 100}%`;
    thumb.style.left = `${f * 100}%`;
    seek.setAttribute("aria-valuenow", String(Math.round(f * 100)));
    const a = clock(s.now), b = clock(s.dur);
    if (now.textContent !== a) now.textContent = a;
    if (dur.textContent !== b) dur.textContent = b;
    // VIEW mirrors the playing picture onto the visor (~30 fps)
    const v = tv.el;
    const live = !!v && tv.cur === tv.sel && v.readyState >= 2 && !s.failed;
    mirror.hidden = !live;
    if (live && t - lastDraw > 32) {
      lastDraw = t;
      fit();
      const W = mirror.width, H = mirror.height;
      const vr = v.videoWidth / v.videoHeight || 16 / 9;
      const cr = W / H;
      let sw = v.videoWidth, sh = v.videoHeight, sx = 0, sy = 0;
      if (vr > cr) {
        sw = sh * cr;
        sx = (v.videoWidth - sw) / 2;
      } else {
        sh = sw / cr;
        sy = (v.videoHeight - sh) / 2;
      }
      try {
        g.drawImage(v, sx, sy, sw, sh, 0, 0, W, H);
      } catch {
        mirror.hidden = true;
      }
    }
  });
  return () => {
    off();
    stop();
  };
}

// ================================================================== TOUR: the Ape visor

function tourVisor(ui: HTMLElement, ctx: Ctx) {
  ui.classList.add("tv0r");
  ui.innerHTML = `
    <h3 class="tz__h">TOUR</h3>
    <span class="tz__win"><button type="button" data-a="min" aria-label="Minimise the tour player">${ICON.min}</button><button type="button" data-a="max" aria-label="Open the tour window">${ICON.max}</button><button type="button" data-a="close" aria-label="Close the tour player">${ICON.close}</button></span>
    <span class="tz__side"><button type="button" data-a="folder" aria-label="Show details">${ICON.folder}</button><button type="button" data-a="list" aria-label="All dates">${ICON.list}</button></span>
    <i class="tz__rule" aria-hidden="true"></i>
    <ol class="tz__list" aria-label="Tour dates">${SHOWS.map(
      (s, i) => `<li><button type="button" data-row="${i}"><span class="tz__date">${esc(s.date)}</span><span class="tz__where"><b>${esc(s.city)}</b><span>${esc(s.venue)}</span></span></button></li>`,
    ).join("")}</ol>
    <button type="button" class="tz__tix" data-a="tix">TICKETS</button>
    <div class="tz__seek" aria-hidden="true"><i></i><b></b></div>
    <div class="tz__ctl">
      <button type="button" class="tz__pill" data-a="prev" aria-label="Previous date">${ICON.prev}</button>
      <button type="button" class="tz__pill" data-a="play" aria-label="Open this date">${ICON.play}</button>
      <button type="button" class="tz__pill" data-a="next" aria-label="Next date">${ICON.next}</button>
      <button type="button" class="tz__ico" data-a="max2" aria-label="Open the tour window">${ICON.screen}</button>
      <button type="button" class="tz__ico" data-a="cycle" aria-label="Cycle through the dates" aria-pressed="false">${ICON.repeat}</button>
    </div>`;
  const fill = ui.querySelector<HTMLElement>(".tz__seek i")!;
  const thumb = ui.querySelector<HTMLElement>(".tz__seek b")!;
  let cycle = 0;
  const list = ui.querySelector<HTMLElement>(".tz__list")!;
  const paint = () => {
    ui.querySelectorAll<HTMLElement>("[data-row]").forEach((b) => {
      const on = Number(b.dataset.row) === tour.row;
      b.parentElement!.classList.toggle("on", on);
      b.setAttribute("aria-current", String(on));
    });
    // more dates than the visor shows: keep the chosen one in view
    const li = list.children[tour.row] as HTMLElement | undefined;
    if (li) {
      if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop;
      else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight;
    }
    const f = SHOWS.length > 1 ? tour.row / (SHOWS.length - 1) : 0;
    fill.style.width = `${f * 100}%`;
    thumb.style.left = `${f * 100}%`;
    ui.querySelector('[data-a="cycle"]')!.setAttribute("aria-pressed", String(!!cycle));
  };
  paint();
  const off = tour.on(paint);
  ui.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.row) {
      tour.set(Number(b.dataset.row));
      openTour();
      return;
    }
    const a = b.dataset.a;
    if (a === "prev") tour.step(-1);
    if (a === "next") tour.step(1);
    if (a === "play" || a === "folder" || a === "max" || a === "max2" || a === "list") openTour();
    if (a === "tix") openTour("tickets");
    if (a === "min" || a === "close") ctx.close();
    if (a === "cycle") {
      if (cycle) {
        clearInterval(cycle);
        cycle = 0;
      } else cycle = window.setInterval(() => tour.step(1), 2600);
      paint();
    }
  });
  return () => {
    off();
    clearInterval(cycle);
  };
}

// ================================================================== MERCH: the Walshy goggle lenses

function merchMenu(ui: HTMLElement, ctx: Ctx) {
  ui.classList.add("lensL");
  ui.innerHTML = `
    <div class="lz__hud" aria-hidden="true"></div>
    <div class="lz__head"><i>${ICON.shirt}</i><b>MERCH</b><i class="lz__chev">${ICON.chev}</i></div>
    <ul class="lz__cats" role="listbox" aria-label="Merch categories">${CATS.map(
      (c) => `<li><button type="button" role="option" data-cat="${c}">${c}<i>${ICON.chev}</i></button></li>`,
    ).join("")}</ul>`;
  hud(ui, ctx.clip);
  const paint = () => {
    ui.querySelectorAll<HTMLElement>("[data-cat]").forEach((b) => {
      const on = b.dataset.cat === merch.cat;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", String(on));
    });
  };
  paint();
  const off = merch.on(paint);
  ui.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-cat]");
    if (b) {
      merch.setCat(b.dataset.cat as Category);
      openMerch();
      return;
    }
    if ((e.target as HTMLElement).closest(".lz__head")) openMerch();
  });
  ui.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    merch.stepCat(e.key === "ArrowDown" ? 1 : -1);
    ui.querySelector<HTMLElement>(`[data-cat="${merch.cat}"]`)?.focus();
  });
  return off;
}

function merchShow(ui: HTMLElement, ctx: Ctx) {
  ui.classList.add("lensR");
  ui.innerHTML = `
    <div class="lz__hud" aria-hidden="true"></div>
    <button type="button" class="lr__nav lr__nav--l" data-d="-1" aria-label="Previous product">${ICON.chevL}</button>
    <button type="button" class="lr__art" aria-label="Open product"><span class="lr__stage"></span></button>
    <button type="button" class="lr__nav lr__nav--r" data-d="1" aria-label="Next product">${ICON.chevR}</button>
    <span class="lr__dots" aria-hidden="true"></span>`;
  hud(ui, ctx.clip);
  const stage = ui.querySelector<HTMLElement>(".lr__stage")!;
  const art = ui.querySelector<HTMLElement>(".lr__art")!;
  const dots = ui.querySelector<HTMLElement>(".lr__dots")!;
  let shown = "";
  const paint = () => {
    const list = merch.list();
    const p = merch.product();
    const key = p ? p.slug : `none:${merch.cat}`;
    ui.classList.toggle("is-empty", !p);
    ui.classList.toggle("is-single", list.length <= 1);
    art.setAttribute("aria-label", p ? `Open ${p.title}` : `${merch.cat}: coming soon`);
    if (key !== shown) {
      shown = key;
      const img = p
        ? `<img src="${p.thumb}" alt="" decoding="async" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${p.image}'}else{this.replaceWith(Object.assign(document.createElement('i'),{className:'lr__ghost'}))}">`
        : `<span class="lr__soon">${esc(merch.cat.toUpperCase())}<br>COMING SOON</span>`;
      const next = document.createElement("span");
      next.className = "lr__slide";
      next.innerHTML = img;
      stage.append(next);
      const old = stage.querySelectorAll(".lr__slide");
      if (old.length > 1) {
        old[0].classList.add("out");
        setTimeout(() => old[0].remove(), 380);
      }
    }
    const n = Math.min(list.length, 6);
    const at = list.length ? merch.i % list.length : 0;
    dots.innerHTML = Array.from({ length: Math.max(n, 1) }, (_, k) => `<i class="${k === Math.min(at, n - 1) ? "on" : ""}"></i>`).join("");
  };
  paint();
  const off = merch.on(paint);
  ui.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.d) merch.step(Number(b.dataset.d));
    else openMerch();
  });
  // swipe between products
  let sx = 0, sy = 0;
  ui.addEventListener("pointerdown", (e) => ((sx = e.clientX), (sy = e.clientY)));
  ui.addEventListener("pointerup", (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(e.clientY - sy)) {
      merch.step(dx < 0 ? 1 : -1);
      addEventListener("click", (c) => c.stopPropagation(), { capture: true, once: true });
    }
  });
  // auto-advance while nobody is looking at the product window or the lens
  let hover = false;
  ui.addEventListener("pointerenter", () => (hover = true));
  ui.addEventListener("pointerleave", () => (hover = false));
  const timer = window.setInterval(() => {
    if (reduced() || hover || isWindowOpen("merch") || document.hidden || ui.contains(document.activeElement)) return;
    if (merch.list().length > 1) merch.step(1);
  }, 3200);
  return () => {
    off();
    clearInterval(timer);
  };
}

// ================================================================== painted buttons on the bezels

export function hotAction(head: string, id: string) {
  if (head === "music") {
    if (id === "playlist") openPlaylist();
    if (id === "equalizer") openEq();
    if (id === "visuals" || id === "sound") openVisuals();
    if (id === "options") openOptions();
  }
  if (head === "video") {
    if (id === "files") {
      tv.mode = "list";
      tv.emit();
    }
    if (id === "view") {
      tv.mode = tv.mode === "view" ? "list" : "view";
      tv.emit();
    }
    if (id === "opt") openVideoOptions();
    if (id === "up") tv.step(-1);
    if (id === "down") tv.step(1);
    if (id === "play") {
      tv.toggle();
      openVideo(false);
    }
    if (id === "left" || id === "right") {
      const d = id === "left" ? -1 : 1;
      if (tv.state().playing) tv.nudge(d * 10);
      else tv.step(d);
    }
  }
  if (head === "merch" && id === "cart") openMerch();
  if (head === "tour") {
    if (id === "prev") tour.step(-1);
    if (id === "next") tour.step(1);
    if (id === "top") openTour();
  }
}
