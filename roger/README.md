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

A day on the sky. The homepage runs from late morning in the hero to night at the close, one chapter
to a framed window of sky, each as tall as what it says. Cards are ivory paper set in thin frosted
glass. Mona Sans throughout. Light is the default; dark (the same sky at night) is the visitor's
choice from the header. Tokens are at the top of `src/app/v3.css`; the chapter styles are in
`src/app/bands.css` and the hero in `src/app/hero3.css`. Assets are listed in `docs/site/v3/assets.md`.

## What is here

| Route | What |
| --- | --- |
| `/` | Hero (four glass houses and a few bricks on the day sky), the problem, What Roger does for you, What agents say, Cora Curation examples, It compounds (the brick wall), You decide what Zack shares, price, questions, close |
| `/how-it-works` | The six onboarding steps, Zack, Cora, the anatomy of an idea, the first two weeks, and a band for people with no AI agent |
| `/faq`, `/about` | The live v1 FAQ; Peter's letter |
| `/zack`, `/zack/[agent]` | The free Zack run: pick an agent, email, run-once prompt, paste the report back, hand off with `zack={token}` |
| `/start` | The hand-over to the Roger app's sign-up form (see below) |
| `/library` | The library layout with a snapshot of 27 live rows. Not linked from the header or footer |
| `/privacy`, `/terms` | The legal pages |
| `/signin`, `/getstarted` | Forward to the Roger app (`siteConfig.appUrl`) unless `ROGER_LIVE=1` |
| `/pricing`, `/agents`, `/apply` | Redirects, as on live v1 |
| `sitemap.xml`, `robots.txt`, share card, icon | Anything that is not production is noindex |

## Where things live

- `src/data/v3-copy.ts`: public copy, the testimonials, the questions with their audience tags.
- `src/data/home-v1.ts`: homepage copy taken from live v1, the price lines and the 78 wall ideas.
- `src/data/legal.ts`, `src/data/zack.ts`, `src/data/config.ts`: legal text, the Zack files, prices, flags, the app's address.
- `src/components/v3/`: every block. `src/components/site-header.tsx`, `site-footer.tsx`: header and footer.

## Speed and scripts

- Everything on every page is in the HTML at first paint and readable with scripts off: no fade-ins,
  the questions are native `<details>`, the phone menu is a `<details>` too.
- The hero is HTML and CSS. The glass houses are clipped to a house shape (`clip-path`) over a
  blurred backdrop; three of them step through a few states on a CSS clock. Under reduced motion,
  or with scripts off, each shows its first state.
- The brick wall (`sky-sections/compound-meter.tsx`) is drawn on the server in two layouts (13 bricks
  to a row on a desk, 8 on a phone so the held chapter fits the screen) and its labels are CSS (`:hover` with a mouse, `:focus` on a tap).
  With scripts off the finished wall shows. With scripts on it waits empty until a small script
  (`wall-live.ts`, loaded by `wall-loader.tsx` as the chapter comes near) lays it as the visitor
  scrolls and adds the second-tap and tap-outside close, the arrow keys and the lean.
- The hero sky is preloaded at the size the screen needs.
- What is left of the script is mostly React and Next itself (about 440 KB of the 500 KB a phone
  fetches; about 150 KB compressed).

## Sign-up hand-over

The Roger app owns sign-up (`/start`), sign-in (`/signin`) and the AI agent setup (`/getstarted`).
Every start button on this site goes to `/start?path=&cur=` and carries `ref`, `zack` and `utm`.
Here, `/start` is a short page (first two Cora Curations free, when the card is asked for and
charged) with one button, "Continue to sign up", into `${siteConfig.appUrl}/start` with the same
query. Once the site is merged into the app, the app's own routes answer and these go.

## Porting into `MeetRogerAI/roger`

1. Copy `src/components/v3/`, `src/app/v3.css`, `src/app/bands.css`, `src/app/hero3.css`,
   `src/data/v3-copy.ts`, `src/data/home-v1.ts`, `src/data/curation-examples.ts`,
   `src/data/sample-ideas.ts`, `src/data/legal.ts` and the page folders. Import the three
   stylesheets from `globals.css`, as here. Every block is self-contained: its markup, its copy
   import and its class names.
2. This design replaces the live site's night and ground tokens with the sky system at the top
   of `v3.css`. That is a change to the shared `globals.css` and needs Peter's agreement. Copy
   `public/sky/`, `public/sky2/`, `public/bricks/`, `public/renders/` and `public/og/` too.
3. Merge `src/data/config.ts` and `src/data/zack.ts` into the existing files; they are stand-ins.
4. Put the header and footer behind `siteConfig.flags.v3Mode`, and keep `navFor(path)` for the
   unlisted pages.
5. **Leave out what the app already has:** `src/app/start/`, `src/components/v3/app-link.tsx`,
   `src/app/geo/` and the `/signin` and `/getstarted` redirects in `next.config.ts`. The app's
   own sign-up, sign-in and setup pages answer instead. The currency default should come from
   the existing `price.tsx` logic.
6. `src/app/zack-actions.ts` validates and returns a token but stores nothing. Wire the
   `free_runs` insert and the rate limit by IP and email where the comment says.
7. The homepage testimonials read `clearedTestimonials` in `src/data/v3-copy.ts`; feed it the
   cleared rows from the database if they move there.

## Decisions taken in the design, for Peter’s review

- **The design system changed.** The v3 spec says to keep the live tokens (near-black night
  chapters, copper on links and buttons). This build follows the Roger style guide instead: sky,
  ivory and glass.
- **The library rows are a snapshot.** `src/data/library-sample.ts` holds 27 rows copied from the
  live public library so the page has content. Do not port that file; the live page reads
  `use_cases` and its count from the database. The page leads with examples from outside real
  estate, so it is not linked from the header or footer.
- **Start action.** The spec sends every start button to `/start`, so that is what the buttons do.
- **Sample data.** Idea 1 on /how-it-works uses the prototype's own scores, tiles, playbook and time
  working, reworded for real estate.
- **The mark is a stand-in**, not a logo: a magnifying glass over one brick.
- **The playbook preface** says "my agent system". It is the fixed `v3.playbookPreface` setting,
  shown word for word.
- **Wednesday on `/how-it-works`** does not mention the stats email, which is B2. Turn on
  `flags.statsEmail` when it ships. The group session line is behind `flags.groupSession`.

## Still needed from Peter

- `public/media/peter.jpg` and `public/media/peter-signature.svg`. Drop them in and they appear;
  until then /about shows his facts and his name as the signature.
- The model provider and its position on training, if the privacy page should name them.
- The four Zack files are not in this repo, so the download links 404 on the preview. They resolve
  on the live site at `/zack/zack-the-collector-{agent}.md`.
