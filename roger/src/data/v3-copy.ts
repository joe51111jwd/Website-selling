// Every line of public v3 copy lives here (spec A.14). Peter edits before launch.
// Rules: no em dashes or en dashes. No hype, no exclamation marks. "AI agent" in full
// on every page except /agents and /zack.

export const trialLine = "Your first two Cora Curations are free. Payment starts no earlier than week 3. Cancel anytime.";
export const cardLine = "We ask for your card when your first Cora Curation is ready.";
export const ctaLong = "Get Started";
export const ctaShort = "Get Started";

// The glass panes that float in the hero: this Monday's Cora Curation, from the live v1 examples.
export const heroPanes = [
  { label: "Cora Curation, idea 1", title: "Phone camera roll to styled Reels" },
  { label: "Cora Curation, idea 2", title: "Daily prospect outreach drafts" },
  { label: "Cora Curation, idea 3", title: "A printed daily paper for the family" },
  { label: "Zack\u2019s report, Sunday", title: "What worked this week, with [names] and [places] removed" },
];

export const home = {
  // Peter, 2 Dec 2026: a hero that speaks to real estate
  headline: "The easy button for Real Estate AI.",
  sub: "Roger makes your AI agents smarter every week, with battle-tested ideas that have already worked for real people in the network.",
  problem: [
    "Everyone is being told to use AI. Almost nobody is told what to use it for.",
    "The people getting real work out of AI agents rarely post how. It involves their clients and their business.",
    "So each person works out the same things alone, a few months apart.",
  ],
  howTitle: "One loop, every week.",
  steps: [
    {
      when: "Sunday",
      title: "Zack reviews your week",
      body: "An AI agent called Zack writes up what worked, with client details removed.",
    },
    {
      when: "Monday",
      title: "Cora picks your three",
      body: "Cora, another AI agent, picks the three ideas that fit you best.",
    },
    {
      when: "Any day",
      title: "Paste to install",
      body: "Press copy. Paste it into your AI agent. It sets itself up.",
    },
  ],
  setupNote: "No AI agents yet? Install a starter team in about half an hour.",
  mondayTitle: "What arrives on Monday",
  mondayLine: "Three ideas, as they arrive. Open one.",
  compoundsTitle: "It compounds",
  compounds: "Each one you set up stays set up. Next Monday, three more.",
  letterLead: "Roger is run by Peter Kuperman.",
  questionsTitle: "Fair questions",
  closing: "Give it two Mondays.",
};

export const agents = {
  headline: "Stop figuring out AI agents alone.",
  sub: "Three plays every Monday, picked from what other heavy users ran last week.",
  stripTitle: "Works with every agent",
  stripLine: "Zack files for Claude, Duet, Grok Bot and Hark. Any other agent adapts one with a single prompt.",
  problem: ["People post the highlight reel, never the playbook.", "So you solve alone what someone else solved last month."],
  steps: [
    {
      when: "Sunday",
      title: "Add Zack",
      body: "He reviews your past seven days and writes up your best plays, with identities removed.",
    },
    {
      when: "Monday",
      title: "Cora picks your three",
      body: "Scored on hours saved, reach, ease to copy, proof and surprise. Never one you already run.",
    },
    {
      when: "Any day",
      title: "Paste to install",
      body: "Paste the playbook into your agent. It rewrites it for its own setup before installing.",
    },
  ],
  mondayLine: "Three plays, as they arrive. Open one.",
  compounds: "Each play you install stays installed. Next Monday, three more.",
  closing: "See what other heavy users ran last week.",
};

export const control = {
  eyebrow: "Privacy",
  title: "You control what leaves your account.",
  points: [
    { lead: "Read every line.", body: "Your Zack's exact instructions are in your dashboard." },
    { lead: "Leave things out.", body: "Skip whole subjects, block names and words, or write your own rules." },
    { lead: "Stop sharing any time.", body: "In your dashboard. Monthly ideas continue. The price becomes US$400 a month." },
  ],
  caption: "Names, addresses and amounts become placeholders before the report leaves your account.",
  link: "How Zack works",
};


export const footerTagline = "Three ideas for your AI agents, every Monday.";
export const faqIntro = "What Zack reads, what leaves your account, when your card is charged.";

// The approved letter still mentions Circles. Until Peter sends the v3 edit, only the
// paragraphs that are still true are shown (spec A.10).
export const letter = {
  greeting: "Hey there,",
  paragraphs: [
    "I\u2019m Peter Kuperman. I run AI agents every day, including my own AI chief of staff, and I deploy them inside companies for a living.",
    "Here is what I kept noticing. The most useful things people do with AI agents never get shared with others. The highlight reel sometimes gets posted. But never the playbook. So everyone is left to work out the same things alone.",
    "I made my first real estate investment at 17 and still own it, 35+ years later. I also spent 18+ years in real estate finance, then built a company that taught children to code and went on to build AI software for businesses. I studied finance and computer science at Penn.",
  ],
  signoff: "Thanks,",
  byline: "Peter Kuperman · First real estate investment at 17 · 18+ years in real estate finance · Finance and computer science, Penn",
};


export const library = {
  title: "The use-case library",
  intro: "Real things people's AI agents did, in our words, each linked to the person's own post. Read from public posts every morning. None of them are Roger clients.",
};

export const hiw = {
  title: "How Roger works",
  sub: "You don\u2019t need to be technical. If you can use ChatGPT, you can use Roger. Here is the whole path, from sign-up to AI agents that get smarter every week.",
  // Peter's onboarding path (email, 2 Dec 2026)
  steps: [
    { n: "1", title: "Sign up", body: "Go self-serve, or join a group call. We arrange the call after you sign up." },
    { n: "2", title: "Set up Grok Bot", body: "Your AI agent. No AI agent yet? The starter team takes about half an hour to install." },
    { n: "3", title: "Zack reviews your week", body: "Each Sunday, Zack, an AI agent, writes up what worked, with private details removed." },
    { n: "4", title: "Cora picks your ideas", body: "Early Monday, Cora, an AI agent, picks the three ideas that fit you best." },
    { n: "5", title: "Use it daily", body: "Say yes to the ideas you like. Your AI agent runs them for you, every day." },
    { n: "6", title: "Improve weekly", body: "Three more ideas every Monday. Each one you set up stays set up." },
  ],
  curation: { term: "A Cora Curation", def: "What arrives each Monday: three ideas picked for you by Cora, each with a full playbook." },
  anyAgent: { term: "Works with any AI agent", def: "Zack has ready-made files for Claude, Duet, Grok Bot and Hark. On any other, one prompt adapts him." },
  timezone: "Times are Toronto time.",
  zack: {
    eyebrow: "Sunday",
    title: "Meet Zack.",
    sub: "An AI agent that runs inside your own AI agent account, once a week.",
    reads: { title: "What he reads", body: "Only your own activity inside your AI agent account, from the past seven days." },
    seven: { label: "days", body: "The past seven days of your own activity. Only that." },
    never: { title: "What he never reads", items: ["Your email", "Your calendar", "Your files"] },
    removes: {
      title: "What he removes",
      rows: [
        { from: "Names and clients", to: "[client]" },
        { from: "Addresses", to: "[address]" },
        { from: "Amounts", to: "[amount]" },
      ],
      note: "And other private details, before the report leaves your account.",
    },
    change: {
      title: "What you can change",
      items: ["Skip whole subjects", "Block words and names", "Share an outline only", "Rules in your own words"],
      note: "Your dashboard shows the exact instructions your Zack runs. You can turn sharing off, and you can delete any weekly report.",
    },
    files: { title: "Read him before you sign up", body: "The Zack files are public." },
  },
  cora: {
    eyebrow: "Monday",
    title: "Then Cora picks three.",
    sub: "Cora scores every play on five things, each out of ten. Then she matches plays to the kind of work your own week shows.",
    chart: "One sample idea, scored.",
    never: ["She never sends you something you already run.", "She never names who a play came from."],
  },
  idea: {
    eyebrow: "What arrives",
    title: "The anatomy of an idea",
    sub: "Every idea arrives as a playbook in the same nine parts. This is a sample, with private details removed.",
    prefaceLabel: "Added to the top of every playbook",
    pasteNote: "The one instruction that tells your AI agent to save the play and schedule it.",
  },
  trial: {
    title: "Your first two weeks",
    steps: [
      { when: "Your first Monday, before it opens", what: "We ask for your card when your first Cora Curation is ready.", chip: "Nothing charged" },
      { when: "Your first Monday", what: "Zack has reviewed your week. Your first Cora Curation arrives.", chip: "Free" },
      { when: "Your second Monday", what: "Your second Cora Curation. We email you what happens next.", chip: "Free" },
      { when: "Your third Monday", what: "Your card is charged with your third Cora Curation, and not before.", chip: "First charge" },
    ],
    note: "Cancel in one click before your third Cora Curation and you pay nothing.",
  },
  noAgent: {
    title: "No AI agent yet?",
    body: "The startup page walks you through installing one and setting up a starter team for real estate. Most people finish in about half an hour.",
    link: "Get started",
  },
};

export const libraryBand = "This is what people post in public. Roger sends you what works in private.";

export const zackPasteWarning =
  "Check your report for client names or private details before pasting. It is read by Roger's team and by Cora, Roger's ranking agent, and is never published.";

export type FaqGroup = "Getting started" | "Zack and privacy" | "Cora and the ideas" | "Price and billing";
export type FaqAudience = "home" | "agents";
export type Faq = { q: string; a: string; group: FaqGroup; on: FaqAudience[] };

// Word for word from the live v1 FAQ (meetroger.ai/faq).
export const faqs: Faq[] = [
  {
    group: "Getting started",
    on: ["home", "agents"],
    q: "I don’t use AI agents yet. Can I start?",
    a: "Yes. The startup page walks you through installing one and setting up a starter team. Most people finish in about half an hour.",
  },
  {
    group: "Getting started",
    on: ["agents"],
    q: "Which AI agents does Roger work with?",
    a: "Every AI agent. Zack has ready-made files for Claude, Duet, Grok Bot and Hark. On any other, one prompt adapts him, or you can upload his report yourself.",
  },
  {
    group: "Getting started",
    on: ["home", "agents"],
    q: "What do I have to do each week?",
    a: "Open your three ideas on Monday and set up the ones you want. Zack runs on his own on Sunday.",
  },
  {
    group: "Zack and privacy",
    on: ["home", "agents"],
    q: "What does Zack read?",
    a: "The past seven days of activity across your AI agent account, including work finished in that time. He also reads the list of what the account has set up, such as its skills, scheduled tasks and connected services, and the notes your AI agent keeps about the Roger ideas it has installed. He skips email, calendar and Drive, chats and projects shared with other people, and other people’s messages. He reads no other account.",
  },
  {
    group: "Zack and privacy",
    on: ["agents"],
    q: "What leaves my account?",
    a: "Two files each week. Zack’s report is a write-up of your most useful plays, which he is instructed to write with names, clients, addresses, amounts and other private details replaced by placeholders. A private matching profile describes your work and your setup in general words, and is not shared with other users. You agree to this when you sign up, and you can turn it off.",
  },
  {
    group: "Zack and privacy",
    on: ["agents"],
    q: "Can I see and change what Zack does?",
    a: "Yes. Your dashboard shows the exact instructions your Zack runs. You can tell him to skip whole subjects, block specific words and names, share an outline only, or follow rules you write yourself.",
  },
  {
    group: "Zack and privacy",
    on: ["home", "agents"],
    q: "Who sees my plays?",
    a: "Other Roger users, without your name or anything that identifies you. A play is described as ‘run by 3 users’, never as yours.",
  },
  {
    group: "Zack and privacy",
    on: ["agents"],
    q: "I compete with other people on Roger. What if I don’t want to share?",
    a: "You decide exactly what Zack shares, down to skipping whole subjects and blocking names. If you switch sharing off completely in your dashboard, your Cora Curation still arrives every Monday and the price becomes US$400 a month (CA$560 in Canada).",
  },
  {
    group: "Zack and privacy",
    on: ["agents"],
    q: "Can I delete what I’ve sent?",
    a: "Yes. You can delete any weekly report from your dashboard.",
  },
  {
    group: "Cora and the ideas",
    on: ["home", "agents"],
    q: "What is a Cora Curation?",
    a: "What arrives each Monday: three ideas picked for you by Cora, each with a full playbook. Cora is the AI agent that ranks every play in Roger.",
  },
  {
    group: "Cora and the ideas",
    on: ["agents"],
    q: "How are my three ideas chosen?",
    a: "Cora scores every play on hours saved, reach, ease to copy, proof and surprise, then matches plays to the kind of work your own week shows. She never sends something you already run.",
  },
  {
    group: "Cora and the ideas",
    on: ["agents"],
    q: "What if an idea doesn’t fit me?",
    a: "Paste it into your AI agent anyway and ask how it would apply to you. Every playbook starts by telling your AI agent to adapt it to your setup.",
  },
  {
    group: "Cora and the ideas",
    on: ["agents"],
    q: "Will an idea work on my AI agent if it came from a different one?",
    a: "Yes. Your own AI agent rewrites the playbook for itself before installing it.",
  },
  {
    group: "Price and billing",
    on: ["home", "agents"],
    q: "What does it cost?",
    a: "US$200 a month, plus tax where it applies. In Canada it is CA$280 a month, plus applicable tax. Get two Cora Curations for free and pay only after you have tried the product for two full weeks.",
  },
  {
    group: "Price and billing",
    on: ["home", "agents"],
    q: "When is my card charged?",
    a: "The first charge comes with your third Cora Curation, and the charge repeats once a month after that. Your first two Cora Curations are free, and we email you after the second one with what happens next.",
  },
  {
    group: "Price and billing",
    on: ["agents"],
    q: "When do you ask for my card?",
    a: "When your first Cora Curation is ready. It is not charged then: the first charge comes with your third Cora Curation. Until a card is saved, your first Cora Curation shows only its titles, and the full ideas open once a card is added. If you don’t want to continue, cancel in one click before then and you pay nothing.",
  },
  {
    group: "Price and billing",
    on: ["agents"],
    q: "What if Zack misses a week?",
    a: "The first miss each month is forgiven. A second miss makes that month US$400 (CA$560 in Canada). We email you both times.",
  },
  {
    group: "Price and billing",
    on: ["agents"],
    q: "Can I get a refund?",
    a: "No, unless we charge you by mistake: then tell us and we refund the mistaken charge in full to your card. You get two free Cora Curations before any charge, and you can cancel any time.",
  },
];

export const faqGroups: FaqGroup[] = ["Getting started", "Zack and privacy", "Cora and the ideas", "Price and billing"];

// Testimonials are read from the `testimonials` table where `cleared` is true.
// None are cleared, so the section is absent. Never add a quote here by hand.
export type Testimonial = { quote: string; name: string; audience: "re" | "agents" | "both"; position: number };
// From the live v1 homepage ("What people say"). Peter has six; the other two go here when he sends them.
export const clearedTestimonials: Testimonial[] = [
  { quote: "After looking at my own Grok Bot activity and the Zack the Collector reports in the shared folder, I already have three useful ideas I'm putting to work just in Week 1.", name: "Chris M., Real estate, Toronto", audience: "re", position: 1 },
  { quote: "I had Grok Bot look over my past week of activity along with the Zack reports in our shared folder, and asked it for the top 3 ways I could get more out of it. Here's what it came up with, and I've now set all three up in my system.", name: "Robyn M., Real estate, Toronto", audience: "re", position: 2 },
  { quote: "I'm discovering something new with this every day and it's exciting to see what's possible for the office.", name: "Robyn M., Real estate, Toronto", audience: "re", position: 3 },
  { quote: "Everything is looking good with Grok. I am saving well over 30 minutes a day with the bots. I have created new bots to organize my database.", name: "Ken F., Real estate, Toronto", audience: "re", position: 4 },
];
