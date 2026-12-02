# Copy changes from live v1

The homepage copy comes from the live v1 homepage (meetroger.ai), word for word, in
`src/data/home-v1.ts` and `src/data/curation-examples.ts`. Lines that differ from v1:

| Where | v1 | This build | Why |
|---|---|---|---|
| Loop, step 4 title | Approve The Ideas | Approve the ideas | Sentence case (writing rules) |
| Price, trial line | Your first two Cora Curations are free. Payment starts no earlier than week 3. | adds "Cancel anytime." | The brief's pricing line |
| Section title | Cora Curation Examples | Cora Curation examples | Sentence case |
| Section title | (none; v1 uses tabs) | How Roger works | The loop needs a heading once it is not tabs |
| Hero card line | (not on v1 hero) | We ask for your card when your first Cora Curation is ready. | From Peter's hero sketches |
| Hero glass panes | (new) | Cora Curation examples, the four loop steps, a week counter, a Zack report with placeholders | Decorative; every line is v1 wording or a placeholder |
| Closing | See what your first two Cora Curations bring. Level up your use of AI Agents Now. | first sentence only | The second line breaks the writing rules |

## Second pass: less text (James, 30 Nov)

| Where | Before | Now |
|---|---|---|
| Hero | Headline, sub-line, button, link, card line | Headline, Get Started, See how it works. No card line anywhere |
| Under the hero | The three problem statements | The v1 hero sub-line, on its own: "Roger makes your AI agents smarter every week, with battle-tested ideas that have already worked for real people in the network." |
| How it works (homepage) | Four steps, Use, Collect, Curate, Deploy | "Two AI agents do the work": Zack (every Sunday, reviews your week) and Cora (every Monday, picks your three ideas), one line each, then "You say yes to the ones you like, and your AI agents set them up." with a link to /how-it-works |
| Cora Curation examples | v1 summary, copy note and full prompt shown | One-sentence summary per example and the copy button; the playbook shows one step at a time |
| It compounds | v1 line with "Six months in..." | "Three ideas a week. Each one you set up stays set up." |
| Control | v1 sub-lines | Shorter sub-lines; "Turn sharing off any time." |
| Questions | Seven | Five on the homepage; all on /faq |
| Bricks | On the hero, the loop and the compounding chapter | None on the homepage |

## Peter's five changes (email, 2 Dec 2026)

1. **Real estate hero.** Headline: "The easy button for Real Estate AI." No sub-line. The chapter under the
   hero restates the problem: "Brokers and agents know AI matters. Most haven't yet invested in it at the
   level they need. Roger makes it easy: three battle-tested ideas for your AI agents, every Monday."
   Search and share title, description and social card rewritten for real estate.
2. **Bricks inside "It compounds".** The wall builds as you scroll the held chapter: three bricks a week,
   week 1 to 26, 78 in all, beside the count. Point at a brick (or tap it, or use the arrow keys) and its
   idea shows in an ink highlight, like olddogs.ai. The 78 short use cases are in `src/data/home-v1.ts`
   (`wallIdeas`): illustrative, five to eight words each, for Peter to review.
3. **Speed and phones first.** No fade-ins anywhere; text is there at first paint. Questions open with no
   script (native details). With scripts off the page is fully readable and nothing is held. On phones a
   chapter is only as tall as its content.
4. **How it works, for ChatGPT-level users.** Homepage and /how-it-works now lead with the onboarding path:
   sign up (self-serve or a group call, arranged after sign-up), set up Grok Bot, Zack reviews your week,
   Cora picks your ideas, use it daily, improve weekly. Plus a sub-head, the definition of a Cora Curation
   (v1 FAQ wording) and "Works with any AI agent" (v1 FAQ wording).
5. **Proof and consistency.** The four live v1 testimonials are on the homepage (Peter has six; the other
   two go in `clearedTestimonials` when he sends them). /faq is now the live v1 FAQ word for word. Monthly
   only everywhere (the one-at-a-time plan is gone from /terms, /how-it-works and the FAQ); "Cora Curation"
   replaces "Monday list"; "plus applicable tax" replaces "plus HST"; currency codes follow amounts; Zack
   files are version 2.0, as on /zack; the /about letter is Peter's live letter, with no initials
   placeholder; the "Draft" label is gone from the legal pages.
