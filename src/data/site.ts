/**
 * The site's words and facts, as plain data. Pages render from here, and the
 * chatbot's knowledge is generated from here (scripts/build-knowledge.ts), so
 * the two can never disagree. Keep this file free of React and browser APIs:
 * the server imports it too. Icons and colours stay in the components, keyed
 * by the ids and titles below.
 */

export const PROFILE = {
  name: 'Kellas Andrei',
  role: 'Designer & Full-Stack Developer',
  location: 'Manila, PH',
  email: 'kellasandrei00@gmail.com',
  github: 'https://github.com/kellasandyyyy1',
  linkedin: 'https://www.linkedin.com/in/andrei-wayne-kellas-03a6153a4',
  blog: '/blog',
};

/** Hero stats, as shown under the intro. */
export const HERO_STATS = [
  { label: 'yrs shipping', value: '1+' },
  { label: 'projects built', value: '15+' },
  { label: 'technologies', value: '12+' },
  { label: 'based in', value: PROFILE.location },
];

export type ChipColour = 'pink' | 'green' | 'yellow' | 'grey' | 'lilac' | 'blue' | 'red' | 'dashed';
/** A run of plain text, or a highlighted tag (optionally with the pixel pointer). */
export type BioPart = string | { chip: string; c: ChipColour; pointer?: boolean };

/** The hero intro, two paragraphs. Hero.tsx renders the tags; the bot reads the text. */
export const HERO_BIO: BioPart[][] = [
  [
    "I'm a ",
    { chip: 'designer', c: 'pink', pointer: true },
    ' and ',
    { chip: 'fullstack web developer', c: 'green', pointer: true },
    ', so the ',
    { chip: 'thing you see', c: 'dashed' },
    ' and the ',
    { chip: 'thing that runs it', c: 'dashed' },
    ' come from the same head. I build things meant to survive ',
    { chip: 'real traffic', c: 'yellow' },
    ', not just the screenshot that ends up in the ',
    { chip: 'pitch deck', c: 'grey' },
    '.',
  ],
  [
    'I work across the whole stack, from ',
    { chip: 'the database', c: 'lilac' },
    ' to ',
    { chip: 'the interface', c: 'blue' },
    ', and I leave every codebase ',
    { chip: 'a little cleaner', c: 'green' },
    ' than I found it. Fewer surprises, fewer ',
    { chip: '2am fixes', c: 'red' },
    ', ',
    { chip: 'more sleep', c: 'lilac' },
    ' for everyone.',
  ],
];

/** A bio paragraph as plain text. */
export const bioText = (parts: BioPart[]) => parts.map((p) => (typeof p === 'string' ? p : p.chip)).join('');

/** "how i think": the process, as commits on a graph. */
export const HOW_I_THINK = [
  { hash: '9f2c1ab', name: 'understand', desc: 'listen first, talk later. the problem people describe is rarely the one that’s actually keeping them up at night.', lane: 'main', verb: 'understanding' },
  { hash: '4d7e05f', name: 'plan', desc: 'map the route before getting in the car. a messy sketch today saves a very tidy disaster next month.', lane: 'main', verb: 'planning' },
  { hash: 'b18a3c6', name: 'build', desc: 'headphones on, world off. this is where the napkin drawings finally become something you can click.', lane: 'branch', verb: 'building' },
  { hash: '6c0f92d', name: 'test', desc: 'click everything like a curious stranger with too much free time, because eventually one will.', lane: 'branch', verb: 'testing' },
  { hash: 'e35b7a4', name: 'refine', desc: 'sand the edges until nothing snags. if a button needs explaining, it isn’t finished yet.', lane: 'branch', verb: 'refining' },
  { hash: 'a07d4e1', name: 'done', desc: '', lane: 'main', verb: 'done' },
] as const;

/** "my approach": one request, interface to server. */
export const APPROACH = {
  intro: 'I build products end to end, from API design to pixel-level UI polish, with a bias toward clean, maintainable code.',
  stages: [
    { id: 'ui', tag: 'interface', label: 'ui and interaction design', desc: 'design systems, micro-interactions, intuitive interfaces' },
    { id: 'frontend', tag: 'client', label: 'frontend architecture', desc: 'scalable react apps, state management, responsive performance' },
    { id: 'api', tag: 'server', label: 'api and backend design', desc: 'rest apis, node.js microservices, cloud db integrations' },
  ],
} as const;

/** Services offered. `icon` picks the 3D icon in App.tsx. */
export const SERVICES = [
  { icon: 'portfolio', title: 'Portfolio websites', description: 'personal and professional sites that showcase your work with fast, polished builds' },
  { icon: 'ecommerce', title: 'Ecommerce websites', description: 'online stores with checkout, product catalogs, and payment integrations' },
  { icon: 'seo', title: 'SEO optimization', description: 'technical SEO and performance tuning to help sites rank and load faster' },
  { icon: 'webapp', title: 'Web applications', description: 'custom dashboards and tools built with React, Next.js, and modern APIs' },
  { icon: 'landing', title: 'Landing pages', description: 'high-converting single pages for launches, products, and campaigns' },
  { icon: 'maintenance', title: 'Website maintenance', description: 'ongoing updates, bug fixes, and performance monitoring after launch' },
] as const;

/** Skills listed in the about card. */
export const SKILLS = [
  'React', 'Tailwind CSS', 'Next.js', 'Vercel', 'Railway', 'HTML', 'Node.js', 'TypeScript', 'D3.js', 'Framer Motion', 'UI Design', 'Claude AI', 'OpenAI Codex',
];

/** The stack section. Tool names key the icons in App.tsx. */
export const TECH_STACK = [
  { category: 'FRONTEND', tools: ['React', 'JavaScript', 'TypeScript', 'Next.js', 'Tailwind CSS', 'HTML5 & CSS3', 'Framer Motion', 'D3.js'] },
  { category: 'BACKEND', tools: ['Python', 'Node.js', 'FastAPI', 'Firebase & Firestore'] },
  { category: 'DEVOPS & TOOLS', tools: ['Vercel', 'Railway', 'AWS', 'Git & GitHub'] },
  { category: 'AI & DESIGN', tools: ['Gemini & LLM APIs', 'Claude AI', 'OpenAI Codex', 'Google Stitch', 'Figma & UI Systems'] },
];

/** Certifications. `id` keys the brand mark in App.tsx. */
export const CERTIFICATIONS = [
  { id: 'aws-cloud-foundation', title: 'AWS Cloud Foundation', issuer: 'AWS', verifyUrl: 'https://www.credly.com/badges/3f85a03a-b171-48bb-9a37-776bae850bda' },
  { id: 'it-database-specialist', title: 'IT Database Specialist', issuer: 'Pearson', verifyUrl: 'https://www.credly.com/badges/d17211de-6231-4497-af5e-ca3d724d34f3' },
  { id: 'data-analytics-scalability', title: 'Data Analytics & Scalability', issuer: 'Cisco', verifyUrl: 'https://www.credly.com/badges/ce9f9917-d96e-4bc0-ae66-1039a57a1982' },
];

export interface ExperienceEntry {
  id: string;
  initials: string;
  /** Built-in brand mark, drawn in App.tsx. */
  logo?: 'upwork' | 'fiverr' | 'rakuten';
  /** Logo image in /public; shown on a neutral tile. */
  logoSrc?: string;
  /**
   * For opaque black-on-white artwork (a JPG with no alpha). Inverting gives
   * white-on-black, then `screen` drops the black to transparent — so the mark
   * reads white on the dark tile instead of sitting in a white box.
   */
  logoInvertOnDark?: boolean;
  /**
   * Box size in px for `logoSrc` (default 26). Artwork with baked-in padding
   * or a wide aspect renders small under object-contain, so it needs a larger
   * box to reach the same optical size as the others.
   */
  logoSize?: number;
  company: string;
  location: string;
  employmentType: string;
  role: string;
  /** 'YYYY-MM'. Duration is derived from these, so it never goes stale. */
  start: string;
  /** 'YYYY-MM', or null while the role is ongoing. */
  end: string | null;
  /** One line: what the job was. */
  summary: string;
  /** What the work actually involved, a short line each. */
  highlights: string[];
  skills: string[];
}

export const EXPERIENCES: ExperienceEntry[] = [
  {
    id: 'broadheader',
    initials: 'BH',
    logoSrc: '/img/broadheaderlogo.jpg',
    // Opaque black-on-white JPG — knocked out to white on the dark theme.
    logoInvertOnDark: true,
    company: 'Broadheader',
    location: 'Remote',
    employmentType: 'Full-time',
    role: 'Fullstack Engineer Lead',
    start: '2026-08',
    end: null,
    summary: 'Leading engineering across the stack, from API design through to interface polish.',
    highlights: [
      'Set architecture direction and run code review',
      'Mentor the team and keep delivery predictable as the codebase grows',
    ],
    skills: ['React', 'TypeScript', 'Node.js', 'Next.js'],
  },
  {
    id: 'png',
    initials: 'P&G',
    logoSrc: '/img/pglogo.webp',
    // 600x300 artwork: a 44px box renders the sphere at ~22px, matching the others.
    logoSize: 44,
    company: 'P&G',
    location: 'BGC, Taguig',
    employmentType: 'Contract',
    role: 'Fullstack Web Developer',
    start: '2026-02',
    end: '2026-07',
    summary: 'Built SaaS and e-commerce websites for clients.',
    highlights: [
      'Integrated AI features into client products',
      'Designed and built custom APIs behind the storefronts',
    ],
    skills: ['React', 'Express', 'TypeScript', 'Shopify'],
  },
  {
    id: 'rcbc',
    initials: 'RCBC',
    logoSrc: '/img/rcbclogo.svg',
    company: 'RCBC',
    location: 'Makati, Metro Manila',
    employmentType: 'Internship',
    role: 'Frontend Developer Intern',
    start: '2025-06',
    end: '2025-12',
    summary: 'Built banking UI components alongside the design team.',
    highlights: [
      'Built reusable React components and responsive Tailwind layouts',
      'Wired the interface to internal REST endpoints',
      'Helped migrate legacy pages into a typed, accessible component library',
    ],
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'REST APIs'],
  },
  {
    id: 'rakuten',
    initials: 'RK',
    logo: 'rakuten',
    company: 'Rakuten',
    location: 'London, United Kingdom',
    employmentType: 'Full-time',
    role: 'Web Developer & UI Designer',
    start: '2024-10',
    end: '2025-05',
    summary: 'Designed and built interfaces for client sites.',
    highlights: [
      'Crafted UIs, component libraries and interactive media sites',
      'Worked with design and backend engineers to ship client sites',
    ],
    skills: ['JavaScript', 'HTML/CSS', 'UI Design', 'Express', 'Figma'],
  },
];

/** The book-a-call sheet. The bot points people here. */
export const BOOKING = {
  hostEmail: PROFILE.email,
  hostZone: 'Asia/Manila',
  hostLabel: 'PHT',
  callMinutes: 30,
  daysAhead: 14,
  topics: ['New website', 'Web app', 'Redesign', 'Something else'],
  /** In-page link that opens the sheet (handled in App.tsx and the chat). */
  href: '#book-a-call',
};
