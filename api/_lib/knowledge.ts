/**
 * The chatbot's knowledge, generated from the same data files the pages render
 * from (src/data/site.ts and src/data/projects.ts). Nothing here is written by
 * hand: change the site and the bot changes with it.
 *
 * Built once per server start / cold start. `npm run knowledge` writes the same
 * object to knowledge.json for inspection.
 *
 * Imports use .js extensions so Vercel's per-file ESM output resolves them.
 */
import {
  APPROACH,
  BOOKING,
  CERTIFICATIONS,
  EXPERIENCES,
  HERO_BIO,
  HERO_STATS,
  HOW_I_THINK,
  PROFILE,
  SERVICES,
  SKILLS,
  TECH_STACK,
  bioText,
} from '../../src/data/site.js';
import { WORKS, workPath } from '../../src/data/projects.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ym = (v: string) => {
  const [y, m] = v.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

export function buildKnowledge() {
  return {
    profile: { ...PROFILE },
    bio: HERO_BIO.map(bioText),
    stats: HERO_STATS.map((s) => ({ ...s })),
    howIThink: HOW_I_THINK.filter((n) => n.desc).map((n) => ({ step: n.name, description: n.desc })),
    approach: {
      intro: APPROACH.intro,
      layers: APPROACH.stages.map((s) => ({ layer: s.tag, focus: s.label, detail: s.desc })),
    },
    services: SERVICES.map((s) => ({ title: s.title, description: s.description })),
    projects: WORKS.map((p) => ({
      title: p.title,
      slug: p.slug,
      page: workPath(p),
      tags: p.tags,
      ...(p.liveUrl ? { liveUrl: p.liveUrl } : {}),
      ...(p.repoUrl ? { repoUrl: p.repoUrl } : {}),
      ...(p.summary ? { summary: p.summary } : {}),
      ...(p.role ? { role: p.role } : {}),
      ...(p.year ? { year: p.year } : {}),
    })),
    experience: EXPERIENCES.map((e) => ({
      role: e.role,
      company: e.company,
      location: e.location,
      type: e.employmentType,
      from: ym(e.start),
      to: e.end ? ym(e.end) : 'present',
      summary: e.summary,
      highlights: e.highlights,
      skills: e.skills,
    })),
    stack: TECH_STACK.map((g) => ({ category: g.category, tools: g.tools })),
    skills: SKILLS,
    certifications: CERTIFICATIONS.map((c) => ({ title: c.title, issuer: c.issuer, verify: c.verifyUrl })),
    booking: {
      what: `free ${BOOKING.callMinutes}-minute intro call`,
      timezone: `${BOOKING.hostLabel} (${BOOKING.hostZone})`,
      window: `slots up to ${BOOKING.daysAhead} days ahead`,
      topics: BOOKING.topics,
      link: BOOKING.href,
    },
    pages: {
      services: '#services',
      contact: '#contact',
      work: '/work/<slug>',
      blog: PROFILE.blog,
    },
  };
}

export type Knowledge = ReturnType<typeof buildKnowledge>;

/** Compact plain text for the system prompt: one fact per line, no fluff. */
export function knowledgeText(k: Knowledge = buildKnowledge()): string {
  const L: string[] = [];
  const p = k.profile;
  L.push('## profile');
  L.push(`name: ${p.name}`, `role: ${p.role}`, `based in: ${p.location}`);
  L.push(`email: ${p.email}`, `github: ${p.github}`, `linkedin: ${p.linkedin}`);
  L.push(`stats shown on the site: ${k.stats.map((s) => `${s.label} ${s.value}`).join('; ')}`);

  L.push('', '## bio (his own words, first person)');
  k.bio.forEach((b) => L.push(b));

  L.push('', '## how he thinks (his process, in order)');
  k.howIThink.forEach((s, i) => L.push(`${i + 1}. ${s.step}: ${s.description}`));

  L.push('', '## approach');
  L.push(k.approach.intro);
  k.approach.layers.forEach((l) => L.push(`- ${l.layer}: ${l.focus} (${l.detail})`));

  L.push('', '## services (page: #services)');
  k.services.forEach((s) => L.push(`- ${s.title}: ${s.description}`));

  L.push('', '## projects (each has a page at /work/<slug>)');
  k.projects.forEach((pr) => {
    const bits = [`${pr.title}`, `page: ${pr.page}`, `tags: ${pr.tags.join(', ') || 'none listed'}`];
    if (pr.liveUrl) bits.push(`live: ${pr.liveUrl}`);
    if (pr.repoUrl) bits.push(`code: ${pr.repoUrl}`);
    if (pr.role) bits.push(`role: ${pr.role}`);
    if (pr.year) bits.push(`year: ${pr.year}`);
    L.push(`- ${bits.join(' | ')}`);
    if (pr.summary) L.push(`  summary: ${pr.summary}`);
  });

  L.push('', '## experience (newest first)');
  k.experience.forEach((e) => {
    L.push(`- ${e.role} at ${e.company} (${e.location}, ${e.type}), ${e.from} to ${e.to}: ${e.summary}`);
    e.highlights.forEach((h) => L.push(`  * ${h}`));
    L.push(`  skills: ${e.skills.join(', ')}`);
  });

  L.push('', '## stack');
  k.stack.forEach((g) => L.push(`- ${g.category.toLowerCase()}: ${g.tools.join(', ')}`));
  L.push(`skills: ${k.skills.join(', ')}`);

  L.push('', '## certifications');
  k.certifications.forEach((c) => L.push(`- ${c.title} (${c.issuer}), verify: ${c.verify}`));

  L.push('', '## booking and contact (page: #contact)');
  const b = k.booking;
  L.push(`book a call: ${b.what}, ${b.timezone}, ${b.window}, topics: ${b.topics.join(', ')}. link: ${b.link}`);
  L.push(`email: ${p.email}`);

  return L.join('\n');
}
