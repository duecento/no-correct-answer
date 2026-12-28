import { isDemo, missingSetup } from '../lib/config.js';

export function GET() {
  const missing = missingSetup();
  return Response.json({ ready: missing.length === 0, missing, demo: isDemo() }, { headers: { 'Cache-Control': 'no-store' } });
}
