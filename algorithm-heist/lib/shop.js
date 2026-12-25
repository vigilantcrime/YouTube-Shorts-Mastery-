import { readFileSync } from 'node:fs';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export const config = JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));

export const FILES = {
  plan: ['The Algorithm Heist.pdf', 'application/pdf', 'attachment'],
  room: ['Control Room.html', 'text/html; charset=utf-8', 'inline'],
  ledger: ['The Ledger.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'attachment'],
  skills: ['Nine skills.zip', 'application/zip', 'attachment'],
  all: ['The Algorithm Heist.zip', 'application/zip', 'attachment'],
};

const keyOf = (hex) => {
  if (!/^[0-9a-f]{64}$/i.test(hex || '')) throw new Error('DELIVERY_KEY must be 64 hex characters');
  return Buffer.from(hex, 'hex');
};

// AES-256-GCM. Layout: 12-byte nonce, 16-byte tag, data. The file id is bound in, so files can't be swapped.
export function seal(id, data, hex) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', keyOf(hex), iv).setAAD(Buffer.from(id));
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function unseal(id, box, hex) {
  const d = createDecipheriv('aes-256-gcm', keyOf(hex), box.subarray(0, 12)).setAAD(Buffer.from(id)).setAuthTag(box.subarray(12, 28));
  return Buffer.concat([d.update(box.subarray(28)), d.final()]);
}
export const openFile = (id, hex) => unseal(id, readFileSync(new URL(`../vault/${id}.enc`, import.meta.url)), hex);

// What still has to be filled in before the shop may take money.
export function missing(env = process.env, cfg = config) {
  const m = [];
  if (!/^(sk|rk)_(test|live)_\w+/.test(env.STRIPE_SECRET_KEY || '')) m.push('STRIPE_SECRET_KEY');
  if (!/^[0-9a-f]{64}$/i.test(env.DELIVERY_KEY || '')) m.push('DELIVERY_KEY');
  if (!cfg.sellerName) m.push('sellerName');
  if (!cfg.sellerAddress) m.push('sellerAddress');
  return m;
}

export async function stripe(path, params, env = process.env) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: params ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'stripe-version': '2025-09-30.clover', ...(params && { 'content-type': 'application/x-www-form-urlencoded' }) },
    body: params ? new URLSearchParams(params).toString() : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'Stripe ' + r.status), { status: r.status });
  return j;
}

export function reply(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('cache-control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (Buffer.isBuffer(body)) return res.end(body);
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}
