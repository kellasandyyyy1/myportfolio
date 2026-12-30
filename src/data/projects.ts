/**
 * Every project in "my works": the grid, the list view, the browse-all modal,
 * the résumé and each /work/:slug page all read from here. Order is display
 * order, and also the previous/next order on the detail pages.
 *
 * Optional fields render nothing when empty, so leave them out rather than
 * filling placeholders.
 */
export interface WorkProject {
  /** URL-safe; the page lives at /work/:slug. */
  slug: string;
  title: string;
  tags: string[];
  /** Thumbnail on the cards; hero image on the detail page. */
  cover: string;
  /** Horizontal framing (object-position, %) in narrow crops; default centred. */
  focusX?: number;
  /** Deployed site. */
  liveUrl?: string;
  /** Code link. */
  repoUrl?: string;
  summary?: string;
  role?: string;
  year?: string;
  /** Extra screenshots for the detail page, beyond the cover. */
  gallery?: string[];
  /** Two-colour print palette for the dithered card thumbnail. */
  duotone?: Duotone;
  /** Dither pixel size at display, in CSS px (default 3). */
  ditherPixel?: number;
  /** Levels black / white points before dithering (defaults 40 / 215). */
  ditherBlack?: number;
  ditherWhite?: number;
  /** Swap ink and paper, for very dark screenshots. */
  invert?: boolean;
}

export interface Duotone {
  /** Dark pixels. */
  ink: string;
  /** Light pixels. */
  paper: string;
}

/** Charcoal on cream, for any project without its own pair. */
export const DEFAULT_DUOTONE: Duotone = { ink: '#1C1B18', paper: '#ECE8DF' };

// summary, liveUrl and gallery below are carried over from the project data the
// site already had. repoUrl, role and year never existed: add them when ready.
export const WORKS: WorkProject[] = [
  {
    slug: 'okayd',
    duotone: { ink: '#0F4A38', paper: '#F3D58A' }, // bottle green / marigold
    // Very light UI screenshot: levels fitted to its bright range.
    ditherBlack: 150,
    ditherWhite: 250,
    title: 'okayd',
    // Stack read from the live site's own bundle.
    tags: ['React', 'Tailwind CSS', 'Supabase', 'Vite'],
    cover: '/img/ok1.png',
    liveUrl: 'https://okayd.kelas.site',
    // TODO: repoUrl, role, year
    summary: 'One private link where clients review, approve and pay for creative work. The final file stays locked until the money arrives.',
    // Client review, the brief-to-paid steps, payment confirmation.
    gallery: ['/img/ok2.png', '/img/ok3.png', '/img/ok4.png'],
  },
  {
    slug: 'peekt',
    duotone: { ink: '#26330A', paper: '#D2EE7A' }, // dark olive / lime
    // Bright artwork on a black UI: printed as is, not inverted.
    ditherBlack: 4,
    ditherWhite: 200,
    title: 'Peekt',
    // Stack read from the live site's own bundle.
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'PWA'],
    cover: '/img/pk1.png',
    focusX: 36, // the phone sits left of centre
    liveUrl: 'https://peekt.vercel.app',
    // TODO: repoUrl, role, year
    summary: 'Drop in a video or design and see what TikTok, Reels and Shorts will cover before you post. Your file stays on your device.',
    // Empty state, Reels zones, Shorts zones.
    gallery: ['/img/pk2.png', '/img/pk3.png', '/img/pk4.png'],
  },
  {
    slug: 'iszacycle',
    duotone: { ink: '#8A1E45', paper: '#F6CFD8' }, // raspberry / pale pink
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 170,
    ditherWhite: 252,
    title: 'Iszacycle',
    // Stack read from the live site (Next.js build, Tailwind classes).
    tags: ['Next.js', 'Tailwind CSS'],
    cover: '/img/iz1.png',
    focusX: 34,
    liveUrl: 'https://iszacycle.kelas.site',
    // TODO: repoUrl, role, year
    summary: 'web app tracker for regulation and moods designed for women',
    // Landing page, calendar, training plan.
    gallery: ['/img/iz2.png', '/img/iz3.png', '/img/iz4.png'],
  },
  {
    slug: 'yappr',
    duotone: { ink: '#7A1F14', paper: '#8FC1DD' }, // oxblood / powder blue
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 20,
    ditherWhite: 235,
    title: 'Yappr',
    tags: ['React', 'Tailwind', 'node.js', 'Express, Supabase, Vite'],
    cover: '/img/p3.PNG',
    focusX: 21,
    liveUrl: 'https://yapprr.kelas.site',
    // TODO: repoUrl, role, year
    summary: 'A small project called yappr a social website that lets you interact with other existing user and share moments and music with them.',
    // Sign up. The feed sits behind a login.
    gallery: ['/img/p1.PNG'],
  },
  {
    slug: 'burger-restaurant-website',
    duotone: { ink: '#B23A1E', paper: '#E8C35A' }, // tomato / mustard
    title: 'Burger restaurant website',
    tags: ['React', 'TypeScript', 'D3.js', 'Firebase'],
    cover: '/img/h4.PNG',
    liveUrl: 'https://www.holymeltburger.com/',
    // TODO: repoUrl, role, year
    summary: 'Experience artisan gourmet burgers with online ordering and live delivery tracking.',
    gallery: ['/img/h1.PNG', '/img/h2.PNG', '/img/h3.PNG'],
  },
  {
    slug: 'fitness-ecommerce-website',
    duotone: { ink: '#13283F', paper: '#C5DCA6' }, // navy / sage
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 4,
    ditherWhite: 150,
    invert: true,
    title: 'fitness Ecommerce website',
    tags: ['React', 'TypeScript', 'tailwind', 'Express'],
    cover: '/img/q2.PNG',
    focusX: 30,
    liveUrl: 'https://qumpofficial.com',
    // TODO: repoUrl, role, year
    summary: 'ecommerce website focused on selling active wear',
    // Home, shop, about.
    gallery: ['/img/q1.PNG', '/img/q3.PNG', '/img/q5.PNG'],
  },
  {
    slug: 'mind-compass',
    duotone: { ink: '#3B1F3A', paper: '#C9B8E3' }, // plum / lavender
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 120,
    ditherWhite: 248,
    title: 'Mind compass',
    tags: ['React', 'TypeScript', 'tailwind', 'AI integration'],
    cover: '/img/m2.PNG',
    liveUrl: 'https://mindcompass.kelas.site',
    // TODO: repoUrl, role, year
    summary: 'simple search engine for psychology students that helps you understand human behavior.',
    // Behavior finder, practice quiz, myth debunker.
    gallery: ['/img/m1.PNG', '/img/m4.PNG', '/img/m3.PNG'],
  },
  {
    slug: 'media-kit-website',
    duotone: { ink: '#1F3B2A', paper: '#F1C7B8' }, // forest / blush
    title: 'Media Kit Website',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Framer'],
    cover: '/img/jnb.PNG',
    focusX: 11,
    liveUrl: 'https://iszcreative.work',
    // TODO: repoUrl, role, year
    summary: 'A premium, responsive media kit website designed to showcase brand metrics, creator statistics, and press assets with clean modern aesthetics.',
    // Creative presentation, rate card.
    gallery: ['/img/jbn.PNG', '/img/jb3.png'],
  },
  {
    slug: 'climex-dashboard',
    duotone: { ink: '#0E3B3F', paper: '#A9D9D4' }, // deep teal / pale aqua
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 90,
    ditherWhite: 240,
    title: 'Climex dashboard',
    tags: ['Typescript', 'NextJS', 'Tailwind CSS', 'WebSocket'],
    cover: '/img/cl1.PNG',
    focusX: 75,
    liveUrl: 'https://climex.kelas.site',
    // TODO: repoUrl, role, year
    summary: 'Crypto, weather, currency, and air quality updated in real time, in one view.',
    // Dashboard, weather, crypto.
    gallery: ['/img/cl2.PNG', '/img/cl3.png', '/img/cl4.png'],
  },
  {
    slug: 'designarchive',
    duotone: { ink: '#1C1B18', paper: '#ECE8DF' }, // charcoal / cream
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 20,
    ditherWhite: 235,
    title: 'Designarchive',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
    cover: '/img/arc2.png',
    liveUrl: 'https://designarchi.online',
    // TODO: repoUrl, role, year
    summary: 'A design reference web app for exploring graphic design movements, color palettes, typography systems, and layout styles built for designers who want a curated, searchable archive instead of scattered inspiration boards.',
    // Home feed, style page, explorer.
    gallery: ['/img/arc1.png', '/img/arc3.png', '/img/arc4.png'],
  },
  {
    slug: 'dual-finance',
    duotone: { ink: '#1E2A6B', paper: '#F2E3A0' }, // indigo / butter
    // Levels fitted to the cover screenshot's range.
    ditherBlack: 150,
    ditherWhite: 252,
    title: 'dual finance',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
    cover: '/img/b1.png',
    focusX: 87, // the phone mockup
    liveUrl: 'https://dualfinance.site',
    // TODO: repoUrl, role, year
    summary: 'Business and personal finance, in one place.',
    // Invoices, budgets, landing page.
    gallery: ['/img/b2.png', '/img/b3.png', '/img/b4.png'],
  },
];

export const workPath = (p: WorkProject) => `/work/${p.slug}`;

export const findWork = (slug: string | undefined) => WORKS.find((p) => p.slug === slug);

/** The tags the cards show: the first two, as before. */
export const cardTags = (p: WorkProject) => (p.tags.length ? p.tags.slice(0, 2) : ['web']);
