/**
 * WLZR.TV content. Edit this file (and the two manifests) when &SONS sends real media.
 *
 * Music   TRACKS below. Set `audio` to a file in public/ ("audio/rotate.mp3") or a full URL and the
 *         players play it through the same EQ / visualizer chain. Until then each track plays the
 *         synthesized sample beat from radio.ts and the display says "SAMPLE AUDIO".
 * Video   public/video/manifest.json: [{ "slug", "title", "seconds", "shelf"?: "archive" }], files
 *         public/video/<slug>.mp4 + <slug>.webp (poster). YouTube links go in YOUTUBE below.
 * Merch   public/merch/manifest.json (or the manifest.*.json fragments): [{ "slug", "category",
 *         "title", "detail" }], photos public/merch/<slug>.webp (1600) and <slug>-sm.webp (480).
 * Tour    SHOWS below. The four dates are the ones drawn on the deck's tour visor.
 * Links   STORE_URL is the shop / "Pleasure portal". Null shows a quiet "opens soon" state.
 *
 * Nothing here is invented band fact: sample rows are named as samples, no prices, no fake titles.
 */

export const RECORD = { artist: "Major Lazer", title: "Shock The System" };

/** Shop / "Pleasure portal". Null until &SONS sends the URL. */
export const STORE_URL: string | null = null;

export type Track = {
  title: string;
  artist: string;
  album: string;
  /** Audio file in public/ or a URL. Null plays the synthesized sample beat (`beat`). */
  audio: string | null;
  /** Which synthesized sample beat stands in while there is no master. */
  beat: number;
};

export const TRACKS: Track[] = [
  { title: "Rotate", artist: RECORD.artist, album: RECORD.title, audio: null, beat: 0 },
  { title: "Sample beat 02", artist: RECORD.artist, album: RECORD.title, audio: null, beat: 1 },
  { title: "Sample beat 03", artist: RECORD.artist, album: RECORD.title, audio: null, beat: 2 },
  { title: "Sample beat 04", artist: RECORD.artist, album: RECORD.title, audio: null, beat: 3 },
];

// ---------------------------------------------------------------- video

export type Video = {
  slug: string;
  title: string;
  /** Length in seconds from the manifest (the player reads the real one once the file loads). */
  seconds: number | null;
  /** H.264 mp4 path or URL. */
  src: string | null;
  /** VP9 webm next to the mp4 (tried first: every browser, headless Chromium included, plays it). */
  webm: string | null;
  poster: string | null;
  /** YouTube video id: plays in an embedded YouTube player instead of a file. */
  youtube: string | null;
  shelf: "current" | "archive";
};

/** Links &SONS sends as YouTube ids go here, e.g. { title: "...", youtube: "dQw4w9WgXcQ", shelf: "archive" }. */
const YOUTUBE: { title: string; youtube: string; shelf?: "current" | "archive" }[] = [];

type VideoRow = { slug: string; title: string; seconds?: number; shelf?: string };
const videoManifests = import.meta.glob<VideoRow[]>("../public/video/manifest*.json", { eager: true, import: "default" });

function rowsFrom<T extends { slug: string }>(files: Record<string, T[]>): T[] {
  // manifest.json wins; fragments (manifest.*.json) fill in anything it lacks
  const names = Object.keys(files).sort((a, b) => Number(b.endsWith("/manifest.json")) - Number(a.endsWith("/manifest.json")));
  const seen = new Set<string>();
  const out: T[] = [];
  for (const n of names) {
    const rows = files[n];
    if (!Array.isArray(rows)) continue;
    for (const r of rows) {
      if (!r || typeof r.slug !== "string" || seen.has(r.slug)) continue;
      seen.add(r.slug);
      out.push(r);
    }
  }
  return out;
}

export const VIDEOS: Video[] = [
  ...rowsFrom(videoManifests).map((r): Video => ({
    slug: r.slug,
    title: r.title || r.slug,
    seconds: typeof r.seconds === "number" ? r.seconds : null,
    src: `video/${r.slug}.mp4`,
    webm: `video/${r.slug}.webm`,
    poster: `video/${r.slug}.webp`,
    youtube: null,
    shelf: r.shelf === "archive" ? "archive" : "current",
  })),
  ...YOUTUBE.map((y, i): Video => ({
    slug: `yt-${i}`,
    title: y.title,
    seconds: null,
    src: null,
    webm: null,
    poster: `https://i.ytimg.com/vi/${y.youtube}/hqdefault.jpg`,
    youtube: y.youtube,
    shelf: y.shelf ?? "archive",
  })),
];

// ---------------------------------------------------------------- merch

export const CATS = ["T-Shirts", "Hats", "Sweats", "Accessories"] as const;
export type Category = (typeof CATS)[number];

export type Product = {
  slug: string;
  category: Category;
  title: string;
  detail: string;
  image: string;
  thumb: string;
  /** Size run for apparel, null for one-size items. */
  sizes: string[] | null;
  /** Per-product shop link. Falls back to STORE_URL. */
  url: string | null;
};

type MerchRow = { slug: string; category: string; title: string; detail?: string; url?: string };
const merchManifests = import.meta.glob<MerchRow[]>("../public/merch/manifest*.json", { eager: true, import: "default" });

const SIZES: Record<Category, string[] | null> = {
  "T-Shirts": ["S", "M", "L", "XL", "XXL"],
  Sweats: ["S", "M", "L", "XL", "XXL"],
  Hats: null,
  Accessories: null,
};

export const PRODUCTS: Product[] = rowsFrom(merchManifests)
  .filter((r) => (CATS as readonly string[]).includes(r.category))
  .map((r) => ({
    slug: r.slug,
    category: r.category as Category,
    title: r.title || r.slug,
    detail: r.detail ?? "",
    image: `merch/${r.slug}.webp`,
    thumb: `merch/${r.slug}-sm.webp`,
    sizes: SIZES[r.category as Category],
    url: typeof r.url === "string" ? r.url : null,
  }));

export const productsIn = (cat: Category | null) => PRODUCTS.filter((p) => !cat || p.category === cat);
export const firstCategory = (): Category => CATS.find((c) => productsIn(c).length) ?? "T-Shirts";

// ---------------------------------------------------------------- tour

export type Show = {
  date: string;
  /** Short date for tight displays. */
  short: string;
  city: string;
  venue: string;
  tickets: string | null;
  /** Add-on merch for this date. Falls back to STORE_URL. */
  merch: string | null;
};

/** The four dates drawn on the deck's tour visor. Tickets and add-on links arrive from &SONS. */
export const SHOWS: Show[] = [
  { date: "Dec. 30, 2026", short: "DEC 30", city: "Kabupaten Badung, Indonesia", venue: "Finns Beach Club", tickets: null, merch: null },
  { date: "Dec. 31, 2026", short: "DEC 31", city: "Melbourne, Australia", venue: "New Years at the Bowl 2026", tickets: null, merch: null },
  { date: "Jan. 1, 2027", short: "JAN 01", city: "Sydney, Australia", venue: "Field Day 2027", tickets: null, merch: null },
  { date: "Feb. 27, 2027", short: "FEB 27", city: "Christchurch, New Zealand", venue: "Electric Avenue Music Festival 2027", tickets: null, merch: null },
];
