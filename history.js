// Remembers every question ever asked, across restarts, so none comes back.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const demo = process.env.NCA_DEMO === '1';
const FILE = process.env.NCA_HISTORY
  || fileURLToPath(new URL(demo ? './data/asked-demo.json' : './data/asked.json', import.meta.url));

const FILLER = new Set(('a an and the of in on at to for from with by or is are be it its that this ' +
  'name something someone thing you your youd would could might can do people one').split(' '));

// The words that carry a question's meaning: "Name a pizza topping" -> pizza, topping
function keywords(question) {
  const words = question.toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];
  const kept = words.filter((word) => !FILLER.has(word));
  return new Set((kept.length ? kept : words).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word)));
}

function similar(a, b) {
  const shared = [...a].filter((word) => b.has(word)).length;
  return shared / (a.size + b.size - shared) >= 0.6;
}

function load() {
  try {
    const saved = JSON.parse(readFileSync(FILE, 'utf8'));
    return saved.filter((q) => typeof q === 'string');
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Could not read ${FILE}, starting a new history:`, err.message);
    return [];
  }
}

let asked = load().map((text) => ({ text, words: keywords(text) }));

export const askedCount = () => asked.length;
export const recentlyAsked = (limit) => asked.slice(-limit).map((q) => q.text);

// Records the question and returns true, or returns false if it has been asked before.
export function claim(text) {
  const words = keywords(text);
  if (asked.some((q) => similar(q.words, words))) return false;
  asked.push({ text, words });
  save();
  return true;
}

export function forgetAll() {
  asked = [];
  save();
}

function save() {
  try {
    mkdirSync(dirname(FILE), { recursive: true });
    writeFileSync(FILE, JSON.stringify(asked.map((q) => q.text), null, 1));
  } catch (err) {
    console.error('Could not save the question history:', err.message);
  }
}
