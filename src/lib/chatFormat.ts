/**
 * Chat reply format, shared by the server (api/_lib) and the client
 * (ChatBot.tsx). Plain logic only: no React, no DOM, no Node APIs.
 *
 * Every bot reply has this shape, and nothing else:
 *
 *   <answer: 1 to 3 short sentences>
 *
 *   • <optional detail, max 4, each under 18 words>
 *
 *   → [label](url)        (optional, max 2)
 *
 *   FOLLOWUPS: <q> | <q> | <q>
 */

/* --------------------------------------------------------------- dashes -- */

// Character classes are built from code points so this file itself stays
// free of the characters it removes.
const EM = '\u2014\u2015'; // em dash, horizontal bar
const EN = '\u2013\u2012'; // en dash, figure dash
const EM_ENT = '&mdash;|&#8212;|&#x2014;';
const EN_ENT = '&ndash;|&#8211;|&#x2013;';

const RE_EN_DIGITS = new RegExp(`(\\d)[ \\t]*(?:[${EN}]|${EN_ENT})[ \\t]*(?=\\d)`, 'gi');
const RE_DASH = new RegExp(`[ \\t]*(?:[${EM}${EN}]|${EM_ENT}|${EN_ENT})[ \\t]*`, 'gi');
/** Anything a dash could still hide in, for the stream's hold-back check. */
const DASHY = new RegExp(`[${EM}${EN}]`);

/**
 * Replaces em and en dashes with commas (en dash between digits becomes "to"),
 * then tidies the punctuation that leaves behind. Works on a run of text that
 * contains no line breaks and doesn't start a line (see sanitizeText).
 */
export function sanitizeInline(s: string): string {
  return s
    .replace(/[\u2010\u2011]/g, '-') // hyphen, non-breaking hyphen
    .replace(RE_EN_DIGITS, '$1 to ')
    .replace(RE_DASH, ', ')
    .replace(/,(?:[ \t]*,)+/g, ',') // ",," and ", ,"
    .replace(/[ \t]+,/g, ',') // " ,"
    .replace(/,[ \t]*([.!?;:)])/g, '$1') // ",." ",)" etc.
    .replace(/([.!?;:(])[ \t]*,[ \t]*/g, (_m, p: string) => (p === '(' ? '(' : `${p} `)) // "., " "(,"
    .replace(/[ \t]{2,}/g, ' ');
}

/** Turns a line's list or heading marker into the reply format's own. */
export function normalizeLineStart(line: string): string {
  return line
    .replace(new RegExp(`^[ \\t]*(?:[-*\\u2022${EM}${EN}]|\\d{1,2}[.)]|0\\d)[ \\t]+`), '• ')
    .replace(/^[ \t]*#{1,6}[ \t]+/, '')
    .replace(/^[ \t]*,[ \t]*/, '');
}

/** Full-text clean: every line's marker normalised, every dash removed. */
export function sanitizeText(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => sanitizeInline(normalizeLineStart(line)).replace(/^[ \t]*,[ \t]*/, '').replace(/[ \t]+$/, ''))
    .join('\n');
}

/**
 * Streaming version of sanitizeText. Feed it chunks as they arrive; it emits
 * text that is already clean. It holds back the last couple of characters
 * (more if they are spaces, digits, commas or a partial entity) so a dash split
 * across chunks is still caught, and it holds the start of each line until it
 * can tell whether the line opens with a list marker.
 */
export class StreamSanitizer {
  private raw = '';
  private atLineStart = true;

  push(chunk: string): string {
    this.raw += chunk.replace(/\r\n?/g, '\n');
    return this.drain(false);
  }

  /** Flushes whatever is held back. Call once, after the last chunk. */
  end(): string {
    return this.drain(true);
  }

  private drain(final: boolean): string {
    let out = '';
    for (;;) {
      if (!this.raw) break;
      const nl = this.raw.indexOf('\n');

      if (this.atLineStart) {
        const head = nl >= 0 ? this.raw.slice(0, nl) : this.raw;
        // Could still become "1. ", "01 ", "- ", "## " ... wait for more.
        const undecided = new RegExp(`^[ \\t]*(?:\\d{0,2}[.)]?|[-*\\u2022#${EM}${EN}]{0,6})$`).test(head);
        if (!final && nl < 0 && undecided) break;
        const fixed = normalizeLineStart(head);
        this.raw = fixed + this.raw.slice(head.length);
        this.atLineStart = false;
        // A line that was only a marker can come out empty; that's fine.
        continue;
      }

      const lineEnd = this.raw.indexOf('\n');
      if (lineEnd >= 0) {
        out += sanitizeInline(this.raw.slice(0, lineEnd)).replace(/[ \t]+$/, '') + '\n';
        this.raw = this.raw.slice(lineEnd + 1);
        this.atLineStart = true;
        continue;
      }
      if (final) {
        out += sanitizeInline(this.raw);
        this.raw = '';
        break;
      }
      let cut = this.raw.length - 2;
      // Back off until the cut can't split a dash, its spacing, a digit pair or an entity.
      for (let prev = -1; prev !== cut; ) {
        prev = cut;
        while (cut > 0 && (/[\s\d,.;:!?(]/.test(this.raw[cut - 1]) || DASHY.test(this.raw[cut - 1]))) cut--;
        const amp = this.raw.lastIndexOf('&', cut - 1);
        if (amp >= 0 && amp > cut - 8 && !this.raw.slice(amp, cut).includes(';')) cut = amp;
        const semi = this.raw.lastIndexOf(';', cut);
        const ent = this.raw.lastIndexOf('&', semi);
        if (semi >= cut - 1 && ent >= 0 && semi - ent < 8 && /^&[#\w]+;$/.test(this.raw.slice(ent, semi + 1))) cut = Math.min(cut, ent);
      }

      if (cut <= 0) break;
      out += sanitizeInline(this.raw.slice(0, cut));
      this.raw = this.raw.slice(cut);
      break;
    }
    return out;
  }
}

/* -------------------------------------------------------------- templates -- */

// TODO(copy): owner-editable bot copy. Everything passes through the sanitizer.
const T = {
  unknown: "That one's not on the site yet. Kellas can answer it directly.",
  deflect: "I only know about Kellas and his work, so I'll stay in my lane.",
  error: 'Something hiccuped on my end. Try again in a moment.',
  rateLimit: "You're quick. Give it a minute and ask again.",
  tooLong: 'Keep it under 500 characters and ask away.',
  empty: 'Type a question about Kellas first.',
};

export const TEMPLATES = Object.fromEntries(
  Object.entries(T).map(([k, v]) => [k, sanitizeText(v)]),
) as typeof T;

// TODO(copy): starter questions, used for the deflect reply and as the safe
// default followups when the model leaves them out.
export const STARTER_FOLLOWUPS = [
  'what kind of projects has he built?',
  'what services does he offer?',
  'how do I book a call?',
].map(sanitizeText);

/* -------------------------------------------------------------- structure -- */

export interface ReplyLink {
  label: string;
  href: string;
}

export interface Reply {
  answer: string;
  bullets: string[];
  links: ReplyLink[];
  followups: string[];
}

export const REPLY_LIMITS = { bullets: 4, bulletWords: 18, links: 2, followups: 3, words: 120 };

const ARROW = '→';
const RE_LINK_LINE = new RegExp(`^[ \\t]*(?:${ARROW}|->|=>)?[ \\t]*\\[([^\\]]+)\\]\\(([^)\\s]+)\\)[ \\t]*[.]?$`);
const RE_FOLLOWUPS = /^[ \t]*\**FOLLOW[ -]?UPS?\**[ \t]*:?\**[ \t]*(.*)$/i;

/** Splits a reply into its parts. Lenient: it reads what the model wrote. */
export function parseReply(text: string): Reply {
  const reply: Reply = { answer: '', bullets: [], links: [], followups: [] };
  const answer: string[] = [];
  for (const rawLine of sanitizeText(text).split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const fu = RE_FOLLOWUPS.exec(line);
    if (fu) {
      reply.followups.push(
        ...fu[1]
          .split('|')
          .map((q) => q.trim().replace(/^["'•\s]+|["'\s]+$/g, ''))
          .filter(Boolean),
      );
      continue;
    }
    const link = RE_LINK_LINE.exec(line);
    if (link) {
      reply.links.push({ label: link[1].trim(), href: link[2].trim() });
      continue;
    }
    if (line.startsWith('•')) {
      reply.bullets.push(line.replace(/^•\s*/, ''));
      continue;
    }
    if (line.startsWith(ARROW)) {
      // An arrow line without a proper link: keep its words in the answer.
      answer.push(line.replace(new RegExp(`^${ARROW}\\s*`), ''));
      continue;
    }
    answer.push(line);
  }
  reply.answer = answer.join(' ');
  return reply;
}

/** The canonical text of a reply, FOLLOWUPS line last. */
export function formatReply(r: Reply): string {
  const parts = [r.answer.trim()];
  if (r.bullets.length) parts.push(r.bullets.map((b) => `• ${b}`).join('\n'));
  if (r.links.length) parts.push(r.links.map((l) => `${ARROW} [${l.label}](${l.href})`).join('\n'));
  if (r.followups.length) parts.push(`FOLLOWUPS: ${r.followups.join(' | ')}`);
  return parts.filter(Boolean).join('\n\n');
}

/**
 * For the client while a reply streams in: the text to show, without the
 * FOLLOWUPS line (or the start of one still arriving).
 */
export function visibleText(text: string): string {
  const lines = text.split('\n');
  const kept = lines.filter((l, i) => {
    const t = l.trim().replace(/^\*+/, '').toUpperCase();
    if (!t) return true;
    if (t.startsWith('FOLLOWUP')) return false;
    // A last line that might be "FOLLOWUPS:" mid-arrival.
    if (i === lines.length - 1 && 'FOLLOWUPS:'.startsWith(t)) return false;
    return true;
  });
  return kept.join('\n').trimEnd();
}
