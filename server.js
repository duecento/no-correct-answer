import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { answerQuestion, createGame } from './game.js';
import { GeminiError, hasKey } from './gemini.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC = new URL('./public/', import.meta.url);
const FILES = new Set(['index.html', 'style.css', 'app.js', 'tiers.js']);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

async function readBody(req) {
  // Requiring JSON makes browsers block cross-site calls that would spend the key.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    throw new GeminiError('Expected JSON.', { status: 415 });
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw new GeminiError('Request too large.', { status: 413 });
  }
  try {
    return JSON.parse(raw) ?? {};
  } catch {
    throw new GeminiError('Invalid JSON.', { status: 400 });
  }
}

async function handle(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && pathname === '/api/status') {
    return json(res, 200, { ready: hasKey(), demo: process.env.NCA_DEMO === '1' });
  }
  if (req.method === 'POST' && pathname === '/api/games') {
    await readBody(req);
    return json(res, 201, await createGame());
  }
  const match = pathname.match(/^\/api\/games\/([\w-]+)\/answers\/(\d)$/);
  if (req.method === 'POST' && match) {
    const { answer, final } = await readBody(req);
    return json(res, 200, await answerQuestion(match[1], Number(match[2]), answer, final === true));
  }
  if (req.method === 'GET') {
    const name = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (FILES.has(name)) {
      const body = await readFile(new URL(name, PUBLIC));
      res.writeHead(200, { 'Content-Type': `${TYPES[extname(name)]}; charset=utf-8`, 'Cache-Control': 'no-cache' });
      return res.end(body);
    }
  }
  json(res, 404, { error: 'Not found.' });
}

createServer((req, res) => {
  handle(req, res).catch((err) => {
    const known = err instanceof GeminiError;
    if (!known) console.error(err);
    if (!res.headersSent) json(res, known ? err.status : 500, { error: known ? err.message : 'Something broke on the server.' });
  });
}).listen(PORT, HOST, () => {
  console.log(`NCA is running at http://localhost:${PORT}`);
  if (!hasKey()) console.log('No GEMINI_API_KEY found. Copy .env.example to .env and add your key.');
});
