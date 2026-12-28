import { CROWD, ROW_FLOORS, TIERS, rangeLabel } from './tiers.js';

const SECONDS = 30;
const COLUMNS = 7;
const TIER_BACKGROUNDS = ['#4a2858', '#40214d', '#351a42', '#291235', '#1b0923'];
const YOURS = '#ff7350';
const OTHERS = ['#9c86a8', '#7d6789'];
const REST = '#553c61';

const $ = (id) => document.getElementById(id);
const panel = $('panel');
const board = $('board');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');
const number = (n) => n.toLocaleString('en-GB');
const percent = (n) => `${((n / CROWD) * 100).toFixed(1)}%`;
const people = (n) => (n === 1 ? '1 person' : `${number(n)} people`);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

let game = null;
let chip = null;

/* ---------- small DOM helpers ---------- */

function put(node, props, children) {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}
const h = (tag, props, ...children) => put(document.createElement(tag), props, children);
const s = (tag, props, ...children) => put(document.createElementNS('http://www.w3.org/2000/svg', tag), props, children);
const icon = (id) => s('svg', { class: 'icon', 'aria-hidden': 'true' }, s('use', { href: `#${id}` }));
const show = (...nodes) => panel.replaceChildren(...nodes.filter(Boolean));
const say = (message) => { $('live').textContent = message; };
const tierOf = (id) => TIERS.find((t) => t.id === id);

async function api(path, body) {
  let res;
  try {
    res = await fetch(path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the game server. Is it still running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
  return data;
}

/* ---------- board ---------- */

function buildBoard() {
  board.replaceChildren(...TIERS.map((tier, i) =>
    h('div', { class: 'tier', style: `--tier-bg:${TIER_BACKGROUNDS[i]}` },
      h('p', { class: 'tier-label' }, h('b', {}, tier.name), tier.meaning, h('br'), rangeLabel(i)),
      h('div', { class: 'cells' }, Array.from({ length: COLUMNS * 2 }, () => h('span', {}, icon(tier.id)))))));
  chip = null;
  setCount(CROWD, 'people asked');
}

function setCount(value, note) {
  $('count').textContent = number(Math.round(value));
  if (note) $('count-note').textContent = note;
}

const cells = () => [...board.querySelectorAll('.cells span')];

// Position of the chip when centred on a cell, kept inside the medal area.
function chipSpot(row, col) {
  const box = board.getBoundingClientRect();
  const area = board.querySelector('.cells').getBoundingClientRect();
  const cell = area.width / COLUMNS;
  const rowHeight = area.height / 2;
  const left = area.left - box.left;
  const wanted = left + (col + 0.5) * cell - chip.offsetWidth / 2;
  const x = Math.max(left, Math.min(wanted, left + area.width - chip.offsetWidth));
  const y = area.top - box.top + (row + 0.5) * rowHeight - chip.offsetHeight / 2;
  return `translate(${x}px, ${y}px)`;
}

function placeChip(label) {
  buildBoard();
  chip = h('div', { class: 'chip waiting' }, h('span', {}, label));
  chip.style.maxWidth = `${board.querySelector('.cells').getBoundingClientRect().width}px`;
  board.append(chip);
  chip.dataset.row = -1;
  chip.dataset.col = 3;
  chip.style.transform = chipSpot(-1, 3);
}

function knock(row) {
  const reach = chip.getBoundingClientRect();
  for (const cell of cells().slice(row * COLUMNS, (row + 1) * COLUMNS)) {
    const box = cell.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    if (middle < reach.left || middle > reach.right) continue;
    cell.style.setProperty('--fly', `${Math.random() * 240 - 120}%`);
    cell.style.setProperty('--spin', `${Math.random() * 360 - 180}deg`);
    cell.classList.add('hit');
  }
}

function countTo(from, to, ms) {
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / ms);
    setCount(from + (to - from) * t);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function drop(result) {
  chip.classList.remove('waiting');
  $('count-note').textContent = 'people said it';
  let col = 3;
  let shown = CROWD;
  for (let row = 0; row <= result.row; row++) {
    const step = col === 0 ? 1 : col === COLUMNS - 1 ? -1 : Math.random() < 0.5 ? -1 : 1;
    const from = chip.style.transform;
    col += step;
    const to = chipSpot(row, col);
    const target = row === result.row ? result.count : ROW_FLOORS[row];
    if (!calm.matches) {
      const ms = 260 + row * 28; // slower as it gets deeper
      countTo(shown, target, ms);
      chip.animate([{ transform: from }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.5, 0, .9, .6)' });
      chip.style.transform = to;
      await wait(ms);
    } else {
      chip.style.transform = to;
    }
    shown = target;
    chip.dataset.row = row;
    chip.dataset.col = col;
    knock(row);
  }
  await wait(30);
  setCount(result.count, result.count === 1 ? 'person said it' : 'people said it');
  chip.append(icon(result.medal));
  chip.style.transform = chipSpot(result.row, col);
  knock(result.row); // the medal makes the chip wider
  await wait(calm.matches ? 0 : 750);
}

addEventListener('resize', () => {
  if (chip) chip.style.transform = chipSpot(Number(chip.dataset.row), Number(chip.dataset.col));
});

/* ---------- pie ---------- */

function pieAndKey(slices) {
  let turn = 0;
  let other = 0;
  const parts = slices.map((slice) => {
    const start = turn;
    turn += slice.count / CROWD;
    const color = slice.yours ? YOURS : slice.rest ? REST : OTHERS[other++ % 2];
    return { ...slice, start, end: turn, color };
  });
  const point = (t, r) => [50 + r * Math.sin(t * 2 * Math.PI), 50 - r * Math.cos(t * 2 * Math.PI)];
  const pairs = new Map();
  const highlight = (part, on) => pairs.get(part).forEach((node) => node?.classList.toggle('active', on));
  const hover = (part) => ({ onmouseenter: () => highlight(part, true), onmouseleave: () => highlight(part, false) });

  const paths = parts.map((part) => {
    pairs.set(part, []);
    if (part.count <= 0) return null;
    const radius = part.yours ? 50 : 45;
    const [x1, y1] = point(part.start, radius);
    const [x2, y2] = point(part.end, radius);
    const large = part.end - part.start > 0.5 ? 1 : 0;
    const path = s('path', { d: `M50 50L${x1} ${y1}A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}Z`, fill: part.color, class: part.yours ? 'mine' : null, ...hover(part) },
      s('title', {}, `${part.label}: ${people(part.count)}, ${percent(part.count)}`));
    pairs.get(part).push(path);
    return path;
  });
  const rows = parts.map((part) => {
    const row = h('tr', { class: part.yours ? 'yours' : null, ...hover(part) },
      h('th', { scope: 'row' }, h('span', { class: 'swatch', style: `background:${part.color}` }), part.label, part.yours ? ' (you)' : ''),
      h('td', {}, number(part.count)),
      h('td', {}, percent(part.count)));
    pairs.get(part).push(row);
    return row;
  });
  return h('div', { class: 'crowd' },
    s('svg', { class: 'pie', viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Pie chart of how many people gave each answer. The table beside it has the figures.' }, ...paths),
    h('table', { class: 'key' }, h('caption', {}, 'AI-estimated crowd of 1,000 people'), h('tbody', {}, rows)));
}

/* ---------- screens ---------- */

function drawProgress() {
  $('progress').hidden = !game;
  if (!game) return;
  $('progress').replaceChildren(...game.questions.map((_, i) => {
    const result = game.results[i];
    const name = result ? (result.medal ? tierOf(result.medal).name : 'no medal') : i === game.index ? 'current' : 'to come';
    return h('li', { class: result?.medal ? 'won' : i === game.index ? 'now' : null, 'aria-label': `Question ${i + 1}: ${name}` },
      result?.medal ? icon(result.medal) : result ? '–' : String(i + 1));
  }));
}

function home(error) {
  game = null;
  drawProgress();
  buildBoard();
  show(
    h('h1', {}, 'No Correct Answers'),
    h('p', { class: 'lede' }, 'Eight questions, thirty seconds each. You can’t be wrong, only predictable.'),
    h('p', { class: 'soft' }, 'Your answer falls down the board until it reaches the number of people who’d say the same. The fewer they are, the further it falls and the better the medal. If an answer doesn’t fit the question, you’ll be asked for another before time runs out.'),
    error ? h('p', { class: 'error', role: 'alert' }, error) : null,
    h('button', { class: 'button', onclick: start }, error ? 'Try again' : 'Start a puzzle'),
  );
}

async function start() {
  game = null;
  drawProgress();
  buildBoard();
  show(h('h2', {}, 'Writing your eight questions…'), h('p', { class: 'soft' }, 'The AI makes a fresh puzzle every time, so this takes a few seconds.'));
  say('Writing your puzzle');
  try {
    const { token, questions } = await api('/api/games', {});
    game = { token, questions, index: 0, results: [] };
    ask();
  } catch (err) {
    home(err.message);
  }
}

// After a rejected answer, `again` carries the time left and what was turned down.
function ask(again) {
  const total = SECONDS * 1000;
  const time = again?.left ?? total;
  const question = game.questions[game.index];
  buildBoard();
  drawProgress();

  const seconds = h('strong', {}, String(Math.ceil(time / 1000)));
  const fill = h('div', { class: 'fill', style: `transform:scaleX(${time / total})` });
  const timer = h('div', { class: 'timer', role: 'timer', 'aria-label': 'Seconds left' }, seconds, h('div', { class: 'track' }, fill));
  const input = h('input', {
    type: 'text', name: 'answer', maxlength: 60, autocomplete: 'off', enterkeyhint: 'send',
    'aria-label': 'Your answer', placeholder: 'Type any answer',
  });
  const deadline = performance.now() + time;
  let done = false;

  const finish = (answer) => {
    if (done) return;
    done = true;
    clearInterval(clock);
    const left = Math.max(0, deadline - performance.now());
    // Out of time with nothing new typed: the last rejected answer stands.
    submit(answer || again?.answer || '', left);
  };
  const clock = setInterval(() => {
    const left = Math.max(0, deadline - performance.now());
    const whole = Math.ceil(left / 1000);
    if (seconds.textContent !== String(whole)) {
      seconds.textContent = whole;
      if (whole === 10 && time > 10_000) say('Ten seconds left');
    }
    fill.style.transform = `scaleX(${left / total})`;
    timer.classList.toggle('low', left <= 10_000);
    if (left === 0) finish(input.value.trim()); // whatever is typed still counts
  }, 100);

  show(
    h('p', { class: 'soft' }, `Question ${game.index + 1} of ${game.questions.length}`),
    h('h2', {}, question),
    again ? h('p', { class: 'error' }, h('b', {}, `“${again.label}” doesn’t fit this question.`), ' Give another answer in the time you have left.') : null,
    timer,
    h('form', {
      class: 'answer',
      onsubmit: (event) => {
        event.preventDefault();
        const answer = input.value.trim();
        if (answer) finish(answer);
        else input.focus();
      },
    }, input, h('button', { class: 'button' }, 'Drop it')),
  );
  if (narrow.matches) scrollTo({ top: 0 });
  input.focus();
  say(again ? `${again.label} doesn’t fit this question. Give another answer. ${Math.ceil(time / 1000)} seconds left.` : question);
}

// The clock is paused while the answer is judged; `left` is what remains of it.
async function submit(answer, left) {
  const { index } = game;
  if (answer) placeChip(answer);
  show(
    h('p', { class: 'soft' }, `Question ${index + 1} of ${game.questions.length}`),
    h('h2', {}, game.questions[index]),
    h('p', { class: 'soft' }, answer ? `Asking the crowd…${left > 0 ? ' The clock is paused.' : ''}` : 'Time’s up. Checking what the crowd said…'),
  );
  if (narrow.matches && answer) $('board-wrap').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });

  let result;
  try {
    result = await api('/api/answers', { token: game.token, index, answer, final: left <= 0, ruling: game.ruling });
  } catch (err) {
    const retry = h('button', { class: 'button', onclick: () => submit(answer, left) }, 'Try again');
    show(
      h('h2', {}, game.questions[index]),
      h('p', { class: 'error', role: 'alert' }, `${err.message} Your answer is safe, and the clock is stopped.`),
      retry,
      h('p', {}, h('button', { class: 'button', onclick: () => home() }, 'Back to start')),
    );
    if (narrow.matches) scrollTo({ top: 0 });
    retry.focus();
    return;
  }
  game.ruling = result.ruling;
  if (result.retry) return ask({ left, answer, label: result.label });
  if (result.medal) await drop(result);
  else buildBoard();
  game.results[index] = result;
  reveal(result);
}

function reveal(result) {
  drawProgress();
  const last = game.index === game.questions.length - 1;
  const tier = result.medal && tierOf(result.medal);
  const headline = tier
    ? `${tier.name} for “${result.label}”`
    : result.offTopic ? `No medal for “${result.label}”`
    : result.label ? 'No medal for that one' : 'Time’s up';
  const tail = result.offTopic ? `It’s off topic, so it wins nothing. ${people(result.count)} out of 1,000 said it, or ${percent(result.count)}.`
    : tier ? `${result.countedAs ? `Counted as “${result.countedAs}”. ` : ''}${people(result.count)} out of 1,000 said it. That’s ${percent(result.count)}.` : 'Here’s what the crowd said.';
  const next = h('button', {
    class: 'button',
    onclick: () => {
      if (last) return results();
      game.index++;
      ask();
    },
  }, last ? 'See your medals' : 'Next question');

  show(
    h('p', { class: 'soft' }, game.questions[game.index]),
    h('div', { class: 'verdict' }, tier ? icon(tier.id) : null, h('h2', {}, headline)),
    h('p', {}, h('b', {}, tail), ' ', result.comment),
    pieAndKey(result.slices),
    next,
  );
  say(`${headline}. ${tail}`);
  if (narrow.matches) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  next.focus({ preventScroll: true });
}

function results() {
  buildBoard();
  const tally = [...TIERS].reverse()
    .map((tier) => ({ tier, won: game.results.filter((r) => r.medal === tier.id).length }))
    .filter(({ won }) => won > 0);
  const again = h('button', { class: 'button', onclick: start }, 'Play a new puzzle');
  show(
    h('h1', {}, 'Your medals'),
    tally.length
      ? h('ul', { class: 'tally' }, tally.map(({ tier, won }) => h('li', {}, icon(tier.id), `${won} ${tier.name}`)))
      : h('p', { class: 'lede' }, 'None this time. Any answer that fits the question wins one, so have another go.'),
    again,
    h('ol', { class: 'recap' }, game.results.map((r, i) => h('li', {},
      r.medal ? icon(r.medal) : h('span', { class: 'none' }),
      h('div', {}, h('small', {}, game.questions[i]), h('b', {}, r.label || 'No answer'), r.countedAs ? ` (counted as ${r.countedAs})` : ''),
      h('span', { class: 'num' }, r.count != null ? percent(r.count) : '–')))),
  );
  if (narrow.matches) scrollTo({ top: 0 });
  again.focus({ preventScroll: true });
}

/* ---------- go ---------- */

home();
document.fonts?.ready.then(() => dispatchEvent(new Event('resize')));
api('/api/status').then(({ ready, demo, missing }) => {
  $('demo').hidden = !demo;
  if (!ready && !game) {
    show(
      h('h1', {}, 'No Correct Answers'),
      h('p', { class: 'lede' }, `The game isn’t set up yet. It still needs ${missing.join(', ')}.`),
      h('p', { class: 'soft' }, 'The README explains where each one goes.'),
    );
  }
}).catch(() => {});
