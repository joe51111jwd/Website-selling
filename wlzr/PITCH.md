# WLZR.TV: Major Lazer's pirate station (round 2)

A white desktop with MAJOR LAZER, WLZR.TV, four pixel icons (Tour, Videos, Music, Merch) and the green SHOCK THE
SYSTEM bar, for *Shock The System*. Each icon opens a band member's head as a Winamp-style player. Each head is
the control center for its section, and works together with its own pop-out window. Built from the &SONS deck
(`MajorLazer_WLZR_Ver02_2026-10-27.pdf`: p1 to p7 desktop, p8 to p11 mobile) and Vanessa's Nov 19 notes.

Vite + TypeScript, no framework. `npm ci`, `npm run dev` (port 5201), `npm run build` (outputs `dist/` with
relative paths). `?noboot` skips the intro and `?boxes` shows the screen and hotspot outlines on the heads.

## Vanessa's Nov 19 notes, point by point

| Note | Where it stands |
| --- | --- |
| Use the provided assets for MAJOR LAZER, WLZR.TV and the globe | Vector SVGs extracted from the client's own files (`_feedback/originals/`), rebuilt by `tools/brand/build.sh`. The WLZR.TV mark is the deck's own pixel bitmap, drawn as exact pixel rectangles. |
| New Major Lazer lockup plus the Shock The System logo, in the deck's placements | The italic offset-shadow wordmark from `MAJOR_LAZER+GLOBES_Updated` (the same art as the deck) on top, in deck blue. SHOCK + THE SYSTEM from `SHOCK_NewType_FinalLockup` in the green footer. The stacked globe lockup appears on no deck page, so it is not used. |
| Heads match the mockups, one per band member | The crew photo players from the PSDs, one per member of the current lineup: Diplo = Video, America Foster = Music, Walshy Fire = Merch, Ape Drums = Tour. The art is untouched. Only the glass is cut out so the screens are live. Responsive sets up to 2400px for sharp 2x displays. |
| Scalable and interactive, controls working on mobile and desktop | Every painted button is a live hotspot, with larger touch targets on phones. The screen UIs are laid out in each picture's own pixel space, so they stay aligned at any size. |
| Heads are more than a button: player and window work in tandem | Choosing in the head updates the window, and acting in the window updates the head. On desktop, windows dock beside their head, move with it when it's dragged, snap Winamp-style, and stay above the footer and clear of the icons. |
| Audio: track list and play/stop on the player | The dome is a classic media-player main window: 7-segment time, scrolling "1. Major Lazer, Diplo, America Foster & Skillibeng - RoTATe ... (0:30) ***" title, kbps/kHz and stereo readouts, live spectrum, volume and balance, track list, full transport, EQ/PL buttons. PLAYLIST opens the classic green-on-black playlist editor (ADD / REM / SEL / MISC / LIST OPTS). EQUALIZER opens the 10-band EQ with preamp, ON/AUTO and the classic presets, all on the real WebAudio chain. VISUALS has classic / spectrum / scope / lazer modes. Double-click a title bar to window-shade it. America's speaker cones pump with the low end of whatever is playing. |
| Video: list on the player, video in its own window (plus an archive) | The visor shows the list, a live mirror of the picture, progress and time; the D-pad and FILES / VIEW / OPTIONS work. The deck p3 Video Player window has Current / Archive shelves. Official videos play in a YouTube embed that reports its time and length back to the visor; if YouTube ever refuses to play one in an embed, the window shows a Watch on YouTube card instead. |
| Merch: categories and cycling thumbnails on the player, full pictures in the window | Left lens: categories. Right lens: cycling product thumbnails. The deck p6 product window has a big photo, price, details, the real size run and Shop, which opens that product in the official store (the "Pleasure portal"). |
| Tour: dates on the player, links to tickets and add-on merch | The visor lists the announced dates (the deck's four plus Miami) with TICKETS, scrolling when there are more than four. The tour window has the details, official ticket links and Add-on merch. |
| Mobile: the control part stays on screen, the face is cropped, content goes full screen | Each section docks only the head's control band and the content gets the rest: music and video at the bottom as on deck p10, merch and tour at the top. Phones on their side put the band on the left and the content on the right; portrait tablets get the same docked layout. The merch photo shrinks to keep the name, price and Shop on screen. Small keys in the screens get a finger-sized reach. The globe stacks the music and video heads over the home screen, as on deck p11. Safe areas respected. |
| Creative details like the desktop icons | Win98 selection and focus states, a CRT flicker on hover, arrow-key navigation, rubber-band selection on the empty desktop. One click on an open section's icon puts it away. On phones, the room under the playlist shows the classic analyzer. |

## Keyboard

1 to 4 open the sections, A opens every head, Esc closes the front window. While a player is open: Z previous, X play, C pause, V stop, B next, Up/Down volume, Left/Right seek, J jump to a track or video (they drive the Video Player when it is the front window).

## Content and sources (all real, checked 2026-11-30)

Everything editable is in `src/data.ts` and the manifests in `public/merch/` and `public/video/`.

| Section | Shown now | Source | Still to come from &SONS |
| --- | --- | --- | --- |
| Lineup | Diplo, Walshy Fire, Ape Drums and America Foster (officially announced 27 Aug 2025 with "GANGSTA") | Band press releases, Jamaica Gleaner, iHeart | |
| Music | 19 official tracks, newest first: RoTATe, pAPi, Champagne, No Place Like Home, BRUK DOWN, the *GYALGEBRA* mixtape, then Lean On, Cold Water, Light It Up and more. Each plays its 30-second Apple preview through the EQ and visualizer, labelled PREVIEW, with a Listen on Apple Music badge for the track and "Previews provided courtesy of iTunes", as Apple's terms ask. No explicit versions. | iTunes Search API (previews streamed, never stored) | Masters for full-length playback: set `audio` and `preview: false` per track. |
| Video | 16 official videos: the 2025-26 releases and recent sets (Coachella 2026, Burning Man 2026) on Current, the classics on Archive, then the two WLZR.TV station loops | @majorlazer and MajorLazerVEVO on YouTube, each id checked | Anything new for *Shock The System*. |
| Merch | 17 products from the official store: 6 tees, 9 records and CDs, 2 bandanas, with store prices (USD), real size runs and product links | majorlazer.merchtable.com; photos rebuilt by `tools/merch_import.py` | Any *Shock The System* merch (the store has none yet). |
| Tour | Dec 2 Miami Beach, Dec 30 Bali (Major Lazer Soundsystem at FINNS), Dec 31 Melbourne, Jan 1 Sydney, Feb 27 Christchurch (sold out), each with its official ticket link. Past dates drop off by themselves. | Apple Music Concerts (Bandsintown data behind majorlazer.com's tour page) and each event's site | Confirm the Christchurch day: one outlet lists 26 Feb. |

*Shock The System* itself is not announced yet: the only public mention is America Foster telling iHeart (20 Sep 2026) it is the album they are making, expected by February 2027. The site says nothing about it beyond the name the deck uses.

## Tools

- `tools/brand/build.sh`: regenerates every brand SVG from `_feedback/`.
- `tools/heads_measure.py`, `tools/heads_build.py`: find each screen's glass in the full-res crew art, cut it out, and write the responsive head images and `public/heads/heads.json`.
- `tools/merch_import.py`: downloads the official store photos listed in `tools/merch_store.json`, trims and squares them, and writes `public/merch/`.
- `tools/blender/`: the WLZR.TV station loops (Blender 5.3 via the `bpy` module, Cycles), plus the earlier sample merch scripts. See `tools/blender/README.md`.
