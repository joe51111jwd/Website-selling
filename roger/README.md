# Roger marketing site (v3)

The public marketing site for Roger (meetroger.ai): Part A of the v3 spec, v1.1. Built as a working
preview on the same stack as `MeetRogerAI/roger` (Next.js App Router, React 19, Tailwind 4,
TypeScript) and laid out on the same paths, so it ports file for file.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

Next is pinned to 16.4.6, not the 16.4.1 the spec names: 16.4.1 has a published security advisory
and refuses to start a dev server until it is upgraded. Peter's repo should take the same patch.

## The look

Grainy daylight sky, ivory UI, wash and stack. Light mode is ivory under a day sky. Dark mode is
the same sky at night. It follows the visitor's system and can be switched from the header.

- **Sky.** One real sky photograph (Poly Haven `kloofendal_48d_partly_cloudy_puresky`, CC0),
  cropped and graded twice: day toward Day Sky `#3D67D7`, night toward Night Navy `#061B41` with
  Cloud Gold on the cloud tops. Film grain is baked in. Plates are in `public/sky/`.
- **Bricks.** Rendered in Blender (Cycles): ivory, stone and sky-glazed bricks with bevelled
  edges. A low warm sun from the side, the sky filling the shade, a soft bounce from the front,
  and a ground that catches the shadow. 65 frames with alpha in `public/bricks/`, played on a
  canvas as you scroll, plus seven single bricks in `public/bricks/sprite/` that drift in the hero.
  In dark mode the canvas cools and dims them.
- **Buttons** are deep navy on ivory and on the wash, and snow white on the sky. There is no
  copper. Quiet buttons are paper with a hairline. Links take a Day Sky tint.
- **One change of pace.** The privacy section is charcoal with a single sheet of paper on it.
- **Shadows** come from three tokens (`--sh-1` to `--sh-3`): soft, layered and close, in the
  colour of the surface they fall on. Things that float in the sky cast none.
- **Two stills** in `public/renders/`, also rendered in Blender: a magnifying glass over seven
  bricks (Zack's seven days, at night) and three ivory bricks lifted out of a blue field (Cora's
  three picks).
- **8px corners** on cards, inputs, buttons and tiles. Mona Sans throughout.
- Tokens are at the top of `src/app/v3.css`.

## What is here

| Route | What |
| --- | --- |
| `/` | Hero on the sky, the problem, the weekly loop in three steps, then the wash: a Monday list, the bricks, the price. Then Zack controls, Peter's letter, questions, close |
| `/agents` | The same blocks for people who already run agents. Start buttons carry `path=agents` |
| `/how-it-works` | Six chapters, each with its own look: the week on a sky that runs from night to morning, Zack as a bento, Cora beside a photograph of the pool, the anatomy of an idea as a document on charcoal, the first two weeks on the wash, and a short band for people with no AI agent |
| `/pricing`, `/faq`, `/about` | As specified in A.7, A.9 and A.10 |
| `/zack`, `/zack/[agent]` | The free Zack run: pick an agent, email, run-once prompt, paste the report back, hand off with `zack={token}` |
| `/library` | The library layout with a filter, filled with a snapshot of 27 rows from the live public library, and the new band |
| `/privacy`, `/terms` | Drafts covering every point in A.13 |
| `sitemap.xml`, `robots.txt`, social card, icon | v3 versions. Anything that is not production is noindex |

## Where things live

- `src/data/v3-copy.ts`: every line of public copy, and the questions with their audience tags.
- `src/data/sample-ideas.ts`: the sample Monday list, with names removed.
- `src/data/legal.ts`, `src/data/zack.ts`, `src/data/config.ts`: legal text, the Zack files, prices and flags.
- `src/components/v3/`: every block. `src/app/v3.css`: every style the blocks need.
- `src/components/site-header.tsx`, `site-footer.tsx`: the v3 header and footer.

## The scroll story

1. **Hero.** The headline is centred in the open blue with one button. Three Monday idea cards,
   a line from Zack's report and six loose bricks drift around it, slowly and all the time, and
   the sky itself moves. On a phone they gather under the button.
2. **The problem.** Two centred lines that take their ink as you scroll.
3. **One loop, every week.** Three equal steps, numbered: Sunday, Monday, install. Each has a
   sky panel with a small piece of the product on it.
4. **The wash.** The page lightens into Sky Wash `#6DAFEE` and three idea cards rise into place.
   Each opens a pull-out sheet: description, four tiles, paste to install, Cora's five scores,
   the playbook, and how the time was worked out.
5. **It compounds.** Three bricks to start, three more each week, one week at a time to week 3
   (9 to 12), then a run to week 26 (78 to 81). The camera pulls back as the wall grows.
6. **Price.** Three quiet cards settle on the wash: the two free lists, monthly (marked), one
   list at a time. One button underneath.
7. **Privacy.** Charcoal. One sheet of paper with a sample report on it; a line crosses the sheet
   as you scroll and every name, address and amount it passes becomes a placeholder.
8. **The letter.** Peter's letter on paper beside his portrait, on stone.
9. Questions, a close back on the sky, and a footer whose wordmark is cut from the sky.

Nothing moves under `prefers-reduced-motion`: the hero is still, the bricks are two stills and the report shows placeholders only. The sheet is a native dialog: it
traps focus, closes on Escape and returns focus to the card. Toggles are buttons with
`aria-pressed`; the accordion exposes `aria-expanded`.

## Explorations

`public/explore/` is a board of eight other homepage directions, for comparison with the current
one: open `/explore/index.html`. Each is a still of the top of the homepage at 1440 by 900, drawn
in CSS and SVG with nothing rendered, and each shows "it compounds" a different way (a tower of
lit windows, a seed spiral, a type poster, a front page, a tally chart, a fan of cards, a sunrise,
a drawer of folders). They are comps, not built pages. Delete the folder before porting.

## Porting into `MeetRogerAI/roger`

1. Copy `src/components/v3/`, `src/app/v3.css`, `src/data/v3-copy.ts`, `src/data/sample-ideas.ts`,
   `src/data/legal.ts` and the page folders. Import `v3.css` from `globals.css`.
2. This design replaces the live site's night and ground tokens with the sky system at the top
   of `v3.css`. That is a change to the shared `globals.css` and needs Peter's agreement. Copy
   `public/sky/` and `public/bricks/` too.
3. Merge `src/data/config.ts` and `src/data/zack.ts` into the existing files; they are stand-ins.
4. Put the header and footer behind `siteConfig.flags.v3Mode`, and keep `navFor(path)` for the
   unlisted pages.
5. **Delete the preview-only pieces:** `src/app/start/`, `src/app/signin/`, `src/app/getstarted/`,
   `src/components/handoff-stub.tsx` and `src/app/geo/`. They exist so the preview's buttons land
   somewhere. The currency default should come from the existing `price.tsx` logic.
6. `src/app/zack-actions.ts` validates and returns a token but stores nothing. Wire the
   `free_runs` insert and the rate limit by IP and email where the comment says.
7. `Monday` takes `ideas`. Feed it the play chosen in the admin; with an empty list the section
   is absent, as the spec requires. `Testimonials` reads `clearedTestimonials`; feed it the
   cleared rows. It is absent today because none are cleared.

## Decisions taken in the design, for Peter to confirm

- **The design system changed.** The v3 spec says to keep the live tokens (near-black night
  chapters, copper on links and buttons). This build follows the Roger style guide instead: sky,
  ivory, wash. Copper is gone; buttons are navy or snow white. The spec's data palette (five bar colours, level colours) is not
  used; score bars are one Day Sky tint and bricks are ivory, stone and sky glaze.
- **The copy was cut.** Most lines in `src/data/v3-copy.ts` are shorter than the spec's draft copy
  (A.14). The two headlines, the trial line, the card line, the button labels, the letter and
  every question and answer are unchanged.
- **The privacy section has no switches.** It shows the placeholders happening on a sample report
  (the names, address and amount in it are invented) and keeps the spec's three points.
- **The library rows are a snapshot.** `src/data/library-sample.ts` holds 27 rows copied from the
  live public library so the preview page has content. Do not port that file; the live page
  reads `use_cases` and its count from the database.
- **Three steps, not four.** The loop is Sunday, Monday, install. "Set up your AI agents" became
  one line under the loop with a link to the startup page.
- **Start action.** The style guide describes "a short form plus a setup call". The spec sends
  every start button to `/start`, so that is what the buttons do.
- **Prices are written the spec's way** (US$200 / month USD, CA$280 / month CAD, card and charge
  date stated), not the shorter "$200 a month or $100 a run".
- **The Monday block shows three ideas, not one.** The spec asks for one admin-chosen play. If
  only one play is chosen the block works with one.
- **Sample data.** Ideas 1 and 3 use the prototype's own scores, tiles, playbook and time working,
  reworded for real estate. Idea 2 ("Who's waiting on me?") had no prototype play behind it, so its
  playbook and five scores are placeholders; its 38 minutes is from the anonymized note. The "why
  it fits you" lines on all three are written for the sample.
- **The mark is a placeholder**, not a logo: a magnifying glass over one brick.
- **Footer link** reads "For people who run AI agents", so the footer passes the vocabulary rule.
- **The playbook preface** says "my agent system". It is the fixed `v3.playbookPreface` setting,
  shown word for word.
- **Wednesday on `/how-it-works`** does not mention the stats email, which is B2. Turn on
  `flags.statsEmail` when it ships. The group session line is behind `flags.groupSession`.

## Still needed from Peter

- The edited letter. Only the two paragraphs that are still true are shown.
- `public/media/peter.jpg` and `public/media/peter-signature.svg`. Drop them in and they appear;
  until then the page shows the "PK" avatar and a set signature.
- Cleared testimonials that mention Cora or Roger.
- The model provider and its position on training, for the privacy page (marked in the text).
- A read of the privacy and terms drafts.
- The four Zack files are not in this preview, so the download links 404 here. They resolve on the
  live site at `/zack/zack-the-collector-{agent}.md`.
