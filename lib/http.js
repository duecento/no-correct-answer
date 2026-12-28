// Shared plumbing for the API functions.
import { missingSetup } from './config.js';
import { GeminiError } from './gemini.js';
import { playerFor } from './player.js';

const MAX_BODY = 64 * 1024;
const NO_STORE = { 'Cache-Control': 'no-store' };

async function readJson(request) {
  // Requiring JSON makes browsers block cross-site calls that would spend the key.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new GeminiError('Expected JSON.', { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new GeminiError('Request too large.', { status: 413 });
  try {
    return JSON.parse(raw) ?? {};
  } catch {
    throw new GeminiError('Invalid JSON.', { status: 400 });
  }
}

// Slows down anyone burning through the Gemini key. Counts live in memory, so on
// Vercel each running instance keeps its own: a brake, not a hard limit.
const hits = new Map();
function limit(name, player, max, minutes) {
  const now = Date.now();
  if (hits.size > 5000) for (const [key, entry] of hits) if (entry.until < now) hits.delete(key);
  const key = `${name}:${player}`;
  let entry = hits.get(key);
  if (!entry || entry.until < now) hits.set(key, (entry = { count: 0, until: now + minutes * 60_000 }));
  if (++entry.count > max) {
    throw new GeminiError(`That’s a lot of ${name} in a short time. Try again in a few minutes.`, { status: 429 });
  }
}

export function post(rate, run) {
  return async (request) => {
    try {
      const body = await readJson(request);
      const missing = missingSetup();
      if (missing.length) throw new GeminiError(`NCA isn’t set up yet. Missing: ${missing.join(', ')}.`, { status: 503 });
      const player = playerFor(request);
      limit(rate.name, player, rate.max, rate.minutes);
      return Response.json(await run(body, player), { headers: NO_STORE });
    } catch (err) {
      const known = err instanceof GeminiError;
      if (!known) console.error(err);
      return Response.json(
        { error: known ? err.message : 'Something broke on the server.' },
        { status: known ? err.status : 500, headers: NO_STORE },
      );
    }
  };
}
