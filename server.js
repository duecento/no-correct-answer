// Runs NCA on your own computer. On Vercel this file isn't used: the files in
// api/ become functions and public/ is served directly.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import * as answers from './api/answers.js';
import * as games from './api/games.js';
import * as status from './api/status.js';
import { hasKey } from './lib/config.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC = new URL('./public/', import.meta.url);
const FILES = new Set(['index.html', 'style.css', 'app.js', 'tiers.js']);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const API = { '/api/answers': answers, '/api/games': games, '/api/status': status };
const MAX_BODY = 64 * 1024;

async function callFunction(run, req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return Response.json({ error: 'Request too large.' }, { status: 413 });
    chunks.push(chunk);
  }
  const headers = new Headers({ 'x-real-ip': req.socket.remoteAddress ?? '' });
  if (req.headers['content-type']) headers.set('content-type', req.headers['content-type']);
  const body = req.method === 'GET' ? undefined : Buffer.concat(chunks);
  return run(new Request(`http://localhost${req.url}`, { method: req.method, headers, body }));
}

async function respond(req) {
  const { pathname } = new URL(req.url, 'http://localhost');
  const run = API[pathname]?.[req.method];
  if (run) return callFunction(run, req);
  const name = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (req.method === 'GET' && FILES.has(name)) {
    return new Response(await readFile(new URL(name, PUBLIC)), {
      headers: { 'Content-Type': `${TYPES[extname(name)]}; charset=utf-8`, 'Cache-Control': 'no-cache' },
    });
  }
  return Response.json({ error: 'Not found.' }, { status: 404 });
}

createServer(async (req, res) => {
  try {
    const response = await respond(req);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(PORT, HOST, () => {
  console.log(`NCA is running at http://localhost:${PORT}`);
  if (!hasKey()) console.log('No GEMINI_API_KEY found. Copy .env.example to .env and add your key.');
});
