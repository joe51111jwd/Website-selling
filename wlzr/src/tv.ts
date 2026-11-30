// Video state shared by the Diplo visor (list, selection, progress) and the Video Player window (picture).
// One <video> element lives here, so playback survives closing and reopening the window. Files come from
// public/video/manifest.json (see data.ts); missing files show "no signal" instead of breaking.

import { VIDEOS, type Video } from "./data";

type L = () => void;
const ls = new Set<L>();

export type Shelf = "current" | "archive";

export const tv = {
  /** Highlighted row in the visor list. */
  sel: 0,
  /** Loaded in the player (-1: nothing yet). */
  cur: -1,
  /** Visor mode: the list (FILES) or the big picture (VIEW). */
  mode: "list" as "list" | "view",
  shelf: "current" as Shelf,
  loop: true,
  autoNext: false,
  /** Picture fill: null = automatic (cover on portrait phone sheets, contain elsewhere). */
  fill: null as boolean | null,
  failed: new Set<number>(),
  el: null as HTMLVideoElement | null,
  /** The embedded YouTube player's own report (it talks through postMessage; see the video window). */
  yt: { id: "", now: 0, dur: 0, playing: false, error: 0 },
  /** Sends a command to the YouTube embed while one is on screen. */
  ytCommand: null as null | ((func: string, args?: unknown[]) => void),

  on(fn: L): () => void {
    ls.add(fn);
    return () => void ls.delete(fn);
  },
  emit(): void {
    ls.forEach((f) => f());
  },

  get list(): Video[] {
    return VIDEOS;
  },
  item(i?: number): Video | null {
    if (i === undefined) i = tv.sel;
    return VIDEOS[i] ?? null;
  },
  /** Indexes on a shelf, in manifest order. */
  shelfRows(s: Shelf): { v: Video; i: number }[] {
    return VIDEOS.map((v, i) => ({ v, i })).filter((r) => r.v.shelf === s);
  },

  video(): HTMLVideoElement {
    if (tv.el) return tv.el;
    const v = document.createElement("video");
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.volume = 0.8;
    const poke = () => tv.emit();
    for (const ev of ["play", "pause", "loadedmetadata", "durationchange", "volumechange", "waiting", "playing", "seeked"]) v.addEventListener(ev, poke);
    let last = 0;
    v.addEventListener("timeupdate", () => {
      const now = performance.now();
      if (now - last > 200) {
        last = now;
        poke();
      }
    });
    v.addEventListener("ended", () => {
      if (tv.autoNext && VIDEOS.length > 1) tv.load(tv.cur + 1, true);
    });
    v.addEventListener("error", () => {
      if (tv.cur >= 0 && (v.getAttribute("src") || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)) {
        tv.failed.add(tv.cur);
        poke();
      }
    });
    tv.el = v;
    return v;
  },

  select(i: number): void {
    const n = VIDEOS.length;
    if (!n) return;
    tv.sel = ((i % n) + n) % n;
    tv.shelf = VIDEOS[tv.sel].shelf;
    tv.emit();
  },
  step(d: number): void {
    tv.select(tv.sel + d);
  },

  /** Load video i into the player (and select it). */
  load(i: number, play = true): void {
    const n = VIDEOS.length;
    if (!n) return;
    const k = ((i % n) + n) % n;
    const item = VIDEOS[k];
    const v = tv.video();
    tv.cur = k;
    tv.sel = k;
    tv.shelf = item.shelf;
    if (item.youtube) {
      v.pause();
      v.replaceChildren();
      v.removeAttribute("src");
      v.dataset.slug = "";
      v.load();
    } else if (item.src || item.webm) {
      if (v.dataset.slug !== item.slug) {
        // <source> list: the VP9 webm first, then the H.264 mp4. The browser takes the first it can
        // play; when the last one errors too there is nothing to show, and the screen says NO SIGNAL.
        v.dataset.slug = item.slug;
        v.removeAttribute("src");
        tv.failed.delete(k);
        const srcs = [
          item.webm ? { src: item.webm, type: "video/webm" } : null,
          item.src ? { src: item.src, type: "video/mp4" } : null,
        ].filter((s): s is { src: string; type: string } => !!s);
        v.replaceChildren(
          ...srcs.map((s) => Object.assign(document.createElement("source"), { src: s.src, type: s.type })),
        );
        const last = v.lastElementChild as HTMLSourceElement | null;
        last?.addEventListener("error", () => {
          if (v.dataset.slug === item.slug) {
            tv.failed.add(k);
            tv.emit();
          }
        });
        if (item.poster) v.poster = item.poster;
        else v.removeAttribute("poster");
        v.load();
      }
      v.loop = tv.loop && !tv.autoNext;
      if (play) void v.play().catch(() => tv.emit());
    }
    tv.emit();
  },

  /** Play / pause; with nothing loaded, loads the highlighted row. */
  toggle(): void {
    if (tv.cur !== tv.sel || tv.cur < 0) {
      tv.load(tv.sel, true);
      return;
    }
    const it = tv.item(tv.cur);
    if (it?.youtube && tv.ytCommand) {
      tv.ytCommand(tv.yt.playing ? "pauseVideo" : "playVideo");
      return;
    }
    const v = tv.video();
    if (v.paused) void v.play().catch(() => tv.emit());
    else v.pause();
  },
  stop(): void {
    if (!tv.el) return;
    tv.el.pause();
    tv.el.currentTime = 0;
    tv.emit();
  },
  seek(sec: number): void {
    const it = tv.item(tv.cur);
    if (it?.youtube) {
      if (tv.ytCommand && tv.yt.dur) tv.ytCommand("seekTo", [Math.max(0, Math.min(tv.yt.dur - 1, sec)), true]);
      return;
    }
    const v = tv.el;
    if (!v || !Number.isFinite(v.duration)) return;
    v.currentTime = Math.max(0, Math.min(v.duration - 0.05, sec));
  },
  nudge(d: number): void {
    if (tv.item(tv.cur)?.youtube) return tv.seek(tv.yt.now + d);
    if (tv.el) tv.seek(tv.el.currentTime + d);
  },
  setLoop(on: boolean): void {
    tv.loop = on;
    if (tv.el) tv.el.loop = on && !tv.autoNext;
    tv.emit();
  },
  setAutoNext(on: boolean): void {
    tv.autoNext = on;
    if (tv.el) tv.el.loop = tv.loop && !on;
    tv.emit();
  },
  setFill(on: boolean): void {
    tv.fill = on;
    tv.emit();
  },

  /** Times for the progress readouts. */
  state(): { now: number; dur: number; playing: boolean; failed: boolean; muted: boolean; volume: number } {
    const v = tv.el;
    const item = tv.item(tv.cur >= 0 ? tv.cur : tv.sel);
    if (item?.youtube && tv.cur >= 0) {
      const live = tv.yt.id === item.youtube;
      return {
        now: live ? tv.yt.now : 0,
        dur: (live && tv.yt.dur) || item.seconds || 0,
        playing: live && tv.yt.playing,
        failed: false,
        muted: false,
        volume: v ? v.volume : 0.8,
      };
    }
    const dur = v && Number.isFinite(v.duration) && v.duration > 0 && tv.cur >= 0 ? v.duration : item?.seconds ?? 0;
    return {
      now: v && tv.cur >= 0 ? v.currentTime || 0 : 0,
      dur,
      playing: !!v && !v.paused && !v.ended && tv.cur >= 0,
      failed: tv.cur >= 0 && tv.failed.has(tv.cur),
      muted: !!v?.muted,
      volume: v ? v.volume : 0.8,
    };
  },
};

export const clock = (s: number, pad = true) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const r = String(Math.floor(s % 60)).padStart(2, "0");
  return `${pad ? String(m).padStart(2, "0") : m}:${r}`;
};
