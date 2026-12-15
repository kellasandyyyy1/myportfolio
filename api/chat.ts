/**
 * Vercel serverless function: POST /api/chat → streamed Groq reply (SSE).
 * All logic lives in ./_lib/chat.ts, shared with the Express dev server.
 * Needs GROQ_API_KEY (and optionally GROQ_MODEL) in the project's env vars.
 */
import { handleChatRequest } from './_lib/chat.js';

export const config = { maxDuration: 30 };

export default handleChatRequest;
