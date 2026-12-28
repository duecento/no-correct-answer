// Turns an IP address into the id that player's history is stored under.
import { createHmac } from 'node:crypto';
import { secret } from './config.js';

const LOOPBACK = new Set(['127.0.0.1', '::1']);

// IPv6 homes get a whole /64 and devices hop around inside it, so only that part counts.
function network(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.split('%')[0].toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const full = ip.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return full.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':');
}

// `x-real-ip` is set by Vercel, or by server.js when running locally. Both
// overwrite whatever the visitor sent, so it can't be faked.
export function playerFor(request) {
  const ip = (request.headers.get('x-real-ip') ?? '').trim().replace(/^::ffff:(?=\d+\.)/i, '');
  if (LOOPBACK.has(ip)) return 'local';
  // IP addresses are personal data, so only a keyed hash is ever stored.
  return createHmac('sha256', `folder:${secret()}`).update(network(ip)).digest('hex').slice(0, 24);
}
