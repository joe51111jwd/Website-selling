// The homepage copy, from the live v1 homepage (meetroger.ai). Peter's words; do not rewrite.
// Changes from v1 are logged in docs/site/v3/copy-changes.md.

export const problem: [string, string?][] = [
  ["Everyone is being told to use AI.", "Almost nobody is told what to use it for."],
  ["The people getting real work out of AI agents rarely post how.", "It involves their clients and their business."],
  ["So each person works out the same things alone, a few months apart."],
];

export const loopTitle = "How Roger works";
export const loop = [
  {
    key: "Use",
    title: "Set up your AI agents",
    body: "Set up your AI agents. If you don’t have any, our starter team takes about half an hour to install.",
    bricks: 0,
  },
  {
    key: "Collect",
    title: "Zack reviews your week",
    body: "Each Sunday, an AI agent called Zack reviews your week and writes up what worked, with private details removed.",
    bricks: 3,
  },
  {
    key: "Curate",
    title: "Cora picks your three ideas",
    body: "Early Monday, Cora reads what worked for everyone and picks the three ideas that fit you best. That is your Cora Curation.",
    bricks: 3,
  },
  {
    key: "Deploy",
    title: "Approve the ideas",
    body: "Say yes to the ideas you like and see them in action for you.",
    bricks: 6,
  },
];

export const examplesTitle = "Cora Curation examples";

export const compounds = {
  title: "It compounds",
  line: "Three ideas a week. Each one you set up stays set up. Six months in, your AI agents do things you would not have thought to ask for.",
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
    { head: "Read every line.", body: "The exact instructions your Zack runs are in your dashboard.", icon: "read" as const },
    { head: "Set your own rules.", body: "Skip whole subjects, block names and words, or add rules in your own words.", icon: "rules" as const },
    { head: "Turn sharing off any time in your dashboard.", body: "Protect your privacy and your most valuable ideas at any time.", icon: "off" as const },
  ],
  link: { href: "/how-it-works", label: "How Zack works" },
};

export const price = {
  title: "Price",
  plan: "Monthly",
  line: "A new Cora Curation every Monday: three ideas picked for you by Cora, each with a full playbook.",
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
    q: "Who sees my plays?",
    a: "Other Roger users, without your name or anything that identifies you. A play is described as ‘run by 3 users’, never as yours.",
  },
  {
    q: "What is a Cora Curation?",
    a: "What arrives each Monday: three ideas picked for you by Cora, each with a full playbook. Cora is the AI agent that ranks every play in Roger.",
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
