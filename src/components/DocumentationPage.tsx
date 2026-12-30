import * as React from 'react';
import { CaretDown, Check, Copy, DownloadSimple, FileText } from '@phosphor-icons/react';
import { WORKS } from '../data/projects';

/** Name of the downloadable tokens prompt. */
const TOKENS_FILE = 'kellasandrei.MD';

/**
 * /documentation: how this site was built, and the design tokens it runs on.
 * Swatches and type samples read the live CSS variables, so this page can
 * never drift from the real site, and it follows the light/dark toggle.
 * The hex values listed beside them mirror src/index.css; update both together.
 */

interface ColourToken {
  name: string;
  light: string;
  dark: string;
  role: string;
}

const PALETTE: ColourToken[] = [
  { name: '--cream', light: '#FAF6EC', dark: '#1C1A16', role: 'Page background' },
  { name: '--sand', light: '#F1EBDC', dark: '#25221C', role: 'Raised surfaces, buttons, toggles' },
  { name: '--sand-deep', light: '#CBC1A7', dark: '#3A352B', role: 'Borders and hairlines' },
  { name: '--sage-soft', light: '#DCE6CF', dark: '#2C3226', role: 'Hover fills, selected pills' },
  { name: '--sage', light: '#6F8A5F', dark: '#8FA67E', role: 'Secondary accent, arrows, rules' },
  { name: '--moss', light: '#2F4A2B', dark: '#A9BF96', role: 'Primary accent, headings, CTAs' },
  { name: '--lime-soft', light: '#D9E589', dark: '#D9E589', role: 'Highlight chips and tag dots' },
  { name: '--ink', light: '#26301F', dark: '#F0E9D9', role: 'Text' },
];

const INK_STRENGTHS = [
  { name: '--ink', mix: '100%', role: 'Headings, primary text' },
  { name: '--ink-body', mix: '92% / 88% dark', role: 'Paragraphs' },
  { name: '--ink-label', mix: '80%', role: 'Small uppercase labels' },
  { name: '--ink-muted', mix: '75% / 70% dark', role: 'Meta and secondary text' },
  { name: '--ink-disabled', mix: '55% / 50% dark', role: 'Disabled controls' },
];

const ROLES = [
  { name: '--accent-ink', value: 'moss → cream-ish in dark', role: 'Heading colour and accent text' },
  { name: '--on-moss', value: 'cream', role: 'Text sitting on a moss fill' },
  { name: '--hover-fill', value: 'sage-soft', role: 'Background of hovered rows and links' },
  { name: '--card-hover-border', value: 'moss', role: 'Card outline on hover' },
  { name: '--tag-border', value: 'sage / sand-deep', role: 'Outlined tags' },
  { name: '--success', value: 'moss / #9DB58A', role: 'Positive state' },
  { name: '--error', value: '#9A4F3A / #C98A6E', role: 'Error state, warm not alarm-red' },
];

const TYPE_FAMILIES = [
  { token: '--font-header', family: 'Geist Pixel (Square)', use: 'The hero name, project page titles, the works folder', sample: 'Kellas Andrei' },
  { token: '--font-cal', family: 'Cal Sans', use: 'Card, project and section titles; the 404', sample: 'Selected works' },
  { token: '--font-geist', family: 'Geist', use: 'Reading text, intro copy, UI', sample: 'Built to survive real traffic.' },
  { token: '--font-sans', family: 'Plus Jakarta Sans', use: 'Body default across sections', sample: 'Designer and full-stack developer.' },
  { token: '--font-mono', family: 'Geist', use: 'Labels, links, meta, numbers', sample: 'github ↗  linkedin ↗  2026' },
  { token: '--font-pixel', family: 'Geist Pixel (Square)', use: 'Small retro accents', sample: 'PLAY AGAIN' },
];

const TYPE_SCALE = [
  { token: '--fs-display', value: 'clamp(2.25rem, 1.5rem + 2.4vw, 3.75rem)', cls: 't-display', sample: 'Display' },
  { token: '--fs-h2', value: 'clamp(1.75rem, 1.3rem + 1.4vw, 2.5rem)', size: 'var(--fs-h2)', sample: 'Section title' },
  { token: '--fs-h3', value: 'clamp(1rem, 0.95rem + 0.2vw, 1.125rem)', size: 'var(--fs-h3)', sample: 'Card title' },
  { token: '--fs-lead', value: 'clamp(1rem, 0.95rem + 0.25vw, 1.125rem)', cls: 't-lead', sample: 'Lead paragraph' },
  { token: '--fs-body', value: '0.9375rem (15px)', cls: 't-body', sample: 'Body text' },
  { token: '--fs-small', value: '0.875rem (14px)', cls: 't-small', sample: 'Small text' },
  { token: '--fs-mono', value: '0.8125rem (13px)', cls: 't-mono', sample: 'mono meta', mono: true },
  { token: '--fs-label', value: '0.75rem (12px)', cls: 't-label', sample: 'LABEL', mono: true },
];

const SPACING = [
  { token: '--section-pad', value: 'clamp(72px, 10vw, 128px)', px: 96, role: 'Top and bottom of every section' },
  { token: '--content-gap', value: 'clamp(32px, 4vw, 48px)', px: 40, role: 'Between a title block and its content' },
  { token: '--item-gap', value: '22px', px: 22, role: 'Between cards and list items' },
  { token: '--gutter', value: '20px', px: 20, role: 'Side padding; never less on phones' },
  { token: '--title-gap', value: '16px', px: 16, role: 'Between a title and its lead' },
];

const SHAPES = [
  { name: 'Tags & controls', radius: '8px' },
  { name: 'Cards & panels', radius: '10px' },
  { name: 'Large surfaces', radius: '12px' },
  { name: 'Sheets & dialogs', radius: '28px' },
  { name: 'Pills & buttons', radius: '999px' },
];

const BUILD_STEPS = [
  {
    title: 'Stack',
    body: 'React 19 and TypeScript, bundled with Vite. Styling is Tailwind CSS v4 plus one hand-written stylesheet (src/index.css) that holds every token. Routing is react-router-dom v7, motion comes from motion/react, and icons from Phosphor.',
  },
  {
    title: 'One page, many views',
    body: 'The home page is the whole site as one scroll. Each nav item (/about, /work, /services…) shows just its own section, with a fade between views. Projects live at /work/:slug, the blog at /blog, and anything unknown lands on the 404 with its flappy mini game.',
  },
  {
    title: 'Navigation as a Dynamic Island',
    body: 'On desktop the nav floats at the top as a black capsule. At the top of a page it lists every section, with a lighter pill gliding to the active one; once you scroll it shrinks to your avatar and the current section, and springs open again on hover or focus. Phones keep a full-screen menu.',
  },
  {
    title: 'A works folder and a quiet playlist',
    body: 'The hero has an iOS-style folder: hover it and the latest projects fan up out of it as links. The island also carries a three-song player built on YouTube’s IFrame API, which loads nothing (and makes no sound) until someone presses play.',
  },
  {
    title: 'Content as data',
    body: 'Every project is one entry in src/data/projects.ts: title, tags, cover, gallery, link, and a two-colour print palette. The grid, list view, project pages and previous/next order all read from that single list.',
  },
  {
    title: 'Hand-made textures, drawn in code',
    body: 'No stock illustrations. The contact illustration is a live photocopy effect on a canvas, project thumbnails are Atkinson-dithered into each project’s duotone, GitHub activity is a calendar in the page’s own ink, and the services diagram uses an SVG “goo” filter so the chips melt together.',
  },
  {
    title: 'Sound without audio files',
    body: 'Clicks, ticks and chimes are synthesised with the Web Audio API. One delegated listener on the document gives every link and button its sound, so components never wire sounds themselves, and a single toggle mutes it all.',
  },
  {
    title: 'Small server, static site',
    body: 'The site is static and deployed on Vercel. One serverless function (/api/github-contributions) fetches the contribution calendar so the token never reaches the browser; a rewrite sends every other path to the app.',
  },
  {
    title: 'Checked like a user would',
    body: 'Changes are type-checked, built, then opened in a real headless Chrome at desktop and phone widths, in light and dark, and screenshotted before they ship.',
  },
];

/**
 * Tokens scoped to one component (declared on its root class, not :root), so
 * they only exist inside it. Values mirror index.css.
 */
const COMPONENT_TOKENS = [
  {
    component: 'Dynamic Island nav',
    scope: '.di-wrap',
    note: 'Black in both themes, like the real one.',
    tokens: [
      { name: '--di-bg', value: '#0E0F0C', swatch: '#0E0F0C', role: 'Island fill' },
      { name: '--di-ink', value: 'rgb(240 233 217 / 0.66)', swatch: 'rgb(240 233 217 / 0.66)', role: 'Link text' },
      { name: '--di-ink-strong', value: '#F7F2E6', swatch: '#F7F2E6', role: 'Active link text' },
      { name: '--di-hover', value: 'rgb(255 255 255 / 0.08)', swatch: 'rgb(255 255 255 / 0.08)', role: 'Hovered link' },
      { name: '--di-active', value: 'rgb(255 255 255 / 0.15)', swatch: 'rgb(255 255 255 / 0.15)', role: 'Active pill' },
      { name: '--di-accent', value: '#8FBF6F', swatch: '#8FBF6F', role: 'Music and live dot: sage lifted for black' },
    ],
  },
  {
    component: 'Works folder',
    scope: '.wf',
    note: 'Sage-green folder with a two-tone front flap.',
    tokens: [
      { name: '--wf-back', value: '#5D7A4F', swatch: '#5D7A4F', role: 'Back of the folder' },
      { name: '--wf-front-top', value: '#9DBA88', swatch: '#9DBA88', role: 'Front flap, top' },
      { name: '--wf-front-bottom', value: '#7A9867', swatch: '#7A9867', role: 'Front flap, bottom' },
      { name: '--wf-ink', value: '#FBF8F0', swatch: '#FBF8F0', role: 'Label on the folder' },
    ],
  },
  {
    component: 'Book-a-call sheet',
    scope: '.bk-card',
    note: 'Ink tints, so it follows the theme on its own.',
    tokens: [
      { name: '--bk-line', value: 'ink at 14%', swatch: 'color-mix(in srgb, var(--ink) 14%, transparent)', role: 'Dividers and outlines' },
      { name: '--bk-fill', value: 'ink at 5%', swatch: 'color-mix(in srgb, var(--ink) 5%, transparent)', role: 'Field and option fills' },
      { name: '--bk-fill-hover', value: 'ink at 9%', swatch: 'color-mix(in srgb, var(--ink) 9%, transparent)', role: 'Hovered fills' },
    ],
  },
];

const PRINCIPLES = [
  'Tokens, not raw values: components pick a role (--accent-ink, --hover-fill), never a hex.',
  'Same token names in light and dark, so no component branches on the theme for colour.',
  'One tight shadow, warm-tinted. No wide hazy blurs.',
  'Warm and muted everywhere, even errors.',
  'Motion is a garnish: everything works, and reads, with reduced motion on.',
];

/**
 * The whole system as one Markdown prompt, for pasting into an AI tool (or a
 * repo as kellasandrei.MD) so new work follows this site's look. Built from
 * the same lists the page renders, so the two can't disagree.
 */
function buildTokensMarkdown() {
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
  const lines: string[] = [
    '# Kellas Andrei — design tokens',
    '',
    'You are designing UI in the style of Kellas Andrei\'s portfolio. Follow these tokens exactly.',
    'Use the CSS variables below rather than raw values, and keep light and dark themes in step:',
    'every token has the same name in both, only its value changes.',
    '',
    '## Mood',
    '',
    'A sunlit courtyard by day, the same courtyard at dusk. Warm cream paper, moss-green ink, sage',
    'accents and a soft lime highlight. Editorial and calm, with hand-made textures (photocopy,',
    'dither) rather than glossy gradients.',
    '',
    '## Colour — base palette',
    '',
    row(['Token', 'Light', 'Dark', 'Use']),
    row(['---', '---', '---', '---']),
    ...PALETTE.map((c) => row([`\`${c.name}\``, c.light, c.dark, c.role])),
    '',
    '## Colour — ink strengths',
    '',
    'Text is one ink colour mixed toward transparent: `color-mix(in srgb, var(--ink) N%, transparent)`.',
    '',
    row(['Token', 'Ink strength', 'Use']),
    row(['---', '---', '---']),
    ...INK_STRENGTHS.map((t) => row([`\`${t.name}\``, t.mix, t.role])),
    '',
    '## Colour — role tokens',
    '',
    'Components use roles, never base colours, so the dark theme only re-points roles.',
    '',
    row(['Token', 'Resolves to', 'Use']),
    row(['---', '---', '---']),
    ...ROLES.map((t) => row([`\`${t.name}\``, t.value, t.role])),
    '',
    '## Typography — families',
    '',
    row(['Token', 'Family', 'Use']),
    row(['---', '---', '---']),
    ...TYPE_FAMILIES.map((f) => row([`\`${f.token}\``, f.family, f.use])),
    '',
    'Fonts: Cal Sans, Geist and Plus Jakarta Sans from Google Fonts; Geist Pixel (Square) self-hosted from Vercel\'s geist package.',
    '',
    '## Typography — scale',
    '',
    row(['Token', 'Value', 'Role class']),
    row(['---', '---', '---']),
    ...TYPE_SCALE.map((t) => row([`\`${t.token}\``, `\`${t.value}\``, t.cls ? `\`.${t.cls}\`` : '—'])),
    '',
    'Hero name: Geist Pixel. Section, card and project titles: Cal Sans, weight 400, letter-spacing about',
    '-0.035em, line-height ~1.05. Labels: Geist (via --font-mono), uppercase, letter-spacing 0.08em.',
    '',
    '## Spacing',
    '',
    row(['Token', 'Value', 'Use']),
    row(['---', '---', '---']),
    ...SPACING.map((s) => row([`\`${s.token}\``, `\`${s.value}\``, s.role])),
    row(['`--container`', '`1100px`', 'Max content width']),
    '',
    '## Shape and depth',
    '',
    ...SHAPES.map((s) => `- ${s.name}: \`border-radius: ${s.radius}\``),
    '- Shadow: one tight, warm shadow only — `0 2px 8px rgba(47, 74, 43, 0.10)` in light,',
    '  `0 4px 16px rgba(0, 0, 0, 0.25)` in dark. No wide hazy blurs.',
    '- Borders: 1px `var(--sand-deep)`; on hover move to `var(--hover-border)` with a `var(--hover-fill)` background.',
    '',
    '## Component tokens',
    '',
    'Scoped to one component\'s root class rather than :root.',
    '',
    ...COMPONENT_TOKENS.flatMap((c) => [
      `### ${c.component} (\`${c.scope}\`)`,
      '',
      c.note,
      '',
      row(['Token', 'Value', 'Use']),
      row(['---', '---', '---']),
      ...c.tokens.map((t) => row([`\`${t.name}\``, `\`${t.value}\``, t.role])),
      '',
    ]),
    '## Accent duotones',
    '',
    'Extra ink / paper pairs for thumbnails and illustrations, printed like a risograph:',
    '',
    ...WORKS.filter((w) => w.duotone).map((w) => `- ${w.title}: ink ${w.duotone!.ink}, paper ${w.duotone!.paper}`),
    '',
    '## Principles',
    '',
    ...PRINCIPLES.map((p) => `- ${p}`),
    '',
    '## CSS starter',
    '',
    '```css',
    ':root {',
    ...PALETTE.map((c) => `  ${c.name}: ${c.light};`),
    '  --ink-body: color-mix(in srgb, var(--ink) 92%, transparent);',
    '  --ink-muted: color-mix(in srgb, var(--ink) 75%, transparent);',
    '  --accent-ink: var(--moss);',
    '  --hover-fill: var(--sage-soft);',
    '  --hover-border: var(--sage);',
    '  --shadow-card: 0 2px 8px rgba(47, 74, 43, 0.10);',
    ...TYPE_SCALE.map((t) => `  ${t.token}: ${t.value.replace(/ \(.*\)$/, '')};`),
    ...SPACING.map((s) => `  ${s.token}: ${s.value};`),
    '  --container: 1100px;',
    '}',
    ':root[data-theme="dark"] {',
    ...PALETTE.map((c) => `  ${c.name}: ${c.dark};`),
    '  --ink-body: color-mix(in srgb, var(--ink) 88%, transparent);',
    '  --ink-muted: color-mix(in srgb, var(--ink) 70%, transparent);',
    '  --shadow-card: 0 4px 16px rgba(0, 0, 0, 0.25);',
    '}',
    '```',
    '',
  ];
  return lines.join('\n');
}

function TokensPrompt() {
  const markdown = React.useMemo(buildTokensMarkdown, []);
  const [copied, setCopied] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(markdown).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      },
      () => {},
    );
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = TOKENS_FILE;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="doc-prompt">
      <div className="doc-prompt-file">
        <span className="doc-file-icon" aria-hidden="true">
          <FileText size={26} weight="duotone" />
        </span>
        <div className="doc-file-info">
          <span className="doc-file-name">{TOKENS_FILE}</span>
          <span className="doc-meta">Markdown · {markdown.split('\n').length} lines · {(markdown.length / 1024).toFixed(1)} KB</span>
        </div>
      </div>
      <div className="doc-prompt-actions">
        <button type="button" className="doc-download" onClick={download} data-sound="primary">
          <DownloadSimple size={18} weight="bold" aria-hidden="true" />
          Download {TOKENS_FILE}
        </button>
        <button type="button" className="doc-btn" onClick={copy}>
          {copied ? <Check size={15} weight="bold" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? 'copied' : 'copy prompt'}
        </button>
        <button
          type="button"
          className="doc-btn"
          aria-expanded={open}
          aria-controls="doc-prompt-preview"
          onClick={() => setOpen((v) => !v)}
        >
          <CaretDown size={14} weight="bold" aria-hidden="true" className={`doc-caret${open ? ' is-open' : ''}`} />
          {open ? 'hide prompt' : 'show prompt'}
        </button>
      </div>
      {/* Collapsed by default; opens with a short fade. */}
      <div id="doc-prompt-preview" className="doc-prompt-reveal" hidden={!open}>
        <div className="doc-prompt-reveal-inner">
          <pre className="doc-prompt-pre" tabIndex={0} aria-label={`${TOKENS_FILE} preview`}>
            <code>{markdown}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

/** Click a token to copy `var(--name)`. */
function TokenName({ name }: { name: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      className="doc-token"
      onClick={() => {
        navigator.clipboard?.writeText(`var(${name})`).then(
          () => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1200);
          },
          () => {},
        );
      }}
      title={`Copy var(${name})`}
    >
      {copied ? 'copied' : name}
    </button>
  );
}

function Section({ id, label, title, children }: { id: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section className="doc-block" id={id} aria-labelledby={`${id}-title`}>
      <p className="doc-label">{label}</p>
      <h2 id={`${id}-title`} className="doc-h2">{title}</h2>
      {children}
    </section>
  );
}

export function DocumentationPage() {
  React.useEffect(() => {
    const previous = document.title;
    document.title = 'Documentation — Kellas Andrei';
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <article className="section doc">
      <header className="doc-head">
        <p className="doc-label">documentation</p>
        <h1 className="doc-title">How this site is made</h1>
        <p className="doc-lead">
          The build, the decisions behind it, and every design token the site runs on. Swatches and
          samples below read the live CSS, so switch the theme to see the dusk palette.
        </p>
        <nav className="doc-toc" aria-label="On this page">
          {[
            ['build', 'How it’s built'],
            ['colour', 'Colour'],
            ['type', 'Typography'],
            ['space', 'Spacing & shape'],
            ['components', 'Component tokens'],
            ['projects', 'Project duotones'],
            ['principles', 'Principles'],
            ['prompt', 'Tokens as a prompt ↓'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={(e) => {
              e.preventDefault();
              document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}>
              {label}
            </a>
          ))}
        </nav>
      </header>

      <Section id="build" label="01" title="How it’s built">
        <ol className="doc-steps">
          {BUILD_STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="doc-step-n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="doc-h3">{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="colour" label="02" title="Colour">
        <p className="doc-p">
          A sunlit courtyard by day, the same courtyard at dusk. Eight base colours, each with a light
          and a dark value under the same name.
        </p>
        <div className="doc-swatches">
          {PALETTE.map((c) => (
            <div key={c.name} className="doc-swatch">
              <span className="doc-chip" style={{ background: `var(${c.name})` }} />
              <TokenName name={c.name} />
              <span className="doc-meta">{c.light} · {c.dark}</span>
              <span className="doc-role">{c.role}</span>
            </div>
          ))}
        </div>

        <h3 className="doc-h3 doc-sub">Ink strengths</h3>
        <p className="doc-p">Text is one ink, mixed toward transparent for each role.</p>
        <div className="doc-table" role="table">
          {INK_STRENGTHS.map((t) => (
            <div key={t.name} className="doc-row" role="row">
              <span role="cell" className="doc-ink-sample" style={{ color: `var(${t.name})` }}>Aa</span>
              <span role="cell"><TokenName name={t.name} /></span>
              <span role="cell" className="doc-meta">{t.mix}</span>
              <span role="cell" className="doc-role">{t.role}</span>
            </div>
          ))}
        </div>

        <h3 className="doc-h3 doc-sub">Role tokens</h3>
        <p className="doc-p">Components use these, not the base colours, so the dark theme only re-points roles.</p>
        <div className="doc-table" role="table">
          {ROLES.map((t) => (
            <div key={t.name} className="doc-row" role="row">
              <span role="cell" className="doc-dot" style={{ background: `var(${t.name})` }} />
              <span role="cell"><TokenName name={t.name} /></span>
              <span role="cell" className="doc-meta">{t.value}</span>
              <span role="cell" className="doc-role">{t.role}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="type" label="03" title="Typography">
        <div className="doc-fonts">
          {TYPE_FAMILIES.map((f) => (
            <div key={f.token} className="doc-font">
              <span className="doc-font-sample" style={{ fontFamily: `var(${f.token})` }}>{f.sample}</span>
              <div className="doc-font-meta">
                <TokenName name={f.token} />
                <span className="doc-meta">{f.family}</span>
                <span className="doc-role">{f.use}</span>
              </div>
            </div>
          ))}
        </div>

        <h3 className="doc-h3 doc-sub">Type scale</h3>
        <p className="doc-p">Fluid sizes with clamp(), paired with role classes (.t-lead, .t-body…) so no component sets a raw pixel size.</p>
        <div className="doc-scale">
          {TYPE_SCALE.map((t) => (
            <div key={t.token} className="doc-scale-row">
              <span
                className={`doc-scale-sample ${t.cls ?? ''}`}
                style={{ fontSize: t.size, fontFamily: t.mono ? 'var(--font-mono)' : undefined }}
              >
                {t.sample}
              </span>
              <TokenName name={t.token} />
              <span className="doc-meta">{t.value}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="space" label="04" title="Spacing & shape">
        <div className="doc-table" role="table">
          {SPACING.map((s) => (
            <div key={s.token} className="doc-row doc-row-space" role="row">
              <span role="cell" className="doc-bar-wrap"><span className="doc-bar" style={{ width: s.px }} /></span>
              <span role="cell"><TokenName name={s.token} /></span>
              <span role="cell" className="doc-meta">{s.value}</span>
              <span role="cell" className="doc-role">{s.role}</span>
            </div>
          ))}
        </div>
        <p className="doc-p doc-note">Content width is capped by <TokenName name="--container" /> (1100px).</p>

        <h3 className="doc-h3 doc-sub">Radius & shadow</h3>
        <div className="doc-shapes">
          {SHAPES.map((s) => (
            <div key={s.name} className="doc-shape">
              <span className="doc-shape-box" style={{ borderRadius: s.radius }} />
              <span className="doc-meta">{s.radius}</span>
              <span className="doc-role">{s.name}</span>
            </div>
          ))}
          <div className="doc-shape">
            <span className="doc-shape-box is-shadow" />
            <TokenName name="--shadow-card" />
            <span className="doc-role">0 2px 8px, moss at 10%</span>
          </div>
        </div>
      </Section>

      <Section id="components" label="05" title="Component tokens">
        <p className="doc-p">
          A few components carry their own tokens, declared on their root class so they only exist
          inside that component.
        </p>
        {COMPONENT_TOKENS.map((c) => (
          <div key={c.scope} className="doc-comp">
            <h3 className="doc-h3">
              {c.component} <span className="doc-meta">{c.scope}</span>
            </h3>
            <p className="doc-p">{c.note}</p>
            <div className="doc-table" role="table">
              {c.tokens.map((t) => (
                <div key={t.name} className="doc-row" role="row">
                  <span role="cell" className="doc-dot doc-dot-check"><span style={{ background: t.swatch }} /></span>
                  <span role="cell"><TokenName name={t.name} /></span>
                  <span role="cell" className="doc-meta">{t.value}</span>
                  <span role="cell" className="doc-role">{t.role}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="projects" label="06" title="Project duotones">
        <p className="doc-p">
          Each project prints its thumbnail in its own ink-and-paper pair, like a risograph. These are
          the pairs in use.
        </p>
        <div className="doc-duos">
          {WORKS.filter((w) => w.duotone).map((w) => (
            <div key={w.slug} className="doc-duo" style={{ background: w.duotone!.paper, color: w.duotone!.ink }}>
              <span className="doc-duo-title">{w.title}</span>
              <span className="doc-duo-hex">{w.duotone!.ink} / {w.duotone!.paper}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="principles" label="07" title="Principles">
        <ul className="doc-principles">
          {PRINCIPLES.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Section>

      <Section id="prompt" label="08" title="Tokens as a prompt">
        <p className="doc-p">
          Everything above as one Markdown file. Paste it into an AI tool before asking for a design,
          or drop it into a repo next to your code, and new work will follow this system.
        </p>
        <TokensPrompt />
      </Section>
    </article>
  );
}
