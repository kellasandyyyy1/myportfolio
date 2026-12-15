import * as React from 'react';

/**
 * Chat rendering helpers: a tiny safe markdown renderer (React elements only,
 * never HTML strings) and the reader for the /api/chat SSE relay.
 */

/* ------------------------------------------------------------ markdown -- */

/**
 * Tiny, safe markdown: paragraphs, bullet lists, **bold**, [links](url) and
 * bare emails. Builds React elements only, never HTML strings, so nothing the
 * model returns can inject markup. Links are allow-listed by shape.
 */
export type LinkKind = 'route' | 'book' | 'external' | 'mail';

export function classifyHref(href: string): { kind: LinkKind; to: string } | null {
  const h = href.trim();
  if (h === '#book-a-call') return { kind: 'book', to: h };
  if (h === '#services' || h === '/services') return { kind: 'route', to: '/services' };
  if (h === '#contact' || h === '/contact') return { kind: 'route', to: '/contact' };
  if (h === '#about' || h === '/about') return { kind: 'route', to: '/about' };
  if (h === '#work' || h === '/work') return { kind: 'route', to: '/work' };
  if (/^\/work\/[a-z0-9-]+\/?$/i.test(h)) return { kind: 'route', to: h.replace(/\/$/, '') };
  if (/^\/(blog|work|about|experience|stack|certifications|resources)?\/?$/i.test(h)) return { kind: 'route', to: h };
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return { kind: 'mail', to: h };
  if (/^https?:\/\/[^\s]+$/i.test(h)) {
    try {
      const u = new URL(h);
      if (u.protocol === 'https:' || u.protocol === 'http:') return { kind: 'external', to: u.href };
    } catch {
      return null;
    }
  }
  return null;
}

export type OnLink = (kind: LinkKind, to: string, e: React.MouseEvent) => void;

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|([\w.+-]+@[\w-]+\.[\w.-]+)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

/**
 * `live` is false while a reply is still streaming: links show as plain
 * labels until the server's checked version (allowlisted links only) arrives.
 */
export function renderInline(text: string, onLink: OnLink, keyBase: string, live = true): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const key = `${keyBase}-${i++}`;
    if (m[1] !== undefined) {
      out.push(<strong key={key}>{renderInline(m[1], onLink, key, live)}</strong>);
    } else if (!live) {
      out.push(m[2] ?? m[4] ?? m[5]);
    } else if (m[2] !== undefined) {
      const link = classifyHref(m[3]);
      if (!link) out.push(m[2]);
      else {
        const external = link.kind === 'external';
        out.push(
          <a
            key={key}
            href={link.kind === 'book' ? '#book-a-call' : link.to}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
            onClick={(e) => onLink(link.kind, link.to, e)}
          >
            {m[2]}
            {external && <span aria-hidden="true"> ↗</span>}
          </a>,
        );
      }
    } else if (m[4] !== undefined) {
      const email = m[4].replace(/[.]+$/, '');
      out.push(
        <a key={key} href={`mailto:${email}`}>
          {email}
        </a>,
      );
      if (email.length < m[4].length) out.push(m[4].slice(email.length));
    } else if (m[5] !== undefined) {
      // A bare URL slipped through: link it if it passes the same allow-list.
      const link = classifyHref(m[5]);
      out.push(
        link?.kind === 'external' ? (
          <a key={key} href={link.to} target="_blank" rel="noopener noreferrer nofollow">
            {m[5].replace(/^https?:\/\//, '')}
          </a>
        ) : (
          m[5]
        ),
      );
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, onLink, live = true }: { text: string; onLink: OnLink; live?: boolean }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) {
      const k = `p${blocks.length}`;
      blocks.push(<p key={k}>{renderInline(para.join(' '), onLink, k, live)}</p>);
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      const k = `l${blocks.length}`;
      blocks.push(
        <ul key={k}>
          {list.map((item, i) => (
            <li key={i}>{renderInline(item, onLink, `${k}-${i}`, live)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    const bullet = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    const arrow = /^→\s*(.*)$/.exec(line);
    if (arrow) {
      flushPara();
      flushList();
      const k = `a${blocks.length}`;
      blocks.push(
        <p key={k} className="cb-linkrow">
          <span aria-hidden="true">→</span> {renderInline(arrow[1], onLink, k, live)}
        </p>,
      );
    } else if (bullet) {
      flushPara();
      list.push(bullet[1]);
    } else if (!line) {
      flushPara();
      flushList();
    } else {
      flushList();
      // Headings come through as plain bold text.
      para.push(line.replace(/^#{1,6}\s+/, ''));
    }
  }
  flushPara();
  flushList();
  return <>{blocks}</>;
}

/* ------------------------------------------------------------- stream -- */

export interface FinalReply {
  text: string;
  followups: string[];
}

/**
 * Reads our SSE relay: `data: {"t": "..."}` tokens, then `event: final`
 * (the checked reply), then `event: done`; or `event: error`.
 */
export async function readStream(
  res: Response,
  onToken: (t: string) => void,
  onFinal: (r: FinalReply) => void,
): Promise<'done' | 'error'> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return 'done';
    buf += decoder.decode(value, { stream: true });
    let sep: number;
    while ((sep = buf.indexOf('\n\n')) >= 0) {
      const frame = buf.slice(0, sep);
      buf = buf.slice(sep + 2);
      let event = 'message';
      let data = '';
      for (const line of frame.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (event === 'done') return 'done';
      if (event === 'error') return 'error';
      if (event === 'final') {
        try {
          const r = JSON.parse(data) as Partial<FinalReply>;
          if (typeof r.text === 'string') {
            onFinal({
              text: r.text,
              followups: Array.isArray(r.followups) ? r.followups.filter((q) => typeof q === 'string') : [],
            });
          }
        } catch {
          /* keep the streamed text */
        }
        continue;
      }
      try {
        const t = (JSON.parse(data) as { t?: string }).t;
        if (t) onToken(t);
      } catch {
        /* skip malformed frame */
      }
    }
  }
}


/* -------------------------------------------------------- streaming text -- */

/**
 * Markdown syntax removed for the live preview, including half-arrived links
 * ("[Yap" or "[Yappr](/wo" both show "Yappr"), so words never change shape
 * once shown. The finished reply is rendered by <Markdown> instead.
 */
export function stripMd(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*$/, '$1')
    .replace(/\[([^\]]*)\]?$/, '$1')
    .replace(/\*\*/g, '')
    .replace(/\*$/, '');
}

/**
 * The reply while it streams: each word is its own span with a stable key, so
 * only newly arrived words mount and run the "develop" fade (opacity and blur).
 * Line roles match <Markdown>'s output so the swap to the final reply is still.
 */
export function StreamText({ text, caret }: { text: string; caret: boolean }) {
  const lines = stripMd(text).split('\n');
  const blocks: React.ReactNode[] = [];
  let para: React.ReactNode[] = [];
  let paraKey = '';
  const words = (line: string, key: string) =>
    line.split(/(\s+)/).map((w, i) => (/^\s+$/.test(w) || !w ? w : <span key={`${key}-${i}`} className="cb-dev">{w}</span>));
  const flush = () => {
    if (para.length) blocks.push(<p key={paraKey}>{para}</p>);
    para = [];
  };
  lines.forEach((raw, li) => {
    const line = raw.trim();
    const key = `l${li}`;
    if (!line) return flush();
    if (line.startsWith('•')) {
      flush();
      blocks.push(<div key={key} className="cb-li">{words(line.replace(/^•\s*/, ''), key)}</div>);
    } else if (line.startsWith('→')) {
      flush();
      blocks.push(
        <p key={key} className="cb-linkrow">
          <span aria-hidden="true">{'→'}</span> {words(line.replace(/^→\s*/, ''), key)}
        </p>,
      );
    } else {
      if (!para.length) paraKey = key;
      else para.push(' ');
      para.push(...words(line, key));
    }
  });
  flush();
  if (caret) {
    const last = blocks.pop();
    const caretEl = <span key="caret" className="cb-caret" aria-hidden="true" />;
    if (React.isValidElement(last)) {
      const el = last as React.ReactElement<{ children?: React.ReactNode }>;
      blocks.push(React.cloneElement(el, undefined, el.props.children, caretEl));
    } else blocks.push(<p key="caret-p">{caretEl}</p>);
  }
  return <>{blocks}</>;
}
