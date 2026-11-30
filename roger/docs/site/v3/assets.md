# Asset manifest: sky plates

All skies are generated (no stock). Files are in `public/sky2/`, each as a 2560 px WebP and a
1280 px `-sm` WebP. Decorative, so alt text is empty. Regenerate or replace any of them with
Peter's own plates at the same names.

| File | Used for | Prompt (short form) |
|---|---|---|
| day | Hero, footer wordmark | Clear late-morning sky, deep calm cornflower blue, open centre, cumulus along the bottom corners, sun off-camera upper left, 35mm film grain |
| day-b | Spare | Same prompt, second model |
| noon | Problem | Bright midday, high key, pale blue to milky ivory haze, light scattered cumulus |
| above | How Roger works | From above the clouds: a sea of cumulus, warm cream tops, clear sky above |
| golden | Cora Curation examples | Late afternoon golden hour, honey and champagne light on cumulus |
| dawn | It compounds | Pastel peach, apricot and rose light low, powder blue above, pink-gold cloud tops |
| dusk | Control and price | Twilight after sunset, dusty lavender and violet blue, coral light on cloud tops |
| night | Questions, closing, dark-mode hero | Deep blue hour turning to night, navy zenith, faint gold on the highest cloud tops |

Every prompt also says: no horizon, no landscape, no aircraft, no birds, no people, no sun disc,
no text, fine film grain, restrained colour, photoreal.

The hero's bricks and glass are drawn live with three.js (`src/components/v3/sky-hero/scene.ts`),
lit by one sun from the upper left to match the plate.
