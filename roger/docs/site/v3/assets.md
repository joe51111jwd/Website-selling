# Asset manifest: sky plates

All skies are generated (no stock). Files are in `public/sky2/`, each as a 2560 px WebP and a
1280 px `-sm` WebP. Decorative, so alt text is empty. Regenerate or replace any of them with
Peter's own plates at the same names.

| File | Used for | Prompt (short form) |
|---|---|---|
| day | Hero (desktop), price window, footer wordmark, the "78" | Clear late-morning sky, deep calm cornflower blue, open centre, cumulus along the bottom corners, sun off-camera upper left, 35mm film grain |
| day-b | What agents say | Same prompt, second model |
| noon | Problem | Bright midday, high key, pale blue to milky ivory haze, light scattered cumulus |
| above | What Roger does for you | From above the clouds: a sea of cumulus, warm cream tops, clear sky above |
| golden | Cora Curation examples | Late afternoon golden hour, honey and champagne light on cumulus |
| dawn | It compounds | Pastel peach, apricot and rose light low, powder blue above, pink-gold cloud tops |
| dusk | You decide what Zack shares | Twilight after sunset, dusty lavender and violet blue, coral light on cloud tops |
| night | Price, questions, closing, dark-mode hero | Deep blue hour turning to night, navy zenith, faint gold on the highest cloud tops |

Every prompt also says: no horizon, no landscape, no aircraft, no birds, no people, no sun disc,
no text, fine film grain, restrained colour, photoreal.

Phones get the `-sm` plate in the hero (`day-sm`, `night-sm` in dark mode); the hero preloads only
the one its screen width needs.

## Bricks

`public/bricks/wall-cream.webp` and `wall-blue.webp`: one 1x2 brick each, rendered in Blender,
seen straight on from a little above. They make the wall in "It compounds" and float in the hero.
The hero's glass houses are plain HTML and CSS (`src/components/v3/sky-hero/`), with no script.

## Share card

`public/og/roger-easy-button.jpg`: 1200 by 630, about 140 KB. Set in `src/app/layout.tsx`.
