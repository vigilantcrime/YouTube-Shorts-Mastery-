import test from 'node:test'; import assert from 'node:assert/strict'; import { randomBytes } from 'node:crypto'; import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { config, FILES, missing, seal, unseal } from '../lib/shop.js'; import checkout from '../api/checkout.js'; import deliver from '../api/deliver.js';

const KEY = randomBytes(32).toString('hex'), ID = 'cs_test_' + 'a1B2'.repeat(8);
const res = () => ({ h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, end(b) { this.body = b; } });
const call = async (fn, req) => { const r = res(); await fn({ headers: { host: 'shop.example' }, method: 'GET', url: '/', ...req }, r); return { status: r.statusCode, h: r.h, raw: r.body, json: Buffer.isBuffer(r.body) ? null : JSON.parse(r.body) }; };
const get = (q) => call(deliver, { url: '/api/deliver?' + new URLSearchParams(q) });
let sent; const mock = (status, body) => { sent = []; globalThis.fetch = async (u, o) => { sent.push([String(u), o]); if (body instanceof Error) throw body; return { ok: status < 400, status, json: async () => body }; }; };
const order = (o = {}) => ({ id: ID, payment_status: 'paid', metadata: { product: config.product }, payment_intent: { latest_charge: { refunded: false } }, ...o });
const open = () => { process.env.STRIPE_SECRET_KEY = 'sk_test_x1'; process.env.DELIVERY_KEY = KEY; config.sellerName = 'Test Seller'; config.sellerAddress = '1 Test Street'; };
console.error = console.warn = () => {};

test('a sealed file opens only with its own key and name', () => {
  const d = randomBytes(5000), b = seal('plan', d, KEY);
  assert.ok(unseal('plan', b, KEY).equals(d)); assert.ok(!b.includes(d.subarray(0, 32)));
  assert.throws(() => unseal('room', b, KEY)); assert.throws(() => unseal('plan', b, randomBytes(32).toString('hex')));
  b[40] ^= 1; assert.throws(() => unseal('plan', b, KEY)); assert.throws(() => seal('plan', d, 'short'));
});
test('checkout stays shut until every setting is in', async () => {
  open(); mock(200, {}); assert.deepEqual(missing(), []);
  for (const [o, k] of [[process.env, 'STRIPE_SECRET_KEY'], [process.env, 'DELIVERY_KEY'], [config, 'sellerName'], [config, 'sellerAddress']]) {
    open(); if (o === process.env) delete o[k]; else o[k] = '';
    assert.deepEqual(missing(), [k]); const r = await call(checkout, { method: 'POST' }); assert.equal(r.status, 503); assert.equal(sent.length, 0); assert.ok(!r.raw.includes(k));
  }
  open(); assert.equal((await call(checkout, {})).status, 405);
});
test('checkout asks Stripe for the price in the settings', async () => {
  open(); mock(200, { url: 'https://checkout.stripe.com/c/x' }); const r = await call(checkout, { method: 'POST' });
  assert.equal(r.json.url, 'https://checkout.stripe.com/c/x'); const p = new URLSearchParams(sent[0][1].body);
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), String(config.price)); assert.equal(p.get('line_items[0][price_data][currency]'), 'gbp'); assert.equal(p.get('mode'), 'payment'); assert.equal(sent[0][1].headers['stripe-version'], '2025-09-30.clover');
  assert.equal(p.get('success_url'), 'https://shop.example/delivered.html?session_id={CHECKOUT_SESSION_ID}'); assert.equal(p.get('metadata[product]'), config.product);
  mock(500, { error: { message: 'secret detail' } }); const bad = await call(checkout, { method: 'POST' }); assert.equal(bad.status, 502); assert.ok(!bad.raw.includes('secret'));
});
test('checkout wears our name, and still opens if Stripe refuses the styling', async () => {
  open(); mock(200, { url: 'https://checkout.stripe.com/c/x' }); await call(checkout, { method: 'POST' }); let p = new URLSearchParams(sent[0][1].body);
  assert.equal(p.get('branding_settings[display_name]'), config.name); assert.ok(('TUBEGPT* ' + p.get('payment_intent_data[statement_descriptor_suffix]')).length <= 22); assert.match(p.get('branding_settings[icon][url]'), /^https:\/\/shop\.example\/img\/icon\.png$/);
  await call(checkout, { method: 'POST', headers: { host: 'localhost:4173' } }); assert.equal(new URLSearchParams(sent[1][1].body).get('branding_settings[icon][url]'), null);
  sent = []; globalThis.fetch = async (u, o) => { sent.push([String(u), o]); const plain = !o.body.includes('branding_settings'); return { ok: plain, status: plain ? 200 : 400, json: async () => (plain ? { url: 'https://checkout.stripe.com/c/y' } : { error: { message: 'no' } }) }; };
  const r = await call(checkout, { method: 'POST' }); assert.equal(r.json.url, 'https://checkout.stripe.com/c/y'); assert.equal(sent.length, 2); p = new URLSearchParams(sent[1][1].body); assert.equal(p.get('line_items[0][price_data][unit_amount]'), String(config.price)); assert.equal(p.get('metadata[product]'), config.product);
});
test('files open for a paid order and nothing else', async () => {
  open(); mock(200, order()); assert.deepEqual((await get({ session_id: ID })).json, { ok: true });
  mock(200, order({ payment_status: 'no_payment_required', payment_intent: null })); assert.equal((await get({ session_id: ID })).status, 200);
  for (const [o, s] of [[{ payment_status: 'unpaid' }, 402], [{ metadata: { product: 'other' } }, 404], [{ metadata: null }, 404], [{ payment_intent: { latest_charge: { refunded: true } } }, 403]]) { mock(200, order(o)); for (const f of [{}, { file: 'plan' }]) assert.equal((await get({ session_id: ID, ...f })).status, s); }
  mock(404, {}); assert.equal((await get({ session_id: ID })).status, 404); mock(500, {}); assert.equal((await get({ session_id: ID })).status, 502); mock(0, new Error('down')); assert.equal((await get({ session_id: ID })).status, 502);
});
test('a key that cannot read charges never locks out someone who paid', async () => {
  open(); const refuse = (paid) => { sent = []; globalThis.fetch = async (u, o) => { sent.push([String(u), o]); const no = String(u).includes('expand'); return { ok: !no, status: no ? 403 : 200, json: async () => (no ? { error: { message: 'permission' } } : order({ payment_status: paid, payment_intent: 'pi_1' })) }; }; };
  refuse('paid'); assert.equal((await get({ session_id: ID })).status, 200); assert.equal(sent.length, 2);
  refuse('unpaid'); assert.equal((await get({ session_id: ID })).status, 402);
});
test('odd ids and file names never reach Stripe or the disk', async () => {
  open(); mock(200, order());
  for (const id of ['', 'x', 'cs_test_', '../customers', ID + '/../../charges', 'cs_test_abc?expand=1']) assert.equal((await get({ session_id: id })).status, 404);
  for (const file of ['', '../site.config.json', 'constructor', '__proto__', 'plan.enc']) assert.equal((await get({ session_id: ID, file })).status, 404);
  assert.equal(sent.length, 0);
});
test('every sold file is in the vault, sealed', () => {
  for (const id of Object.keys(FILES)) { const b = readFileSync(new URL(`../vault/${id}.enc`, import.meta.url)); assert.ok(b.length > 1000 && b.length < 4.3e6, id); assert.ok(!/^(PK|%PDF|<!)/.test(b.subarray(28, 34).toString('latin1')), id + ' is not sealed'); }
});
