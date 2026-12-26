import { readFileSync } from 'node:fs';
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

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

export async function stripe(path, params, once) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: params ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY, 'stripe-version': '2025-09-30.clover', ...(once && { 'idempotency-key': once }), ...(params && { 'content-type': 'application/x-www-form-urlencoded' }) },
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

export const ORDER = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
export const money = (n, c = config.currency) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: c.toUpperCase(), minimumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100);
export const day = (seconds) => new Date(seconds * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

// The address people see. Links in emails never come from whatever the caller says the host is, if we know better.
export function siteOf(req, env = process.env) {
  const live = env.SITE_URL || (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return (live || `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`).replace(/\/$/, '');
}

export async function rawBody(req, max = 1e6) {
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw Object.assign(new Error('too big'), { status: 413 }); parts.push(Buffer.from(c)); }
  return Buffer.concat(parts);
}
// JSON only: a form on someone else's site can't send that without asking first. The host may have read it for us already.
export async function jsonBody(req) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return null;
  try {
    let j = req.body;
    if (j === undefined) j = await rawBody(req, 2e4);
    if (Buffer.isBuffer(j) || typeof j === 'string') j = JSON.parse(j.toString('utf8'));
    return j && typeof j === 'object' && !Array.isArray(j) ? j : null;
  } catch { return null; }
}

// Is this really from Stripe, and recent? https://docs.stripe.com/webhooks#verify-manually
export function fromStripe(raw, header, secret, now = Date.now()) {
  const v = (header || '').split(',').map((x) => x.split('='));
  const t = v.find(([k]) => k === 't')?.[1];
  if (!secret || !/^\d+$/.test(t || '') || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac('sha256', secret).update(t + '.').update(raw).digest();
  return v.some(([k, x]) => { if (k !== 'v1' || !/^[0-9a-f]{64}$/i.test(x || '')) return false; return timingSafeEqual(Buffer.from(x, 'hex'), want); });
}

// ---- orders. Stripe is the only record of who bought what, so there's no database to leak or lose.
export const stateOf = (s) =>
  s?.metadata?.product !== config.product ? 'other' : !['paid', 'no_payment_required'].includes(s.payment_status) ? 'unpaid' : s.payment_intent?.latest_charge?.refunded ? 'refunded' : 'open';
export const paidAt = (s) => s.payment_intent?.latest_charge?.created || s.created;
// The key may read orders but not charges. Then refunds can't be seen, and somebody who has paid still gets their files.
async function withCharge(path, q, expand) {
  try { return await stripe(`${path}?${q}expand[]=${expand}`); } catch (e) {
    if (e.status !== 401 && e.status !== 403) throw e;
    console.error('Refund check is off. Give the Stripe key read access to PaymentIntents and Charges:', e.message);
    return stripe(path + (q ? '?' + q.replace(/&$/, '') : ''));
  }
}
export const orderBy = (id) => withCharge('checkout/sessions/' + id, '', 'payment_intent.latest_charge');
export async function ordersOf(email) {
  const seen = new Map();
  for (const e of new Set([email, email.toLowerCase()])) {
    const l = await withCharge('checkout/sessions', new URLSearchParams({ 'customer_details[email]': e, status: 'complete', limit: '100' }) + '&', 'data.payment_intent.latest_charge');
    for (const s of l.data || []) if (stateOf(s) !== 'other') seen.set(s.id, s);
  }
  return [...seen.values()].sort((a, b) => b.created - a.created);
}
export const mark = (id, k) => stripe('checkout/sessions/' + id, { [`metadata[${k}]`]: new Date().toISOString() }).catch((e) => console.warn(`Could not note "${k}" on the order:`, e.message));

// ---- email, through Resend
export const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[^\s@<>"',;.]{2,}$/;
export const canMail = (env = process.env) => /^re_\w+/.test(env.RESEND_API_KEY || '') && EMAIL.test(env.MAIL_FROM || '');
const html = (t) => t.split('\n\n').map((p) => `<p style="margin:0 0 16px">${p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/https?:\/\/\S+/g, (u) => `<a href="${u.replace(/"/g, '%22')}" style="color:#000">${u}</a>`).replace(/\n/g, '<br>')}</p>`).join('');
export async function mail({ to, subject, text, once, replyTo = config.supportEmail }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json', 'idempotency-key': once.slice(0, 256) },
    body: JSON.stringify({ from: `${config.name} <${process.env.MAIL_FROM}>`, to: [to], reply_to: replyTo, subject, text, html: `<div style="font:16px/1.55 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#000;max-width:560px">${html(text)}</div>` }),
    signal: AbortSignal.timeout(10000),
  });
  if (r.ok || r.status === 409) return; // 409: this one has already gone
  throw new Error('Email refused with ' + r.status);
}

// Slows down anyone hammering a form. Each server counts for itself, so it's a brake and not a wall.
const tries = new Map();
export function tooMany(req, name, n = 5, ms = 6e5, now = Date.now()) {
  const k = name + (String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || '');
  const l = (tries.get(k) || []).filter((t) => now - t < ms); l.push(now);
  if (tries.size > 5000) tries.clear();
  tries.set(k, l); return l.length > n;
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
