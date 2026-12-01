/**
 * WLZR.TV content: real, official Major Lazer material, each source checked on 2026-11-30.
 *
 * Music   TRACKS: official releases as 30-second Apple previews (streamed, never stored), each with its
 *         Apple Music link and the "provided courtesy of iTunes" credit Apple asks for. When &SONS sends
 *         masters, point `audio` at the file and set `preview: false`. If a file can't play, the player
 *         falls back to a synthesized beat and says "SAMPLE AUDIO".
 * Video   YOUTUBE: official uploads from @majorlazer / MajorLazerVEVO. public/video/manifest.json holds the
 *         WLZR.TV station loops (mp4 + webm + poster).
 * Merch   public/merch/manifest.json, built from the official store by tools/merch_import.py
 *         (tools/merch_store.json lists the products, prices, sizes and links).
 * Tour    SHOWS: announced dates with their official ticket links; past dates drop off by themselves.
 * Links   STORE_URL is the shop: the official store.
 *
 * Nothing here is invented: no made-up titles, prices or dates.
 */

export const RECORD = { artist: "Major Lazer", title: "Shock The System" };

/** Shop: the official Major Lazer store (linked from majorlazer.com). */
export const STORE_URL: string | null = "https://majorlazer.merchtable.com/";

export type Track = {
  title: string;
  artist: string;
  album: string;
  year: number | null;
  /** Audio file in public/ or a URL. Null plays the synthesized sample beat (`beat`). */
  audio: string | null;
  /** True for a 30-second store preview (labelled PREVIEW, with an Apple Music link as Apple requires). */
  preview: boolean;
  /** Length to show before the file has loaded. */
  seconds: number | null;
  /** Where to hear the whole track. */
  link: string | null;
  /** Cover art. */
  art: string | null;
  /** Which synthesized sample beat stands in if the audio can't be played. */
  beat: number;
};

/**
 * Official Major Lazer releases, newest first, then the classics: 30-second previews streamed from Apple
 * (iTunes Search API, checked 2026-11-30; previews "provided courtesy of iTunes", each linked to its Apple
 * Music page). Swap `audio` for the masters when &SONS sends them and set `preview: false`.
 */
export const TRACKS: Track[] = [
  { title: "RoTATe wiTh aMeRiCa FOsTeR, sKiLLiBeNg aNd bEAM (feat. BEAM)", artist: "Major Lazer, Diplo, America Foster & Skillibeng", album: "Single", year: 2026, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2f/f7/eb/2ff7eb33-cb13-3604-8098-90644b051e0e/mzaf_7519699436976475887.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/rotate-with-america-foster-skillibeng-and-beam-feat-beam/6791731897?i=6791731901&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7a/58/d0/7a58d0f2-78a3-b155-24ee-e8a1267d8585/4788.jpg/600x600bb.jpg", beat: 0 },
  { title: "pAPi wiTH tOKisCha", artist: "Diplo, Major Lazer & Tokischa", album: "Single", year: 2026, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7d/ce/74/7dce744d-7a1c-4da6-ca3f-d5318c12f240/mzaf_11049710981606683154.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/papi-with-tokischa/6778983191?i=6778983192&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/d5/2f/d0/d52fd03b-686b-3d41-d67f-6e9c070f2398/4621.jpg/600x600bb.jpg", beat: 1 },
  { title: "Champagne", artist: "Major Lazer & Machel Montano", album: "Single", year: 2026, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bc/20/de/bc20de47-9bb3-34f9-5876-a63cf36f3f51/mzaf_5852087214575017575.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/champagne/1875592283?i=1875592285&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2b/92/ff/2b92ff37-1dd9-0f98-f559-fa5e1c96c44f/4290.jpg/600x600bb.jpg", beat: 2 },
  { title: "No Place Like Home", artist: "Major Lazer, Nelly Furtado & Davido", album: "Official FIFA World Cup 2026™ Album", year: 2026, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/10/79/af/1079af60-d680-e982-9cae-4f35ab624d1c/mzaf_11560920881160874842.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/no-place-like-home/6776010591?i=6776010605&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/68/4a/84/684a84c9-f6e3-ca17-d516-ee01a88c32ca/26UMGIM68511.rgb.jpg/600x600bb.jpg", beat: 3 },
  { title: "GUAYANDO (Lykke Li Remix)", artist: "Major Lazer", album: "Single", year: 2026, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4b/e5/64/4be564b9-8eb2-8ba0-8c19-855f61f87c8d/mzaf_17295756308757995163.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/guayando-lykke-li-remix/1890543530?i=1890543532&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2e/e7/2a/2ee72a56-05ea-2181-fc5f-1f50fb78defd/4436.jpg/600x600bb.jpg", beat: 0 },
  { title: "BRUK DOWN", artist: "Major Lazer, Parris Goebel, America Foster & SadBoi", album: "Single", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fb/41/10/fb411057-f754-89ff-3a84-857a3300dd73/mzaf_12237352949101923248.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/bruk-down/1843487849?i=1843487853&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/96/78/76/967876b6-9240-6148-e9ed-2482761c20f4/3883.jpg/600x600bb.jpg", beat: 1 },
  { title: "GANGSTA (feat. Kybba)", artist: "Major Lazer, Diplo & Busy Signal", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ae/87/c3/ae87c390-c334-c097-392d-26e16a05dec5/mzaf_17737058069695652129.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/gangsta-feat-kybba/1851530697?i=1851530704&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 2 },
  { title: "GOAT (feat. America Foster & Bunji Garlin)", artist: "Major Lazer & Diplo", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/28/1d/c4/281dc4f7-0a85-f7de-392f-c7ccff95dc8b/mzaf_15937627448466625668.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/goat-feat-america-foster-bunji-garlin/1851530697?i=1851530722&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 3 },
  { title: "GUAYANDO (feat. Tokischa)", artist: "Major Lazer & Diplo", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a6/5d/0b/a65d0ba9-9a53-f738-f339-64ade85380c1/mzaf_4899147641426793035.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/guayando-feat-tokischa/1851530697?i=1851530725&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 0 },
  { title: "PEPPA POT (feat. America Foster)", artist: "Major Lazer & Diplo", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/87/20/00/8720009e-eb38-6a7f-e453-d90ae1a81bfe/mzaf_4760691921337790158.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/peppa-pot-feat-america-foster/1851530697?i=1851530915&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 1 },
  { title: "JUMP & TWIST (feat. America Foster & DJ Chipman)", artist: "Major Lazer & Diplo", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cd/87/a7/cd87a794-749d-7e48-f57a-af7444800191/mzaf_11503600707886808176.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/jump-twist-feat-america-foster-dj-chipman/1851530697?i=1851530715&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 2 },
  { title: "PENDULUM (feat. America Foster)", artist: "Major Lazer & Diplo", album: "GYALGEBRA", year: 2025, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b6/62/2f/b6622fea-d8ac-9c44-0582-8169c0a47041/mzaf_631939472012515537.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/pendulum-feat-america-foster/1851530697?i=1851530921&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c8/3a/0e/c83a0eb6-beae-f06c-6a8c-c218fbad6ec2/4123.jpg/600x600bb.jpg", beat: 3 },
  { title: "Lean On (feat. MØ)", artist: "Major Lazer & DJ Snake", album: "Peace Is The Mission", year: 2015, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e9/c0/83/e9c0838a-f9b7-a01b-4584-96fc38f7fcaa/mzaf_2723029957561025168.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/lean-on-feat-m%C3%B8/1694819032?i=1694819214&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b9/80/28/b98028a2-1567-1247-6813-d167ef8c99dd/653738277321_Cover.jpg/600x600bb.jpg", beat: 0 },
  { title: "Cold Water (feat. Justin Bieber & MØ)", artist: "Major Lazer", album: "Major Lazer Essentials", year: 2016, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3e/4d/df/3e4ddf3d-cb6f-4cc7-a60d-eac3a31e1afe/mzaf_8466016942916919678.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/cold-water-feat-justin-bieber-m%C3%B8/1696374407?i=1696374411&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/69/83/83/698383c4-289f-7e64-ea47-1c4f9e08ab5e/653738397029_Cover.jpg/600x600bb.jpg", beat: 1 },
  { title: "Light It Up (Remix) [feat. Nyla & Fuse ODG]", artist: "Major Lazer", album: "Major Lazer Essentials", year: 2015, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ac/e8/1a/ace81ab9-911e-6a61-3c56-e10be883460a/mzaf_3165111588661871178.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/light-it-up-remix-feat-nyla-fuse-odg/1696374407?i=1696374413&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/69/83/83/698383c4-289f-7e64-ea47-1c4f9e08ab5e/653738397029_Cover.jpg/600x600bb.jpg", beat: 2 },
  { title: "Watch Out For This (Bumaye) [feat. Busy Signal, The Flexican & FS Green]", artist: "Major Lazer", album: "Major Lazer Essentials", year: 2013, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f5/a6/22/f5a622ac-b5d4-81d0-32cd-c0db432bd066/mzaf_9861878427539705808.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/watch-out-for-this-bumaye-feat-busy-signal-the/1696374407?i=1696374417&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/69/83/83/698383c4-289f-7e64-ea47-1c4f9e08ab5e/653738397029_Cover.jpg/600x600bb.jpg", beat: 3 },
  { title: "Pon De Floor (feat. Vybz Kartel)", artist: "Major Lazer", album: "Major Lazer Essentials", year: 2009, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cc/15/ee/cc15ee19-1e04-6754-2aaf-17f0ec59fbdd/mzaf_15188079649668589036.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/pon-de-floor-feat-vybz-kartel/1696374407?i=1696374420&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/69/83/83/698383c4-289f-7e64-ea47-1c4f9e08ab5e/653738397029_Cover.jpg/600x600bb.jpg", beat: 0 },
  { title: "Powerful (feat. Ellie Goulding & Tarrus Riley)", artist: "Major Lazer", album: "Peace Is The Mission", year: 2015, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cb/eb/8c/cbeb8c85-d95f-8696-8127-aa0a99b0a268/mzaf_3521861957382598715.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/powerful-feat-ellie-goulding-tarrus-riley/1694819032?i=1694819216&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b9/80/28/b98028a2-1567-1247-6813-d167ef8c99dd/653738277321_Cover.jpg/600x600bb.jpg", beat: 1 },
  { title: "Know No Better (feat. Travis Scott, Camila Cabello & Quavo)", artist: "Major Lazer", album: "Know No Better - EP", year: 2017, audio: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9a/4a/5a/9a4a5a50-cc47-1034-993a-e8d0eec34538/mzaf_14753118177619502695.plus.aac.p.m4a", preview: true, seconds: 30, link: "https://music.apple.com/us/album/know-no-better-feat-travis-scott-camila-cabello-quavo/1697546785?i=1697546786&uo=4", art: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/9f/db/1a/9fdb1a60-13e4-270a-696c-58f458d46228/653738386528_Cover.jpg/600x600bb.jpg", beat: 2 },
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

/**
 * Official videos from Major Lazer's own YouTube channel (@majorlazer) and MajorLazerVEVO, each id checked
 * with YouTube oEmbed on 2026-11-30. Titles are the uploads' own, without the artist prefix.
 * Current: the 2025-26 releases and recent sets. Archive: the classics.
 */
const YOUTUBE: { title: string; youtube: string; seconds?: number; shelf?: "current" | "archive" }[] = [
  { title: "RoTATe wiTh aMeRiCa FOsTeR, sKiLLiBeNg aNd bEAM (Official Dance Video)", youtube: "eGWCwMAuOkE", seconds: 178, shelf: "current" },
  { title: "pAPi wiTH tOKisCha (Official Video)", youtube: "vTxXMO7WVds", seconds: 132, shelf: "current" },
  { title: "BRUK DOWN feat. Parris Goebel, America Foster, SadBoi (Official Video)", youtube: "SjEpBsqHl2Y", seconds: 217, shelf: "current" },
  { title: "Champagne with Machel Montano", youtube: "bmuJAdbFuFo", seconds: 145, shelf: "current" },
  { title: "GANGSTA ft. Busy Signal & Kybba (Official Audio)", youtube: "wJ-ybTlbU5E", seconds: 132, shelf: "current" },
  { title: "Live at Coachella 2026 (Full Set)", youtube: "eifPgda7oKc", seconds: 3466, shelf: "current" },
  { title: "Long Feng Art Car at Burning Man 2026 (Full Set)", youtube: "3U9HeaUqElQ", seconds: 5139, shelf: "current" },
  { title: "Road To Coachella", youtube: "cPw8_tvWs2I", seconds: 2452, shelf: "current" },
  { title: "At the Olympics Closing Ceremony", youtube: "BN91PbAk_1s", seconds: 336, shelf: "current" },
  { title: "Lean On (feat. MØ) with DJ Snake [Official 4K Music Video]", youtube: "YqeW9_5kURI", seconds: 179, shelf: "archive" },
  { title: "Cold Water (feat. Justin Bieber & MØ) [Official Lyric Video]", youtube: "a59gmGkq_pw", seconds: 189, shelf: "archive" },
  { title: "Light It Up (feat. Nyla & Fuse ODG) (Remix) [Official 4K Music Video]", youtube: "r2LpOUwca94", seconds: 170, shelf: "archive" },
  { title: "Powerful with Ellie Goulding (feat. Tarrus Riley) [Official 4K Music Video]", youtube: "o6b9JpBFjd4", seconds: 208, shelf: "archive" },
  { title: "Know No Better (feat. Travis Scott, Camila Cabello & Quavo) [Official Music Video]", youtube: "Sgp0WDMH88g", seconds: 226, shelf: "archive" },
  { title: "Watch Out for This (Bumaye) [Official Video]", youtube: "6hGza1pWZ_E", seconds: 208, shelf: "archive" },
];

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

const FILE_VIDEOS = rowsFrom(videoManifests).map((r): Video => ({
  slug: r.slug,
  title: r.title || r.slug,
  seconds: typeof r.seconds === "number" ? r.seconds : null,
  src: `video/${r.slug}.mp4`,
  webm: `video/${r.slug}.webm`,
  poster: `video/${r.slug}.webp`,
  youtube: null,
  shelf: r.shelf === "archive" ? "archive" : "current",
}));
const YT_VIDEOS = YOUTUBE.map((y, i): Video => ({
  slug: `yt-${i}`,
  title: y.title,
  seconds: y.seconds ?? null,
  src: null,
  webm: null,
  poster: `https://i.ytimg.com/vi/${y.youtube}/hqdefault.jpg`,
  youtube: y.youtube,
  shelf: y.shelf ?? "archive",
}));

/** Current shelf: the official videos, then the WLZR.TV station loops. Archive: the classics. */
export const VIDEOS: Video[] = [
  ...YT_VIDEOS.filter((v) => v.shelf === "current"),
  ...FILE_VIDEOS,
  ...YT_VIDEOS.filter((v) => v.shelf === "archive"),
];

// ---------------------------------------------------------------- merch

/** The official store's ranges (no hats or sweats on sale right now). */
export const CATS = ["T-Shirts", "Vinyl & CDs", "Accessories"] as const;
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
  /** Store price in USD, if known. */
  price: number | null;
};

type MerchRow = { slug: string; category: string; title: string; detail?: string; url?: string; price?: number; sizes?: string[] };
const merchManifests = import.meta.glob<MerchRow[]>("../public/merch/manifest*.json", { eager: true, import: "default" });

export const PRODUCTS: Product[] = rowsFrom(merchManifests)
  .filter((r) => (CATS as readonly string[]).includes(r.category))
  .map((r) => ({
    slug: r.slug,
    category: r.category as Category,
    title: r.title || r.slug,
    detail: r.detail ?? "",
    image: `merch/${r.slug}.webp`,
    thumb: `merch/${r.slug}-sm.webp`,
    sizes: Array.isArray(r.sizes) && r.sizes.length ? r.sizes : null,
    url: typeof r.url === "string" ? r.url : null,
    price: typeof r.price === "number" ? r.price : null,
  }));

export const productsIn = (cat: Category | null) => PRODUCTS.filter((p) => !cat || p.category === cat);
export const firstCategory = (): Category => CATS.find((c) => productsIn(c).length) ?? "T-Shirts";

// ---------------------------------------------------------------- tour

export type Show = {
  /** Show day, YYYY-MM-DD (dates in the past drop off the list on their own). */
  iso: string;
  date: string;
  /** Short date for tight displays. */
  short: string;
  city: string;
  venue: string;
  tickets: string | null;
  /** Add-on merch for this date. Falls back to STORE_URL. */
  merch: string | null;
  /** One line of extra detail for the tour window. */
  note: string | null;
};

/**
 * Announced dates, checked 2026-11-30 against Apple Music Concerts (Bandsintown data, the source of
 * majorlazer.com's tour widget) and each event's own site; ticket links are the official ones those sites
 * give. The four the deck drew are all real; Miami was announced since.
 */
const ALL_SHOWS: Show[] = [
  { iso: "2026-12-02", date: "Dec. 2, 2026", short: "DEC 02", city: "Miami Beach, USA", venue: "Faena Art Music Series", tickets: "https://e.givesmart.com/events/QmM/", merch: null,
    note: "Faena Miami Beach, during Miami Art Week." },
  { iso: "2026-12-30", date: "Dec. 30, 2026", short: "DEC 30", city: "Kabupaten Badung, Indonesia", venue: "Finns Beach Club", tickets: "https://nye2026.finnsbeachclub.com/", merch: null,
    note: "Major Lazer Soundsystem at the FINNS NYE Festival, Bali." },
  { iso: "2026-12-31", date: "Dec. 31, 2026", short: "DEC 31", city: "Melbourne, Australia", venue: "New Year's at the Bowl 2026", tickets: "https://moshtix.com.au/v2/event/new-years-at-the-bowl/199647", merch: null,
    note: "Headlining the Sidney Myer Music Bowl." },
  { iso: "2027-01-01", date: "Jan. 1, 2027", short: "JAN 01", city: "Sydney, Australia", venue: "Field Day 2027", tickets: "https://moshtix.com.au/v2/event/field-day-2027/199201?skin=FD27", merch: null,
    note: "The Domain, Sydney." },
  { iso: "2027-02-27", date: "Feb. 27, 2027", short: "FEB 27", city: "Christchurch, New Zealand", venue: "Electric Avenue Music Festival 2027", tickets: "https://www.ticketmaster.co.nz/electric-avenue-music-festival-tickets/artist/3916919", merch: null,
    note: "Hagley Park. Sold out; a final release is for Christchurch residents only." },
];

const today = new Date().toISOString().slice(0, 10);
const upcoming = ALL_SHOWS.filter((s) => s.iso >= today);
export const SHOWS: Show[] = upcoming.length ? upcoming : ALL_SHOWS;
