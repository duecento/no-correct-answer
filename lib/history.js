// Remembers every question each player has been asked, separately for each player,
// so none comes back to them. Other players can still get the same questions.
import { read, write } from './storage.js';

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

async function load(player) {
  const { asked, version } = await read(player);
  return { asked: asked.filter((q) => typeof q === 'string'), version };
}

export const askedBefore = async (player) => (await load(player)).asked;

// Records up to `max` of these questions as asked. Returns the ones that were new,
// and the full list including anything another request saved in the meantime.
export async function claim(player, questions, max) {
  for (let tries = 0; tries < 6; tries++) {
    const { asked, version } = await load(player);
    const known = asked.map(keywords);
    const fresh = [];
    for (const question of questions) {
      if (fresh.length === max) break;
      const words = keywords(question);
      if (known.some((other) => similar(other, words))) continue;
      known.push(words);
      fresh.push(question);
    }
    const all = [...asked, ...fresh];
    if (!fresh.length || await write(player, all, version)) return { fresh, asked: all };
    await new Promise((done) => setTimeout(done, 50 + Math.random() * 150));
  }
  throw new Error('Question history kept changing; gave up saving.');
}

export async function forgetAll(player) {
  const { version } = await load(player);
  await write(player, [], version);
}
