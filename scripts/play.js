// Starts NCA and opens it in Chrome. Uses the canned demo until .env has a Gemini key.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const real = Boolean(process.env.GEMINI_API_KEY?.trim());
if (!real) process.env.PORT = '3001';
const url = `http://localhost:${Number(process.env.PORT) || 3000}`;

const isUp = () => fetch(`${url}/api/status`).then((r) => r.json()).then((s) => 'ready' in s).catch(() => false);

function openChrome() {
  const [command, args] = {
    win32: ['cmd', ['/c', 'start', '', 'chrome', url]],
    darwin: ['open', ['-a', 'Google Chrome', url]],
  }[process.platform] ?? ['google-chrome', [url]];
  const failed = () => console.log(`Could not open Chrome. Open ${url} yourself.`);
  spawn(command, args, { stdio: 'ignore' }).on('error', failed).on('exit', (code) => code && failed());
}

if (await isUp()) {
  console.log(`NCA is already running at ${url}`);
  openChrome();
} else {
  if (!real) console.log('No Gemini key in .env yet, so this is the canned demo.');
  await import(real ? '../server.js' : './demo.js');
  for (let i = 0; i < 50 && !(await isUp()); i++) await new Promise((done) => setTimeout(done, 100));
  openChrome();
  console.log('Keep this window open while you play. Press Ctrl+C to stop.');
}
