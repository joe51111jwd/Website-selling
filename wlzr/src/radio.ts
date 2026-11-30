// The music engine behind the America head and its windows.
//
// One WebAudio graph:  source -> track gain -> preamp -> 10-band EQ -> balance -> volume -> analyser -> out
// The source is either the track's audio file (an <audio> element, once &SONS sends masters) or, until then,
// a synthesized sample beat (a short moombahton / dancehall loop played by the sequencer below). The display
// marks the second case "SAMPLE AUDIO". Spectrum, oscilloscope and EQ read and shape the same graph.

import { TRACKS, type Track } from "./data";

export const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
export const EQ_LABELS = ["60", "170", "310", "600", "1K", "3K", "6K", "12K", "14K", "16K"];
export const EQ_Q = 1.25;

/** The classic 10-band media-player presets, dB per band (60 Hz .. 16 kHz), clamped to the +-12 dB range. */
export const EQ_PRESETS: Record<string, number[]> = {
  Classical: [0, 0, 0, 0, 0, 0, -7.5, -7.5, -7.5, -9.5],
  Club: [0, 0, 8, 5.5, 5.5, 5.5, 3, 0, 0, 0],
  Dance: [9.5, 7, 2.5, 0, 0, -5.5, -7, -7, 0, 0],
  "Full Bass": [-8, 9.5, 9.5, 5.5, 1.5, -4, -8, -10.5, -11, -11],
  "Full Bass & Treble": [7, 5.5, 0, -7, -5, 1.5, 8, 11, 12, 12],
  "Full Treble": [-9.5, -9.5, -9.5, -4, 2.5, 11, 12, 12, 12, 12],
  "Laptop Speakers/Headphone": [5, 11, 5.5, -3, -2.5, 1.5, 5, 9.5, 12, 12],
  "Large Hall": [10.5, 10.5, 5.5, 5.5, 0, -5, -5, -5, 0, 0],
  Live: [-5, 0, 4, 5.5, 5.5, 5.5, 4, 2.5, 2.5, 2.5],
  Party: [7, 7, 0, 0, 0, 0, 0, 0, 7, 7],
  Pop: [-1.5, 5, 7, 8, 5.5, 0, -2.5, -2.5, -1.5, -1.5],
  Reggae: [0, 0, 0, -5.5, 0, 6.5, 6.5, 0, 0, 0],
  Rock: [8, 5, -5.5, -8, -3, 4, 9, 11, 11, 11],
  Ska: [-2.5, -5, -4, 0, 4, 5.5, 9, 9.5, 11, 9.5],
  Soft: [5, 1.5, 0, -2.5, 0, 4, 8, 9.5, 11, 12],
  "Soft Rock": [4, 4, 2.5, 0, -4, -5.5, -3, 0, 2.5, 9],
  Techno: [8, 5.5, 0, -5.5, -5, 0, 8, 9.5, 9.5, 9],
};
export const FLAT = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

type Listener = () => void;

// ------------------------------------------------------------------ sample beats

type Beat = {
  name: string;
  bpm: number;
  bars: number;
  swing: number;
  /** MIDI root of the key. */
  root: number;
  /** Four-bar chord cycle, semitones above the root. */
  chords: number[][];
  /** 16-step lanes ("x" hit, "o" accent / open, "." rest). */
  kick: string;
  snare: string;
  hat: string;
  /** Bass: per step, semitone offset from the bar's chord root, or null. */
  bass: (number | null)[];
  stab: string;
};

const S = null;
const BEATS: Beat[] = [
  {
    // moombahton, F minor: dembow kick/snare, offbeat skank chords, rolling sub
    name: "dembow",
    bpm: 108,
    bars: 48,
    swing: 0.06,
    root: 41,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    kick: "x...x...x...x...",
    snare: "...x..x....x..x.",
    hat: "..x...x...x...x.",
    bass: [0, S, S, 0, S, S, 12, S, 0, S, S, 0, S, S, 10, S],
    stab: "..x...x...x...x.",
  },
  {
    // dancehall bashment, G minor, 100 bpm, one-drop feel with a half-step bass
    name: "bashment",
    bpm: 100,
    bars: 40,
    swing: 0.1,
    root: 43,
    chords: [[0, 3, 7], [0, 3, 7], [-2, 2, 5], [-4, 0, 3]],
    kick: "x.....x...x.....",
    snare: "....x.......x...",
    hat: "x.x.x.xox.x.x.xo",
    bass: [0, S, S, 0, S, S, 3, S, 5, S, S, 3, S, 0, S, S],
    stab: "....x.......x..x",
  },
  {
    // electro moombah, A minor, 112 bpm, four-on-the-floor with a pumping bass
    name: "electro",
    bpm: 112,
    bars: 48,
    swing: 0,
    root: 45,
    chords: [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -2, 2]],
    kick: "x...x...x...x...",
    snare: "....x.......x...",
    hat: "..x.o.x...x.o.x.",
    bass: [S, S, 0, S, S, S, 0, S, S, S, 0, S, S, S, 12, 0],
    stab: "x..x..x...x..x..",
  },
  {
    // slow tropical dembow, D minor, 96 bpm, plucked chords
    name: "tropical",
    bpm: 96,
    bars: 32,
    swing: 0.08,
    root: 38,
    chords: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [-2, 2, 5]],
    kick: "x...x...x...x...",
    snare: "...x..x....x..x.",
    hat: "x.x.x.x.x.x.x.xo",
    bass: [0, S, S, 7, S, S, 0, S, S, S, 10, S, 12, S, S, S],
    stab: "x..x..x.x..x..x.",
  },
];

/** Section flags for bar `b` of a beat (intro, verse, build, drop, break, drop, outro). */
function arrange(beat: Beat, b: number) {
  const n = beat.bars;
  const B0 = 10; // build starts; the drop lands on bar 12
  const k0 = Math.round(n * 0.62);
  const intro = b < 2;
  const build = b >= B0 && b < B0 + 2;
  const brk = b >= k0 && b < k0 + 4;
  const outro = b >= n - 2;
  const drop = b >= B0 + 2 && !brk;
  return {
    kick: (!intro || b === 1) && !brk && b !== B0 + 1 && !(outro && b === n - 1),
    snare: !intro && !brk,
    roll: build,
    rollBar: b - B0,
    hat: !brk || b % 2 === 1,
    bass: !intro && !build && !brk,
    stab: true,
    lead: drop && (b - B0) % 4 === 3,
    open: intro ? 0.55 + b * 0.2 : build ? 0.6 + (b - B0) * 0.2 : brk ? 0.5 : outro ? 0.55 : drop ? 1 : 0.8,
    horn: b === B0 + 2 || b === k0 + 4,
  };
}

const beatSeconds = (beat: Beat) => (beat.bars * 16 * 60) / beat.bpm / 4;
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
/** Keep bass notes between C2 and B2 (the sub sits an octave lower). */
const wrapBass = (m: number) => 36 + ((((m - 36) % 12) + 12) % 12);

// ------------------------------------------------------------------ engine

class Radio {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  private input: GainNode | null = null;
  private pre: GainNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private pan: StereoPannerNode | null = null;
  private vol: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private ir: AudioBuffer | null = null;
  private shaper: Float32Array<ArrayBuffer> | null = null;
  private listeners = new Set<Listener>();

  // synth session
  private session: { out: GainNode; fx: GainNode; delay: DelayNode; step: number; next: number; timer: number; beat: Beat } | null = null;
  // file playback
  private el: HTMLAudioElement | null = null;
  private elSrc: MediaElementAudioSourceNode | null = null;
  private elKey = "";

  index = 0;
  playing = false;
  volume = 0.8;
  balance = 0;
  repeat = true;
  shuffle = false;
  crossfade = false;
  eqOn = true;
  preamp = 0;
  eq = EQ_BANDS.map(() => 0);
  preset = "Flat";
  /** Seconds into the track (kept while paused / stopped). */
  private pos = 0;
  /** ctx time at which `pos` was taken while playing. */
  private anchor = 0;
  /** Set when the file can't be played (missing master): falls back to the sample beat. */
  private broken = new Set<string>();

  get track(): Track {
    return TRACKS[this.index] ?? TRACKS[0];
  }

  /** True when the current track plays the synthesized stand-in, not a master. */
  get isSample() {
    const a = this.track.audio;
    return !a || this.broken.has(a);
  }

  /** Track length in seconds. */
  length(i = this.index) {
    const t = TRACKS[i];
    if (!t) return 0;
    if (i === this.index && !this.isSample && this.el && Number.isFinite(this.el.duration) && this.el.duration > 0) return this.el.duration;
    if (t.audio && !this.broken.has(t.audio) && t.seconds) return t.seconds;
    return beatSeconds(BEATS[t.beat % BEATS.length]);
  }

  get time() {
    if (!this.isSample && this.el && this.elKey === this.track.audio) return this.el.currentTime || 0;
    if (!this.playing || !this.ctx) return this.pos;
    return Math.min(this.length(), this.pos + (this.ctx.currentTime - this.anchor));
  }

  on(fn: Listener) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((f) => f());
  }

  /** Build the graph. Called from a user gesture (play) or lazily by windows that need the analyser. */
  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC({ latencyHint: "playback" });
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.pre = ctx.createGain();
    this.pre.gain.value = this.dbToGain(this.preamp);
    let node: AudioNode = this.pre;
    this.input.connect(this.pre);
    this.eqNodes = EQ_BANDS.map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? "lowshelf" : i === EQ_BANDS.length - 1 ? "highshelf" : "peaking";
      b.frequency.value = f;
      b.Q.value = EQ_Q;
      b.gain.value = this.eqOn ? this.eq[i] : 0;
      node.connect(b);
      node = b;
      return b;
    });
    this.pan = ctx.createStereoPanner();
    this.pan.pan.value = this.balance;
    this.vol = ctx.createGain();
    this.vol.gain.value = this.volume * this.volume;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.78;
    this.analyser.minDecibels = -92;
    this.analyser.maxDecibels = -18;
    node.connect(this.pan).connect(this.vol).connect(this.analyser).connect(ctx.destination);

    // shared buffers for the synth
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const irLen = Math.floor(ctx.sampleRate * 1.8);
    this.ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = this.ir.getChannelData(c);
      for (let i = 0; i < irLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.2);
    }
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 3.2);
    }
    this.shaper = curve;
    return ctx;
  }

  private dbToGain(db: number) {
    return Math.pow(10, db / 20);
  }

  // ---------------------------------------------------------------- transport

  toggle() {
    this.playing ? this.pause() : this.play();
  }

  play() {
    const ctx = this.ensure();
    void ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.anchor = ctx.currentTime;
    if (this.pos >= this.length() - 0.05) this.pos = 0;
    this.start(this.pos);
    this.emit();
  }

  pause() {
    if (!this.playing) return;
    this.pos = this.time;
    this.playing = false;
    this.halt(0.04);
    this.emit();
  }

  stop() {
    this.playing = false;
    this.pos = 0;
    this.halt(0.06);
    if (this.el) this.el.currentTime = 0;
    this.emit();
  }

  next() {
    this.go(this.pick(1), true);
  }

  prev() {
    // classic player behaviour: past 3 s, "previous" restarts the track
    if (this.time > 3) {
      this.seekTo(0);
      return;
    }
    this.go(this.pick(-1), true);
  }

  /** Jump to track i; keeps playing state unless `play` says otherwise. */
  select(i: number, play = true) {
    this.go(((i % TRACKS.length) + TRACKS.length) % TRACKS.length, play);
  }

  // ---------------------------------------------------------------- playlist (the play order)

  /** Track indexes in playlist order. The Playlist Editor edits it; next / prev walk it. */
  queue: number[] = TRACKS.map((_, i) => i);

  setQueue(q: number[]) {
    this.queue = q.filter((i) => i >= 0 && i < TRACKS.length);
    this.emit();
  }

  /** Position of the current track in the playlist (or -1 when it was removed from it). */
  get position() {
    return this.queue.indexOf(this.index);
  }

  /** Total length of the playlist in seconds. */
  get total() {
    return this.queue.reduce((a, i) => a + this.length(i), 0);
  }

  private pick(d: number) {
    const q = this.queue.length ? this.queue : TRACKS.map((_, i) => i);
    const n = q.length;
    if (this.shuffle && n > 1) {
      let k = this.index;
      while (k === this.index) k = q[Math.floor(Math.random() * n)];
      return k;
    }
    const at = q.indexOf(this.index);
    if (at < 0) return q[d > 0 ? 0 : n - 1];
    return q[(at + d + n) % n];
  }

  private go(i: number, play: boolean) {
    const was = this.playing;
    const fade = this.crossfade && was ? 1.6 : 0.03;
    if (was) this.halt(fade);
    this.playing = false;
    this.index = i;
    this.pos = 0;
    this.kbps = null;
    if (this.autoEq) {
      const s = this.eqByTrack.get(i);
      this.eq = s ? s.eq.slice() : this.eq;
      if (s) {
        this.preamp = s.preamp;
        this.preset = s.preset;
      }
      this.applyEq(false);
    }
    if (play || was) {
      this.playing = true;
      const ctx = this.ensure();
      void ctx.resume();
      this.anchor = ctx.currentTime;
      this.start(0, this.crossfade && was ? 1.6 : 0);
    }
    this.emit();
  }

  seek(frac: number) {
    this.seekTo(Math.max(0, Math.min(1, frac)) * this.length());
  }

  seekTo(sec: number) {
    const t = Math.max(0, Math.min(this.length() - 0.05, sec));
    if (!this.isSample && this.el) {
      this.el.currentTime = t;
      this.pos = t;
      this.emit();
      return;
    }
    this.pos = t;
    if (this.playing && this.ctx) {
      this.halt(0.02);
      this.anchor = this.ctx.currentTime;
      this.start(t);
    }
    this.emit();
  }

  private ended() {
    const q = this.queue;
    const last = !q.length || q.indexOf(this.index) === q.length - 1;
    if (!this.shuffle && last && !this.repeat) {
      this.stop();
      return;
    }
    this.go(this.pick(1), true);
  }

  // ---------------------------------------------------------------- settings

  /** performance.now() of the last volume / balance change (the LCD shows the value for a moment). */
  volAt = -1e9;
  balAt = -1e9;

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    this.volAt = performance.now();
    if (this.vol && this.ctx) this.vol.gain.setTargetAtTime(this.volume * this.volume, this.ctx.currentTime, 0.015);
    this.emit();
  }

  setBalance(v: number) {
    this.balance = Math.max(-1, Math.min(1, Math.abs(v) < 0.06 ? 0 : v));
    this.balAt = performance.now();
    if (this.pan && this.ctx) this.pan.pan.setTargetAtTime(this.balance, this.ctx.currentTime, 0.015);
    this.emit();
  }

  /** AUTO: remember the EQ per track and bring it back when that track plays again. */
  autoEq = false;
  private eqByTrack = new Map<number, { eq: number[]; preamp: number; preset: string }>();

  setAutoEq(on: boolean) {
    this.autoEq = on;
    if (on) this.remember();
    this.emit();
  }

  private remember() {
    if (this.autoEq) this.eqByTrack.set(this.index, { eq: this.eq.slice(), preamp: this.preamp, preset: this.preset });
  }

  setEq(i: number, db: number) {
    this.eq[i] = Math.max(-12, Math.min(12, Math.round(db * 2) / 2));
    this.preset = "";
    this.applyEq();
  }

  setPreamp(db: number) {
    this.preamp = Math.max(-12, Math.min(12, Math.round(db * 2) / 2));
    this.applyEq();
  }

  setEqOn(on: boolean) {
    this.eqOn = on;
    this.applyEq();
  }

  applyPreset(name: string) {
    const p = name === "Flat" ? FLAT : EQ_PRESETS[name];
    if (!p) return;
    this.eq = p.slice();
    this.preset = name;
    this.applyEq();
  }

  private applyEq(store = true) {
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.eqNodes.forEach((n, i) => n.gain.setTargetAtTime(this.eqOn ? this.eq[i] : 0, t, 0.02));
      this.pre?.gain.setTargetAtTime(this.dbToGain(this.eqOn ? this.preamp : 0), t, 0.02);
    }
    if (store) this.remember();
    this.emit();
  }

  // ---------------------------------------------------------------- stream info (honest readouts)

  /** Bitrate of the current master in kbit/s (from its size and length); null for the sample beat. */
  kbps: number | null = null;

  /** Sample rate in kHz once the audio graph exists. */
  get khz() {
    return this.ctx ? Math.round(this.ctx.sampleRate / 1000) : null;
  }

  private chL: AnalyserNode | null = null;
  private chR: AnalyserNode | null = null;
  private chBuf: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] | null = null;
  /** 2 when the signal (before the balance control) has different left and right channels, 1 when not. */
  channels(): 1 | 2 | 0 {
    if (!this.playing || !this.ctx || !this.input) return 0;
    if (!this.chL) {
      const split = this.ctx.createChannelSplitter(2);
      this.chL = this.ctx.createAnalyser();
      this.chR = this.ctx.createAnalyser();
      this.chL.fftSize = this.chR.fftSize = 1024;
      this.input.connect(split);
      split.connect(this.chL, 0);
      split.connect(this.chR!, 1);
      this.chBuf = [new Float32Array(1024), new Float32Array(1024)];
    }
    const [l, r] = this.chBuf!;
    this.chL.getFloatTimeDomainData(l);
    this.chR!.getFloatTimeDomainData(r);
    let diff = 0, level = 0;
    for (let i = 0; i < l.length; i++) {
      diff = Math.max(diff, Math.abs(l[i] - r[i]));
      level = Math.max(level, Math.abs(l[i]), Math.abs(r[i]));
    }
    if (level < 1e-4) return 0;
    return diff > 1e-3 ? 2 : 1;
  }

  setRepeat(on: boolean) {
    this.repeat = on;
    this.emit();
  }

  setShuffle(on: boolean) {
    this.shuffle = on;
    this.emit();
  }

  setCrossfade(on: boolean) {
    this.crossfade = on;
    this.emit();
  }

  // ---------------------------------------------------------------- analysis

  /** Byte spectrum (0..255 per bin). Returns false when nothing is playing (the array is zeroed). */
  spectrum(into: Uint8Array<ArrayBuffer>) {
    if (!this.analyser || !this.playing) {
      into.fill(0);
      return false;
    }
    this.analyser.getByteFrequencyData(into);
    return true;
  }

  /** Waveform, -1..1. */
  waveform(into: Float32Array<ArrayBuffer>) {
    if (!this.analyser || !this.playing) {
      into.fill(0);
      return false;
    }
    this.analyser.getFloatTimeDomainData(into);
    return true;
  }

  private bins: Uint8Array<ArrayBuffer> | null = null;
  /** n log-spaced band levels 0..1 (for LCD bars). */
  levels(n: number, into: Float32Array) {
    if (!this.analyser || !this.playing) {
      into.fill(0);
      return into;
    }
    if (!this.bins) this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(this.bins);
    const nyq = (this.ctx?.sampleRate ?? 48000) / 2;
    const lo = 45, hi = 11000;
    for (let i = 0; i < n; i++) {
      const f0 = lo * Math.pow(hi / lo, i / n);
      const f1 = lo * Math.pow(hi / lo, (i + 1) / n);
      const a = Math.floor((f0 / nyq) * this.bins.length);
      const b = Math.max(a + 1, Math.floor((f1 / nyq) * this.bins.length));
      let m = 0;
      for (let j = a; j < b; j++) m = Math.max(m, this.bins[j]);
      // floor out the noise and tilt up the highs, so the bars dance like a hardware analyzer
      into[i] = Math.max(0, Math.min(1, ((m / 255 - 0.22) / 0.72) * (0.85 + (0.8 * i) / n)));
    }
    return into;
  }

  // ---------------------------------------------------------------- sources

  /** Start the current track at `at` seconds. */
  private start(at: number, fadeIn = 0) {
    const ctx = this.ensure();
    const src = this.track.audio;
    if (src && !this.broken.has(src)) {
      this.startFile(src, at);
      return;
    }
    const beat = BEATS[this.track.beat % BEATS.length];
    const out = ctx.createGain();
    out.gain.setValueAtTime(fadeIn ? 0.0001 : 1, ctx.currentTime);
    if (fadeIn) out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + fadeIn);
    // per-session glue: compressor, reverb send, tempo delay
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    const makeup = ctx.createGain();
    makeup.gain.value = 1.25;
    comp.connect(makeup).connect(out).connect(this.input!);
    const dry = ctx.createGain();
    dry.connect(comp);
    const verb = ctx.createConvolver();
    verb.buffer = this.ir;
    const verbIn = ctx.createGain();
    verbIn.gain.value = 0.22;
    verbIn.connect(verb).connect(comp);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = (60 / beat.bpm) * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const dlp = ctx.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 2600;
    delay.connect(dlp).connect(fb).connect(delay);
    dlp.connect(comp);
    const stepDur = 60 / beat.bpm / 4;
    const step = Math.floor(at / stepDur);
    const sess = {
      out,
      fx: dry,
      delay,
      step,
      next: ctx.currentTime + 0.05 + (step * stepDur - at),
      timer: 0,
      beat,
      verbIn,
    };
    this.session = sess;
    const tick = () => {
      if (this.session !== sess) return;
      while (sess.next < ctx.currentTime + 0.14) {
        if (sess.step >= beat.bars * 16) {
          window.clearInterval(sess.timer);
          const wait = Math.max(0, (sess.next - ctx.currentTime) * 1000);
          window.setTimeout(() => this.session === sess && this.ended(), wait);
          return;
        }
        const swing = sess.step % 2 === 1 ? beat.swing * stepDur : 0;
        this.voice(beat, sess.step, sess.next + swing, dry, verbIn, delay);
        sess.next += stepDur;
        sess.step++;
      }
    };
    tick();
    sess.timer = window.setInterval(tick, 25);
  }

  private startFile(src: string, at: number) {
    const ctx = this.ensure();
    if (!this.el || this.elKey !== src) {
      this.el?.pause();
      this.elSrc?.disconnect();
      const el = new Audio();
      el.crossOrigin = "anonymous";
      el.preload = "auto";
      el.src = src;
      el.addEventListener("ended", () => this.el === el && this.ended());
      el.addEventListener("error", () => {
        // missing or unplayable master: honest fallback to the sample beat
        this.broken.add(src);
        if (this.el === el && this.playing) this.start(0);
        this.emit();
      });
      el.addEventListener("loadedmetadata", () => {
        this.emit();
        // real bitrate from the file size and its length (no number is shown for the sample beat)
        fetch(src, { method: "HEAD" })
          .then((r) => Number(r.headers.get("content-length")))
          .then((bytes) => {
            if (this.el === el && bytes > 0 && el.duration > 0) {
              this.kbps = Math.round((bytes * 8) / el.duration / 1000);
              this.emit();
            }
          })
          .catch(() => {});
      });
      this.elSrc = ctx.createMediaElementSource(el);
      this.elSrc.connect(this.input!);
      this.el = el;
      this.elKey = src;
    }
    if (Math.abs(this.el.currentTime - at) > 0.25) this.el.currentTime = at;
    void this.el.play().catch(() => {});
  }

  /** Silence whatever is playing (fade in seconds). */
  private halt(fade: number) {
    const s = this.session;
    if (s && this.ctx) {
      window.clearInterval(s.timer);
      const t = this.ctx.currentTime;
      s.out.gain.cancelScheduledValues(t);
      s.out.gain.setValueAtTime(Math.max(0.0001, s.out.gain.value), t);
      s.out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, fade));
      window.setTimeout(() => s.out.disconnect(), (fade + 0.2) * 1000);
    }
    this.session = null;
    this.el?.pause();
  }

  // ---------------------------------------------------------------- instruments

  private voice(beat: Beat, step: number, t: number, dry: AudioNode, verb: AudioNode, delay: AudioNode) {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const f = arrange(beat, bar);
    const chord = beat.chords[bar % beat.chords.length];
    const at = (lane: string) => lane[s] !== "." && lane[s] !== undefined;
    if (f.kick && at(beat.kick)) this.kick(t, s === 0 ? 1 : 0.86, dry);
    if (f.snare && at(beat.snare)) this.snare(t, 0.62, dry, verb);
    if (f.roll && s % (f.rollBar === 1 && s >= 8 ? 1 : f.rollBar === 1 ? 2 : 4) === 0) this.snare(t, 0.16 + ((f.rollBar * 16 + s) / 32) * 0.42, dry, verb);
    if (f.hat && at(beat.hat)) this.hat(t, beat.hat[s] === "o", dry);
    if (f.hat && s % 4 === 2 && beat.hat[s] === ".") this.hat(t, false, dry, 0.12);
    const b = beat.bass[s];
    if (f.bass && b !== null && b !== undefined) this.bass(t, wrapBass(beat.root + chord[0]) + b, (60 / beat.bpm / 4) * 1.6, dry);
    if (f.stab && at(beat.stab)) this.stab(t, chord.map((c) => beat.root + 12 + c), f.open, dry, verb);
    if (f.lead && (s === 8 || s === 11 || s === 14)) this.lazer(t, s === 14 ? 0.12 : 0.08, dry, delay);
    if (f.horn && s === 0) this.horn(t, 60 / beat.bpm / 4, beat.root + 24, dry, verb);
  }

  private noiseSrc(t: number, dur: number) {
    const n = this.ctx!.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    n.start(t, Math.random() * 0.5);
    n.stop(t + dur);
    return n;
  }

  private env(t: number, peak: number, attack: number, decay: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }

  private kick(t: number, v: number, out: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(155, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.1);
    const g = this.env(t, 0.95 * v, 0.003, 0.38);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.45);
    const n = this.noiseSrc(t, 0.02);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2500;
    n.connect(hp).connect(this.env(t, 0.16 * v, 0.001, 0.012)).connect(out);
  }

  private snare(t: number, v: number, out: AudioNode, verb: AudioNode) {
    const ctx = this.ctx!;
    const n = this.noiseSrc(t, 0.22);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2300;
    bp.Q.value = 0.7;
    const g = this.env(t, 0.55 * v, 0.002, 0.16);
    n.connect(bp).connect(g);
    g.connect(out);
    g.connect(verb);
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(230, t);
    o.frequency.exponentialRampToValueAtTime(170, t + 0.06);
    const og = this.env(t, 0.38 * v, 0.002, 0.09);
    o.connect(og).connect(out);
    o.start(t);
    o.stop(t + 0.14);
  }

  private hat(t: number, open: boolean, out: AudioNode, v = 0.22) {
    const ctx = this.ctx!;
    const n = this.noiseSrc(t, open ? 0.3 : 0.06);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7200;
    const pan = ctx.createStereoPanner();
    pan.pan.value = 0.25;
    n.connect(hp).connect(this.env(t, open ? v * 0.8 : v, 0.001, open ? 0.24 : 0.035)).connect(pan).connect(out);
  }

  private bass(t: number, midi: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const f = mtof(midi);
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = f / 2; // the sub an octave under the growl, so small speakers still hear the line
    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = f;
    saw.detune.value = 6;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 5;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + dur);
    const sg = ctx.createGain();
    sg.gain.value = 0.22;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
    g.gain.setTargetAtTime(0.32, t + 0.02, 0.06);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.03);
    sub.connect(g);
    saw.connect(lp).connect(sg).connect(g);
    g.connect(out);
    sub.start(t);
    saw.start(t);
    sub.stop(t + dur + 0.2);
    saw.stop(t + dur + 0.2);
  }

  private stab(t: number, notes: number[], open: number, out: AudioNode, verb: AudioNode) {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 2;
    const top = 700 + 3400 * open;
    lp.frequency.setValueAtTime(top, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, top * 0.3), t + 0.16);
    const g = this.env(t, 0.075, 0.004, 0.2);
    lp.connect(g);
    g.connect(out);
    g.connect(verb);
    notes.forEach((m, k) => {
      for (const det of [-9, 9]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = mtof(m);
        o.detune.value = det + k * 2;
        const p = ctx.createStereoPanner();
        p.pan.value = det < 0 ? -0.45 : 0.45;
        o.connect(p).connect(lp);
        o.start(t);
        o.stop(t + 0.3);
      }
    });
  }

  private lazer(t: number, v: number, out: AudioNode, delay: AudioNode) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(2400, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;
    bp.Q.value = 0.9;
    const g = this.env(t, v, 0.002, 0.2);
    o.connect(bp).connect(g);
    g.connect(out);
    g.connect(delay);
    o.start(t);
    o.stop(t + 0.25);
  }

  /** The dancehall airhorn: bap bap bap baaap. */
  private horn(t: number, step: number, midi: number, out: AudioNode, verb: AudioNode) {
    const ctx = this.ctx!;
    const hits: [number, number][] = [[0, 1], [2, 1], [4, 2], [7, 7]];
    for (const [at, len] of hits) {
      const s = t + at * step;
      const dur = len * step * 0.92;
      const sh = ctx.createWaveShaper();
      sh.curve = this.shaper;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1500;
      bp.Q.value = 0.6;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 320;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.07, s + 0.012);
      g.gain.setValueAtTime(0.07, s + dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      sh.connect(bp).connect(hp).connect(g);
      g.connect(out);
      g.connect(verb);
      for (const [mult, det] of [[1, -12], [1, 10], [1.5, 0], [2, 4]] as [number, number][]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(mtof(midi) * mult * 0.94, s);
        o.frequency.exponentialRampToValueAtTime(mtof(midi) * mult, s + 0.05);
        o.detune.value = det;
        o.connect(sh);
        o.start(s);
        o.stop(s + dur + 0.02);
      }
    }
  }
}

export const radio = new Radio();
