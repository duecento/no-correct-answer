// Each player's asked questions: a row in Supabase when it's configured, otherwise
// a folder on disk. `write` returns false if another request saved first.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasSupabase, isDemo } from './config.js';

const ROOT = process.env.NCA_DATA || fileURLToPath(new URL('../data/', import.meta.url));
const fileFor = (player) => join(ROOT, player, isDemo() ? 'asked-demo.json' : 'asked.json');

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

const disk = {
  async read(player) {
    const raw = readText(fileFor(player));
    return { asked: raw === null ? [] : JSON.parse(raw), version: raw };
  },
  async write(player, asked, version) {
    const file = fileFor(player);
    if (readText(file) !== version) return false;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(asked, null, 1));
    return true;
  },
};

async function table(query, options = {}) {
  const res = await fetch(`${process.env.SUPABASE_URL.trim().replace(/\/$/, '')}/rest/v1/nca_history${query}`, {
    ...options,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 409) return null; // someone else created this row first
  if (!res.ok) throw new Error(`Supabase returned ${res.status}: ${await res.text()}`);
  return res.json();
}

const supabase = {
  async read(player) {
    const [row] = await table(`?player=eq.${player}&select=asked,version`);
    return { asked: row?.asked ?? [], version: row?.version ?? null };
  },
  async write(player, asked, version) {
    const updated_at = new Date().toISOString();
    if (version === null) {
      return Boolean(await table('?select=player', { method: 'POST', body: JSON.stringify({ player, asked, updated_at }) }));
    }
    // Matching on version means this changes nothing if the row has moved on.
    const changed = await table(`?player=eq.${player}&version=eq.${version}&select=player`, {
      method: 'PATCH',
      body: JSON.stringify({ asked, version: version + 1, updated_at }),
    });
    return changed?.length === 1;
  },
};

const store = () => (hasSupabase() ? supabase : disk);
export const read = (player) => store().read(player);
export const write = (player, asked, version) => store().write(player, asked, version);
