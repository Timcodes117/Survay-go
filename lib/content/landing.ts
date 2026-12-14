/**
 * Marketing copy and structured content for the public landing page.
 * Replace placeholder testimonials when real quotes are available.
 */

export type LandingNavLink = {
  label: string;
  href: string;
};

/** Rich link for mega-menu panels */
export type LandingNavMegaLink = {
  label: string;
  href: string;
  description?: string;
};

export type LandingNavMegaColumn = {
  heading: string;
  links: LandingNavMegaLink[];
};

export type LandingTestimonial = {
  id: string;
  quote: string;
  name: string;
  handle: string;
  initials: string;
  /** True until replaced with real customer quotes */
  isPlaceholder: boolean;
};

export type LandingFooterColumn = {
  title: string;
  links: LandingNavLink[];
};

export const landingSite = {
  name: "Survay Go",
  tagline:
    "An AI-powered visual editor for surveys and forms—ship faster with less busywork.",
} as const;

/**
 * Top-level nav + mega-menu columns (see `LandingNav`).
 */
export const landingNavItems = {
  mega: {
    label: "Product",
    /** Shown full-height on the right inside the mega panel */
    panelImage: {
      src: "/download.jpg",
      alt: "Tall preview of the Survay Go form builder dashboard and canvas",
    },
    columns: [
      {
        heading: "Product",
        links: [
          {
            label: "Overview",
            href: "/#product",
            description: "See the builder and live preview on the homepage.",
          },
          {
            label: "Highlights",
            href: "/#highlights",
            description: "AI, collaboration, and publishing in one place.",
          },
          {
            label: "Features",
            href: "/#features",
            description: "Visual editor, fields, and how teams ship forms.",
          },
          {
            label: "Stories",
            href: "/#testimonials",
            description: "What builders say about Survay Go.",
          },
        ],
      },
      {
        heading: "Resources",
        links: [
          {
            label: "Documentation",
            href: "/docs",
            description: "Guides, tutorials, and reference material.",
          },
          {
            label: "Changelog",
            href: "/changelog",
            description: "Product updates and release notes.",
          },
        ],
      },
    ] satisfies LandingNavMegaColumn[],
  },
  pricing: { label: "Pricing", href: "/#cta" },
  /** Header bar order: About → Product (mega) → Pricing → Contact */
  about: { label: "About", href: "/about" },
  contact: { label: "Contact", href: "/#cta" },
} as const;

export const landingHero = {
  headline: "Build surveys your team actually wants to fill out.",
  subhead:
    "Design, publish, and iterate on dynamic forms with a visual builder and AI assistance—without bouncing between tools.",
  primaryCta: { label: "Start building", href: "/dashboard/new" },
  secondaryCta: { label: "See how it works", href: "/#how-it-works" },
} as const;

export type LandingStatus = "live" | "beta";

export type LandingIntegration = {
  name: string;
  description: string;
  status: LandingStatus;
};

export type LandingPoint = {
  title: string;
  description: string;
};

export type LandingFaq = {
  question: string;
  answer: string;
};

/** "Works with" row: how answers get in and out. Status is shown as a word, not colour alone. */
export const landingWorksWith = {
  eyebrow: "Works with",
  title: "Fits the way you already collect answers",
  description:
    "Start from a blank canvas or bring an existing Google Form. Your answers go wherever you need them.",
  items: [
    {
      name: "Share link",
      description: "One link, works on any phone",
      status: "live",
    },
    {
      name: "CSV and JSON",
      description: "Export every response",
      status: "live",
    },
    {
      name: "Google Forms",
      description: "Import questions and sections",
      status: "beta",
    },
    {
      name: "Webhooks",
      description: "Send each response to your app",
      status: "beta",
    },
  ] satisfies LandingIntegration[],
} as const;

/** Four short reasons, shown as an icon row under "Works with". */
export const landingWhy: LandingPoint[] = [
  {
    title: "A canvas, not a list",
    description:
      "Lay out multi-page forms on a zoomable canvas and see every page at once.",
  },
  {
    title: "Plan it with AI",
    description:
      "Describe the form by typing or talking. The planner asks a few questions, then builds it.",
  },
  {
    title: "20+ field types",
    description:
      "From short answers and ratings to dates, addresses and file uploads.",
  },
  {
    title: "Two ways to answer",
    description:
      "Show a page of questions at a time, or one question at a time.",
  },
];

export const landingHowItWorks = {
  eyebrow: "How it works",
  title: "From an idea to a live form in three steps",
  description:
    "Nothing goes out until you publish. Every change before that is a draft you can undo.",
  steps: [
    {
      title: "Describe it",
      description:
        "Tell the AI planner what you need. It asks a couple of questions, then drafts the pages.",
    },
    {
      title: "Shape it on the canvas",
      description:
        "Drag fields in, edit labels in place, and set rules in the side panel. Undo anything.",
    },
    {
      title: "Share it and watch answers arrive",
      description:
        "Publish a link. Responses show up in a chart, a summary per question and a table.",
    },
  ] satisfies LandingPoint[],
} as const;

export const landingHighlights = {
  id: "highlights" as const,
  eyebrow: "Highlights",
  title: "Everything you need to ship forms faster",
  items: {
    formStyle: {
      title: "Sections or one at a time",
      description:
        "Pick the form style per form. Long surveys feel short when people see one question at a time.",
      link: { label: "See form styles", href: "/docs" },
    },
    aiWording: {
      title: "AI drafts the wording",
      description:
        "Get suggested labels, help text and choices for any field, then edit them on the canvas.",
      link: { label: "Try the planner", href: "/dashboard/new" },
    },
    googleImport: {
      title: "Bring your Google Forms",
      description:
        "Import an existing form. Questions, choices and sections come across, and you review them first.",
      link: { label: "How import works", href: "/docs" },
    },
  },
} as const;

export const landingShowcase = {
  respondents: {
    eyebrow: "For the people answering",
    title: "Forms that feel short get finished",
    description:
      "Respondents see a clear step rail, big tap targets and one thing to do at a time. It works the same on a phone as on a laptop.",
    cta: { label: "Start a form", href: "/dashboard/new" },
    points: [
      "Progress shown as steps, not a percentage",
      "Back and Next on every question",
      "A thank-you screen you write yourself",
    ],
  },
  responses: {
    eyebrow: "Responses",
    title: "Read results without opening a spreadsheet",
    description:
      "Every form gets its own responses page: a trend chart, a summary for each question and a searchable table of every answer.",
    cta: { label: "Read the docs", href: "/docs" },
    points: [
      "Choice questions summarised as bars",
      "Search and open any single response",
      "Export as CSV or JSON, or send to a webhook",
    ],
  },
} as const;

export const landingBuildModes = {
  title: "Two ways to build, one form at the end",
  description:
    "Start with a conversation or start on the canvas. You can switch between them at any point.",
  planner: {
    title: "Describe it to the planner",
    points: [
      "Type or use your voice",
      "Answers a few quick questions",
      "Builds pages live beside the canvas",
    ],
    cta: { label: "Plan with AI", href: "/dashboard/new" },
  },
  canvas: {
    title: "Build on the canvas",
    points: [
      "Drag in any of 20+ field types",
      "Comment on fields with your team",
      "Undo or redo any change",
    ],
    cta: { label: "Open the editor", href: "/dashboard" },
  },
} as const;

export const landingFaqSection = {
  eyebrow: "FAQ",
  title: "Questions people ask",
  items: [
    {
      question: "Do people need an account to answer?",
      answer:
        "No. Anyone with the link can open the form and answer, on a phone or a computer.",
    },
    {
      question: "What does the AI planner actually do?",
      answer:
        "It asks a few questions about who the form is for and what you need, then builds the pages beside the canvas. Everything it adds is a normal field you can edit, and the whole build is one step you can undo.",
    },
    {
      question: "Can I show one question at a time?",
      answer:
        "Yes. With nothing selected in the editor, the Properties panel has a Form style setting: Sections shows a page of questions at a time, One at a time shows a single question with a step rail.",
    },
    {
      question: "Can I import a form from Google Forms?",
      answer:
        "Yes, in beta. Choose Import from the New form menu, pick a form, and review the questions before they are added. You can also import into a form you already have open.",
    },
    {
      question: "How do I get my responses out?",
      answer:
        "Each form's Responses tab exports CSV or JSON. You can also add a webhook in the form's settings to receive each response as it arrives (in beta).",
    },
    {
      question: "Can my team work on a form together?",
      answer:
        "You can leave comments on any field today. Shared workspaces with teammates are on the way.",
    },
  ] satisfies LandingFaq[],
} as const;

export const landingTestimonialsSection = {
  title: "What our users are saying",
  subtitle: "Placeholder quotes until real ones are in.",
} as const;

export const landingTestimonials: LandingTestimonial[] = [
  {
    id: "1",
    quote:
      "We replaced three tools with Survay Go. Designers own the layout; ops owns the data.",
    name: "Alex Rivera",
    handle: "@alex_ops",
    initials: "AR",
    isPlaceholder: true,
  },
  {
    id: "2",
    quote:
      "The builder feels like a product design tool, not a spreadsheet with extra steps.",
    name: "Jordan Lee",
    handle: "@jordan_cx",
    initials: "JL",
    isPlaceholder: true,
  },
  {
    id: "3",
    quote:
      "Shipping a new intake flow used to take two sprints. Now we ship in days.",
    name: "Sam Okonkwo",
    handle: "@sam_pm",
    initials: "SO",
    isPlaceholder: true,
  },
  {
    id: "4",
    quote:
      "AI suggestions for field labels cut review time in half for our compliance forms.",
    name: "Morgan Chen",
    handle: "@morgan_legal",
    initials: "MC",
    isPlaceholder: true,
  },
];

export const landingFinalCta = {
  title: "Your next form is one sentence away",
  subtitle:
    "Describe it to the planner or start from a blank canvas. Publish when it looks right.",
  cta: { label: "Start building", href: "/dashboard/new" },
  secondaryCta: { label: "Sign in", href: "/auth/login" },
} as const;

export const landingFooterColumns: LandingFooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "/#product" },
      { label: "Highlights", href: "/#highlights" },
      { label: "Features", href: "/#features" },
      { label: "Stories", href: "/#testimonials" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Changelog", href: "/changelog" },
      { label: "Dashboard", href: "/dashboard" },
      { label: "Sign in", href: "/auth/login" },
      { label: "Create account", href: "/auth/signup" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Home", href: "/" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/#cta" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];
