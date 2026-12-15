/**
 * Writes knowledge.json: what the chatbot knows, generated from the site's
 * data files. The server builds the same thing in memory at start; this file
 * is for reading it over. Run with `npm run knowledge`.
 */
import { writeFileSync } from 'fs';
import { buildKnowledge, knowledgeText } from '../api/_lib/knowledge.js';

const k = buildKnowledge();
writeFileSync('knowledge.json', JSON.stringify(k, null, 2) + '\n');
console.log(`knowledge.json: ${k.projects.length} projects, ${k.services.length} services, ${knowledgeText(k).length} chars of prompt text`);
