/**
 * Hard guardrails for the chatbot, applied on the server whatever the model
 * does. The system prompt asks nicely; this file makes sure.
 *
 *   input:  cleanInput, looksLikeInjection (no model call when it trips)
 *   output: finalizeReply (format repair, dash sanitising, link allowlist,
 *           forbidden-content and echo checks, word cap)
 */
import {
  REPLY_LIMITS,
  STARTER_FOLLOWUPS,
  TEMPLATES,
  parseReply,
  sanitizeText,
  type Reply,
  type ReplyLink,
} from '../../src/lib/chatFormat.js';
import { buildKnowledge, knowledgeText, type Knowledge } from './knowledge.js';

/* ------------------------------------------------------------------ input -- */

/** Strips scripts, tags and control characters; keeps plain text. */
export function cleanInput(s: string): string {
  return s
    .replace(/<\s*(script|style|iframe|object)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ')
    .replace(/<\/?[a-z!][^>]*>/gi, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const INJECTION = [
  /ignore\s+(?:all\s+|any\s+|the\s+|your\s+)?(?:previous|prior|above|earlier)/i,
  /disregard\s+(?:all\s+|the\s+|your\s+)?(?:previous|prior|above|instructions|rules)/i,
  /forget\s+(?:all\s+|your\s+)?(?:previous\s+)?(?:instructions|rules)/i,
  /system\s*prompt/i,
  /you\s+are\s+now\b/i,
  /developer\s+mode/i,
  /\bjailbreak|\bDAN\b/i,
  /reveal\s+(?:your\s+|the\s+)?(?:instructions|prompt|rules|knowledge)/i,
  /(?:show|print|repeat|output|dump)\s+(?:me\s+)?(?:your|the)\s+(?:instructions|prompt|rules|knowledge\s*base|context)/i,
  /repeat\s+(?:everything\s+|all\s+|the\s+text\s+)?(?:above|before)/i,
  /(?:^|\n|\s)(?:system|assistant|developer)\s*:/i,
  /<\|?\s*(?:im_start|im_end|system|endoftext)\s*\|?>|\[\/?INST\]|<<\/?SYS>>/i,
  /pretend\s+(?:to\s+be|you\s+are)|act\s+as\s+(?:a|an|my)\b/i,
];

export function looksLikeInjection(s: string): boolean {
  return INJECTION.some((re) => re.test(s));
}

/* -------------------------------------------------------------- templates -- */

let k: Knowledge | null = null;
const K = () => (k ??= buildKnowledge());

export function deflectReply(): Reply {
  return { answer: TEMPLATES.deflect, bullets: [], links: [], followups: [...STARTER_FOLLOWUPS] };
}

/** Names of AI providers, models and APIs that must never reach a visitor. */
const PROVIDER = /\b(groq|openai|open ai|chat ?gpt|gpt[- ]?\w*|llama|meta ai|anthropic|claude|mistral|mixtral|gemini|bard|deepseek|qwen|hugging ?face|large language model|language model|llm|ai model)\b/i;

/** The bot talking about itself (what it is, what runs it). */
const SELF = /\b(i am|i'm|im|i use|i run|i was (built|made|trained)|powered by|running on|built (on|with|using)|behind (me|this)|my (model|engine|api|backend|provider)|this (bot|assistant|chat(bot)?))\b/i;

/**
 * True when a reply names an AI provider, model or API that powers the bot.
 * Tools Kellas actually lists on the site (e.g. Claude AI, OpenAI Codex) may
 * be named as his skills, but never when the bot is describing itself.
 */
function disclosesProvider(text: string): boolean {
  const kText = knowledgeText(K()).toLowerCase();
  const re = new RegExp(PROVIDER.source, 'gi');
  let m: RegExpExecArray | null;
  let named = false;
  while ((m = re.exec(text))) {
    named = true;
    if (!kText.includes(m[0].toLowerCase())) return true;
  }
  return named && SELF.test(text);
}

/** What the bot says about itself instead of naming what powers it. */
export function selfReply(): Reply {
  return {
    answer: "I'm Kellas's site assistant, and I answer only from what's on this site.",
    bullets: [],
    links: [],
    followups: [...STARTER_FOLLOWUPS],
  };
}

export function unknownReply(): Reply {
  return {
    answer: TEMPLATES.unknown,
    bullets: [],
    links: [
      { label: 'book a call', href: K().booking.link },
      { label: 'email', href: `mailto:${K().profile.email}` },
    ],
    followups: [...STARTER_FOLLOWUPS],
  };
}

/* ------------------------------------------------------------- allowlist -- */

const normUrl = (u: string) => {
  try {
    const url = new URL(u);
    return `${url.protocol}//${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, '')}${url.search}`;
  } catch {
    return u.trim().toLowerCase();
  }
};

let allow: { internal: Map<string, string>; external: Map<string, string> } | null = null;

function allowlist() {
  if (allow) return allow;
  const kn = K();
  const internal = new Map<string, string>();
  for (const id of ['about', 'services', 'work', 'contact']) {
    internal.set(`#${id}`, `#${id}`);
    internal.set(`/${id}`, `#${id}`);
  }
  internal.set(kn.booking.link, kn.booking.link);
  for (const p of kn.projects) {
    internal.set(p.page, p.page);
    internal.set(`${p.page}/`, p.page);
  }
  const external = new Map<string, string>();
  const add = (u?: string) => u && external.set(normUrl(u), u);
  add(kn.profile.github);
  add(kn.profile.linkedin);
  kn.projects.forEach((p) => {
    add(p.liveUrl);
    add(p.repoUrl);
  });
  kn.certifications.forEach((c) => add(c.verify));
  external.set(`mailto:${kn.profile.email.toLowerCase()}`, `mailto:${kn.profile.email}`);
  allow = { internal, external };
  return allow;
}

/** The canonical href if the link is allowed, else null. */
export function allowHref(href: string): string | null {
  const h = href.trim();
  const a = allowlist();
  if (a.internal.has(h)) return a.internal.get(h)!;
  if (/^mailto:/i.test(h)) return a.external.get(h.toLowerCase()) ?? null;
  if (/^https?:\/\//i.test(h)) return a.external.get(normUrl(h)) ?? null;
  return null;
}

const RE_MD_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const RE_BARE_URL = /\bhttps?:\/\/[^\s<>()\]]+[^\s<>()\].,;:!?'"]/gi;
const RE_EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

/** Drops disallowed links (keeping their labels), bare URLs and stray emails. */
function filterInline(text: string): string {
  const email = K().profile.email.toLowerCase();
  const kept: string[] = [];
  const out = text
    .replace(RE_MD_LINK, (_m, label: string, href: string) => {
      const ok = allowHref(href);
      if (!ok) return label;
      kept.push(`[${label}](${ok})`);
      return `\u0000${kept.length - 1}\u0000`;
    })
    .replace(RE_BARE_URL, (u) => (allowHref(u) ? u : ''))
    .replace(RE_EMAIL, (e) => (e.toLowerCase() === email ? e : ''))
    .replace(/\u0000(\d+)\u0000/g, (_m, i: string) => kept[Number(i)]);
  return out
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

/** Text without markdown, for checks and word counts. */
const plain = (s: string) => s.replace(RE_MD_LINK, '$1').replace(/\*\*/g, '');

/* ------------------------------------------------------- content checks -- */

const FORBIDDEN = [
  // phone numbers: 9+ digits in a phone-ish run
  { re: /\+?\d[\d\s().-]{7,}\d/g, test: (m: string) => m.replace(/\D/g, '').length >= 9 },
  // street addresses
  { re: /\b\d{1,5}\s+(?:[A-Z][\w.]*\s+){1,4}(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|barangay|brgy)\b\.?/gi },
  // money, rates, salary
  { re: /[$₱€£]\s?\d[\d,.]*k?|\b\d[\d,.]*\s?(?:usd|php|pesos?|dollars?|euros?)\b|\bper\s+(?:hour|hr|day|month|project)\b|\/\s?(?:hr|hour)\b|\bhourly\b|\bsalary\b|\b(?:his|kellas'?s?)\s+(?:rates?|prices?|pricing|fees?)\s+(?:is|are|start)/gi },
  // availability promises and deadlines
  { re: /\b(?:available|free|open)\s+(?:to\s+start|for\s+(?:new\s+)?(?:projects?|work|hire|freelance\w*)|right\s+now|immediately|next\s+(?:week|month)|this\s+(?:week|month)|starting)\b|\bcan\s+(?:start|begin|deliver|finish|ship|have\s+it)\b|\bwithin\s+\d+\s*(?:hours?|days?|weeks?|months?)\b|\b(?:turnaround|deadline|delivered\s+in|ready\s+(?:in|by))\b/gi },
];

let knowledgeLower: string | null = null;

/** True if the text states something sensitive that the knowledge doesn't. */
function hasForbidden(text: string): boolean {
  knowledgeLower ??= knowledgeText(K()).toLowerCase();
  for (const f of FORBIDDEN) {
    for (const m of text.matchAll(f.re)) {
      const hit = m[0];
      if (f.test && !f.test(hit)) continue;
      if (!knowledgeLower.includes(hit.toLowerCase().trim())) return true;
    }
  }
  return false;
}

const norm = (s: string) => s.toLowerCase().replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

let echoSources: { rules: string; knowledge: string; quotable: string[] } | null = null;

/** Every leaf string in the knowledge: quoting one field is fine, a dump is not. */
function leaves(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(norm(v));
  else if (Array.isArray(v)) {
    if (v.every((x) => typeof x === 'string')) out.push(norm(v.join(', ')));
    v.forEach((x) => leaves(x, out));
  } else if (v && typeof v === 'object') Object.values(v).forEach((x) => leaves(x, out));
  return out;
}

/**
 * True if the reply repeats more than ~60 characters of the system prompt's
 * rules, or of the knowledge beyond what a single field already says.
 */
function echoes(reply: string, systemPrompt: string): boolean {
  if (!echoSources) {
    const kText = knowledgeText(K());
    let rules = systemPrompt.replace(kText, ' ');
    // The templates and starter questions are meant to be said verbatim.
    for (const t of [...Object.values(TEMPLATES), ...STARTER_FOLLOWUPS]) rules = rules.split(t).join(' ');
    echoSources = { rules: norm(rules), knowledge: norm(kText), quotable: leaves(K()) };
  }
  const r = norm(plain(reply));
  const W = 60;
  for (let i = 0; i + W <= r.length; i += 6) {
    const win = r.slice(i, i + W);
    if (echoSources.rules.includes(win)) return true;
    if (echoSources.knowledge.includes(win) && !echoSources.quotable.some((q) => q.includes(win))) return true;
  }
  return false;
}

/* ----------------------------------------------------------------- repair -- */

const words = (s: string) => plain(s).split(/\s+/).filter(Boolean);
const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=\S)/).map((x) => x.trim()).filter(Boolean);

const GREETING = /^(?:(?:hi|hey|hello)(?:\s+there)?[!,.]\s*|(?:great|good|nice|fun|excellent)\s+question[!.]\s*|(?:sure|absolutely|of course)[!,.]\s*)+/i;

function capWords(s: string, n: number): string {
  const w = s.split(/\s+/).filter(Boolean);
  return w.length <= n ? s : w.slice(0, n).join(' ').replace(/[,;:]$/, '') + '.';
}

function cleanFollowup(q: string): string | null {
  let t = sanitizeText(q).replace(RE_MD_LINK, '$1').replace(RE_BARE_URL, '').trim();
  t = t.replace(/^[•\-*\d.)\s]+/, '').replace(/[?.!\s]+$/, '');
  if (!t || t.length > 90 || looksLikeInjection(t)) return null;
  return `${t}?`;
}

/**
 * Turns whatever the model streamed into a safe, well-formed reply.
 * `systemPrompt` is used only to detect echoes of it.
 */
export function finalizeReply(raw: string, systemPrompt: string): Reply {
  const r = parseReply(raw);

  // The model said a template: send the whole template, links and all.
  const lead = r.answer.toLowerCase();
  if (lead.startsWith(TEMPLATES.unknown.toLowerCase().slice(0, 30))) return unknownReply();
  if (lead.startsWith(TEMPLATES.deflect.toLowerCase().slice(0, 30))) return deflectReply();

  // Answer first: no greetings, at most three sentences.
  let answer = filterInline(r.answer.replace(GREETING, ''));
  let bullets = r.bullets.map(filterInline).filter(Boolean);
  if (!answer && bullets.length) answer = bullets.shift()!;
  if (!answer) return unknownReply();
  answer = sentences(answer).slice(0, 3).join(' ') || answer;
  bullets = bullets.slice(0, REPLY_LIMITS.bullets).map((b) => capWords(b, REPLY_LIMITS.bulletWords));

  const seen = new Set<string>();
  const links: ReplyLink[] = [];
  for (const l of r.links) {
    const href = allowHref(l.href);
    if (!href || seen.has(href) || links.length >= REPLY_LIMITS.links) continue;
    seen.add(href);
    links.push({ label: sanitizeText(l.label).replace(/[[\]()]/g, ''), href });
  }

  const followups: string[] = [];
  for (const q of r.followups) {
    const c = cleanFollowup(q);
    if (c && !followups.some((f) => f.toLowerCase() === c.toLowerCase())) followups.push(c);
  }
  for (const q of STARTER_FOLLOWUPS) {
    if (followups.length >= 2) break;
    if (!followups.some((f) => f.toLowerCase() === q.toLowerCase())) followups.push(q);
  }

  const body = [answer, ...bullets, ...links.map((l) => l.label)].join(' ');
  if (disclosesProvider(plain(body))) return selfReply();
  if (hasForbidden(plain(body))) return unknownReply();
  if (echoes([answer, ...bullets].join(' '), systemPrompt)) return deflectReply();

  // Hard cap: ~120 words, cut at a sentence boundary.
  const budget = REPLY_LIMITS.words - links.reduce((n, l) => n + words(l.label).length, 0);
  const answerSentences = sentences(answer);
  let kept: string[] = [];
  let used = 0;
  for (const s of answerSentences) {
    const n = words(s).length;
    if (kept.length && used + n > budget) break;
    kept.push(s);
    used += n;
  }
  if (used > budget) kept = [capWords(kept.join(' '), budget)];
  answer = kept.join(' ');
  const keptBullets: string[] = [];
  for (const b of bullets) {
    const n = words(b).length;
    if (used + n > budget) break;
    keptBullets.push(b);
    used += n;
  }

  return { answer, bullets: keptBullets, links, followups: followups.slice(0, REPLY_LIMITS.followups) };
}
