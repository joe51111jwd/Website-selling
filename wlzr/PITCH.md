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
| Heads match the mockups, one per band member | The crew photo players from the PSDs: Diplo = Video, America = Music, Walshy = Merch, Ape = Tour. The art is untouched. Only the glass is cut out so the screens are live. Responsive sets up to 2400px for sharp 2x displays. |
| Scalable and interactive, controls working on mobile and desktop | Every painted button is a live hotspot, with larger touch targets on phones. The screen UIs are laid out in each picture's own pixel space, so they stay aligned at any size. |
| Heads are more than a button: player and window work in tandem | Choosing in the head updates the window, and acting in the window updates the head. On desktop, windows dock beside their head, move with it when it's dragged, snap Winamp-style, and stay above the footer and clear of the icons. |
| Audio: track list and play/stop on the player | The dome is a classic media-player main window: 7-segment time, scrolling "1. Major Lazer - Rotate (1:46) ***" title, kbps/kHz and stereo readouts, live spectrum, volume and balance, track list, full transport, EQ/PL buttons. PLAYLIST opens the classic green-on-black playlist editor (ADD / REM / SEL / MISC / LIST OPTS). EQUALIZER opens the 10-band EQ with preamp, ON/AUTO and the classic presets, all on the real WebAudio chain. VISUALS has classic / spectrum / scope / lazer modes. Double-click a title bar to window-shade it. |
| Video: list on the player, video in its own window (plus an archive) | The visor shows the list, a live mirror of the picture, progress and time; the D-pad and FILES / VIEW / OPTIONS work. The deck p3 Video Player window has Current / Archive shelves. YouTube ids are supported. |
| Merch: categories and cycling thumbnails on the player, full pictures in the window | Left lens: categories. Right lens: cycling product thumbnails. The deck p6 product window has a big photo, details, sizes and Shop (the "Pleasure portal" link). |
| Tour: dates on the player, links to tickets and add-on merch | The visor lists the deck's four dates with TICKETS. The tour window has the details, Tickets and Add-on merch. |
| Mobile: the control part stays on screen, the face is cropped, content goes full screen | Each section docks only the head's control band, full width, and the content gets the rest. Video is full-bleed, as on deck p10. Merch photos and the tour list are large. Works in portrait and landscape, with safe areas respected. |
| Creative details like the desktop icons | Win98 selection and focus states, a CRT flicker on hover, arrow-key navigation, rubber-band selection on the empty desktop. |

## Keyboard

1 to 4 open the sections, A opens every head, Esc closes the front window. While a player is open: Z previous, X play, C pause, V stop, B next, Up/Down volume, Left/Right seek, J jump to a track or video (they drive the Video Player when it is the front window).

## Sample content (labeled "SAMPLE" on the site) and what &SONS still needs to send

Everything editable is in `src/data.ts` and the manifests in `public/merch/` and `public/video/`.

| Section | Shown now | Swap in |
| --- | --- | --- |
| Music | "Rotate" (from the deck) plus "Sample beat 02" to "04", playing a synthesized sample beat (`src/radio.ts`) | Masters: set `audio` on each track in `TRACKS` (file in `public/` or a URL). The EQ, spectrum and visualizer follow the file. |
| Video | Station loops rendered in Blender (`public/video/`) | Rows in `public/video/manifest.json` (mp4 + webm + poster), or YouTube ids in `YOUTUBE`. Add `"shelf": "archive"` for older videos. |
| Merch | Photoreal Blender product shots of sample items, printed with the client's own logo files only | Product photos as `public/merch/<slug>.webp` (1600px) and `<slug>-sm.webp` (480px), rows in `manifest.json`, an optional per-item `url`, and `STORE_URL` for the Pleasure portal. |
| Tour | The four dates drawn on the deck's tour visor | `tickets` and `merch` links on each row in `SHOWS`. |

No prices, release dates or song titles have been invented.

## Tools

- `tools/brand/build.sh`: regenerates every brand SVG from `_feedback/`.
- `tools/heads_measure.py`, `tools/heads_build.py`: find each screen's glass in the full-res crew art, cut it out, and write the responsive head images and `public/heads/heads.json`.
- `tools/blender/`: the product shots and video loops (Blender 5.3 via the `bpy` module, Cycles). See `tools/blender/README.md`.
