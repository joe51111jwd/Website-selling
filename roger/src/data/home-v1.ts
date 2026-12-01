// The homepage copy, from the live v1 homepage (meetroger.ai), cut down for length at James's request.
// Changes from v1 are logged in docs/site/v3/copy-changes.md.

// The line that used to sit under the hero headline, now a chapter of its own.
export const statement =
  "Roger makes your AI agents smarter every week, with battle-tested ideas that have already worked for real people in the network.";

// Who does the work. Kept to one line each; the full story is on /how-it-works.
export const meet = {
  title: "Meet Zack and Cora",
  agents: [
    {
      key: "zack" as const,
      when: "Every Sunday",
      name: "Zack",
      is: "The AI agent that reviews your week.",
      body: "He reads your AI agents\u2019 past seven days and writes up what worked, with private details removed.",
    },
    {
      key: "cora" as const,
      when: "Every Monday",
      name: "Cora",
      is: "The AI agent that picks your three ideas.",
      body: "She reads what worked for everyone and picks the three that fit you best. That is your Cora Curation.",
    },
  ],
  you: "You say yes to the ones you like, and your AI agents set them up.",
  link: { href: "/how-it-works", label: "See how it works" },
};

export const examplesTitle = "Cora Curation examples";
// The tab for each example: a short name (the v1 tab labels are long) and what it is.
export const examplesTabs: Record<string, { short: string; kind: string; icon: "reels" | "mail" | "paper" }> = {
  "On-demand video creation": { short: "Reels from your camera roll", kind: "Video", icon: "reels" },
  "20 new prospects every day": { short: "20 prospects a day", kind: "Outreach", icon: "mail" },
  "A printed daily paper for the family": { short: "A daily family paper", kind: "Home", icon: "paper" },
};

// Three facts per example, read off its v1 playbook (Trigger, Output, Guardrails).
export const examplesFacts: Record<string, [string, string][]> = {
  "On-demand video creation": [
    ["Runs", "When you share an album link"],
    ["You get", "3 Reels to approve, then a posting plan"],
    ["Never", "Posts or schedules for you"],
  ],
  "20 new prospects every day": [
    ["Runs", "Every weekday at 8:30 AM"],
    ["You get", "20 unsent drafts and an updated tracker"],
    ["Never", "Sends an email"],
  ],
  "A printed daily paper for the family": [
    ["Runs", "Every morning, before breakfast"],
    ["You get", "One printed page"],
    ["Never", "Prints anything private"],
  ],
};

export const examplesShort: Record<string, string> = {
  "On-demand video creation": "Share a batch of phone photos and clips. Your AI agent picks what works, studies what top accounts post, and makes finished Reels in that style.",
  "20 new prospects every day": "Each weekday morning your AI agent researches the next 20 prospects and leaves a personal first email for each in your Drafts, unsent.",
  "A printed daily paper for the family": "Each morning your AI agent puts the family\u2019s day on one printed page: calendars, weather, meals, chores and a fun corner.",
};

export const compounds = {
  title: "It compounds",
  line: "Three ideas a week. Each one you set up stays set up.",
  frames: [
    { week: 1, ideas: 3 },
    { week: 2, ideas: 6 },
    { week: 3, ideas: 9 },
    { week: 26, ideas: 78 },
  ],
};

export const control = {
  title: "You decide what Zack shares",
  items: [
    { head: "Read every line.", body: "Zack\u2019s exact instructions are in your dashboard.", icon: "read" as const },
    { head: "Set your own rules.", body: "Skip subjects, block names, or add rules in your own words.", icon: "rules" as const },
    { head: "Turn sharing off any time.", body: "Protect your privacy and your best ideas.", icon: "off" as const },
  ],
  link: { href: "/how-it-works", label: "How Zack works" },
};

export const price = {
  title: "Price",
  plan: "Monthly",
  line: "A new Cora Curation every Monday: three ideas picked for you, each with a full playbook.",
  trial: "Your first two Cora Curations are free. Payment starts no earlier than week 3. Cancel anytime.",
  usd: { amount: "US$200", per: "/ month USD", tax: "plus tax where it applies" },
  cad: { amount: "CA$280", per: "/ month CAD", tax: "plus applicable tax" },
};

export const questionsTitle = "Questions";
export const questions = [
  {
    q: "I don’t use AI agents yet. Can I start?",
    a: "Yes. The startup page walks you through installing one and setting up a starter team. Most people finish in about half an hour.",
  },
  {
    q: "What do I have to do each week?",
    a: "Open your three ideas on Monday and set up the ones you want. Zack runs on his own on Sunday.",
  },
  {
    q: "What does Zack read?",
    a: "The past seven days of activity across your AI agent account, including work finished in that time. He also reads the list of what the account has set up, such as its skills, scheduled tasks and connected services, and the notes your AI agent keeps about the Roger ideas it has installed. He skips email, calendar and Drive, chats and projects shared with other people, and other people’s messages. He reads no other account.",
  },
  {
    q: "What does it cost?",
    a: "US$200 a month, plus tax where it applies. In Canada it is CA$280 a month, plus applicable tax. Get two Cora Curations for free and pay only after you have tried the product for two full weeks.",
  },
  {
    q: "When is my card charged?",
    a: "The first charge comes with your third Cora Curation, and the charge repeats once a month after that. Your first two Cora Curations are free, and we email you after the second one with what happens next.",
  },
];

export const closing = "See what your first two Cora Curations bring.";
