import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac, randomBytes } from 'node:crypto'; import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { config, FILES, missing, seal, unseal } from '../lib/shop.js'; import checkout from '../api/checkout.js'; import deliver from '../api/deliver.js'; import recover from '../api/recover.js'; import refund from '../api/refund.js'; import { POST as webhook } from '../api/webhook.js';

process.env.NODE_ENV = 'test';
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
  assert.equal(p.get('success_url'), 'https://shop.example/delivered.html?session_id={CHECKOUT_SESSION_ID}'); assert.equal(p.get('cancel_url'), 'https://shop.example/?checkout=cancelled#buy'); assert.equal(p.get('metadata[product]'), config.product);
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

// ---- orders by email. The same stand-in plays Stripe and the email service.
const OTHER = 'cs_test_' + 'c3D4'.repeat(8), DAY = 86400, now = () => Math.floor(Date.now() / 1000), HOOK = 'whsec_test';
const post = (fn, body, h = {}) => { const { type = 'application/json', ip = randomBytes(4).join('.') } = h; return call(fn, { method: 'POST', body, headers: { host: 'shop.example', 'content-type': type, 'x-forwarded-for': ip } }); };
const bought = (o = {}) => ({ id: ID, created: now() - DAY, currency: 'gbp', amount_total: 9900, payment_status: 'paid', metadata: { product: config.product }, customer_details: { email: 'Buyer@example.com' }, payment_intent: { id: 'pi_1', latest_charge: { created: now() - DAY, refunded: false } }, ...o });
let mails, marks, down;
const world = (orders) => {
  open(); Object.assign(process.env, { RESEND_API_KEY: 're_test', MAIL_FROM: 'orders@shop.example', STRIPE_WEBHOOK_SECRET: HOOK }); mails = []; marks = []; down = null; const used = new Set();
  globalThis.fetch = async (u, o) => {
    u = new URL(u); const J = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (down === u.host) return J(500, { error: { message: 'down' } });
    if (u.host === 'api.resend.com') { const k = o.headers['idempotency-key']; if (used.has(k)) return J(409, {}); used.add(k); mails.push({ ...JSON.parse(o.body), key: k }); return J(200, { id: 'x' }); }
    const id = u.pathname.split('/')[4];
    if (o.method === 'POST') { marks.push([id, o.body]); const s = orders.find((x) => x.id === id); for (const [k, v] of new URLSearchParams(o.body)) s.metadata[k.slice(9, -1)] = v; return J(200, s); }
    if (id) { const s = orders.find((x) => x.id === id); return s ? J(200, structuredClone(s)) : J(404, { error: { message: 'no' } }); }
    return J(200, { data: orders.filter((x) => x.customer_details.email.toLowerCase() === u.searchParams.get('customer_details[email]').toLowerCase() && u.searchParams.get('status') === 'complete') });
  };
};
const event = (type, object, { secret = HOOK, at = now(), spoil = '' } = {}) => {
  const raw = JSON.stringify({ type, data: { object } }), sig = createHmac('sha256', secret).update(at + '.' + raw).digest('hex');
  return webhook(new Request('https://shop.example/api/webhook', { method: 'POST', headers: { 'stripe-signature': `t=${at},v1=${sig}` }, body: raw + spoil }));
};

test('a paid order gets one email with its link, however many times Stripe says so', async () => {
  const s = bought(); world([s]); assert.equal((await event('checkout.session.completed', s)).status, 200);
  assert.equal(mails.length, 1); assert.deepEqual(mails[0].to, ['Buyer@example.com']); assert.equal(mails[0].reply_to, config.supportEmail); assert.match(mails[0].from, /<orders@shop\.example>$/);
  assert.ok(mails[0].text.includes(`https://shop.example/delivered.html?session_id=${ID}`)); assert.ok(mails[0].html.includes(`href="https://shop.example/delivered.html?session_id=${ID}"`)); assert.match(mails[0].text, /£99 on /); assert.ok(!/twice/.test(mails[0].text)); assert.equal(marks.length, 1);
  await event('checkout.session.completed', s); await event('checkout.session.async_payment_succeeded', s); assert.equal(mails.length, 1);
});
test('a second order from the same person is pointed out to both sides, and nothing is refunded', async () => {
  const a = bought({ id: OTHER, created: now() - 2 * DAY }), b = bought(); world([a, b]); await event('checkout.session.completed', b);
  assert.equal(mails.length, 2); assert.match(mails[0].text, /paid for this twice/); assert.deepEqual(mails[1].to, [config.supportEmail]); assert.equal(mails[1].reply_to, 'Buyer@example.com'); assert.ok(mails[1].text.includes(OTHER) && mails[1].text.includes(ID)); assert.ok(marks.every(([, b]) => /^metadata/.test(b)));
  a.payment_intent.latest_charge.refunded = true; const c = bought(); world([a, c]); await event('checkout.session.completed', c); assert.equal(mails.length, 1); assert.ok(!/twice/.test(mails[0].text));
});
test('forged, stale or altered news from Stripe is ignored', async () => {
  const s = bought(); world([s]);
  for (const o of [{ secret: 'whsec_wrong' }, { at: now() - 900 }, { spoil: ' ' }]) assert.equal((await event('checkout.session.completed', s, o)).status, 400);
  assert.equal((await webhook(new Request('https://shop.example/api/webhook', { method: 'POST', body: '{}' }))).status, 400);
  await event('checkout.session.completed', bought({ metadata: { product: 'another-shop' } })); await event('charge.refunded', s); assert.equal(mails.length, 0);
  delete process.env.STRIPE_WEBHOOK_SECRET; assert.equal((await event('checkout.session.completed', s)).status, 503);
});
test('no files go out for money that never arrived, and Stripe is asked to try again if the email fails', async () => {
  let s = bought({ payment_status: 'unpaid' }); world([s]); await event('checkout.session.completed', s); assert.equal(mails.length, 0);
  await event('checkout.session.async_payment_failed', s); assert.equal(mails.length, 1); assert.match(mails[0].text, /nothing has been taken/); assert.ok(!mails[0].text.includes('delivered.html'));
  s = bought(); world([s]); down = 'api.resend.com'; assert.equal((await event('checkout.session.completed', s)).status, 500); assert.equal(marks.length, 0); down = null; assert.equal((await event('checkout.session.completed', s)).status, 200); assert.equal(mails.length, 1);
});
test('a lost link goes only to the address that paid, and the page learns nothing', async () => {
  world([bought({ id: OTHER, created: now() - 9 * DAY }), bought()]); const yes = await post(recover, { email: ' buyer@example.com ' }), no = await post(recover, { email: 'stranger@example.com' });
  assert.equal(yes.status, 200); assert.equal(yes.raw, no.raw); assert.equal(mails.length, 1); assert.deepEqual(mails[0].to, ['Buyer@example.com']); assert.ok(mails[0].text.includes(ID) && !mails[0].text.includes(OTHER)); assert.ok(!yes.raw.includes(ID));
  await post(recover, { email: 'buyer@example.com' }); assert.equal(mails.length, 1, 'asking again at once sends nothing new');
  world([bought({ payment_intent: { latest_charge: { created: now(), refunded: true } } })]); await post(recover, { email: 'buyer@example.com' }); assert.match(mails[0].text, /was refunded/); assert.ok(!mails[0].text.includes('session_id'));
  world([bought({ payment_status: 'unpaid' })]); await post(recover, { email: 'buyer@example.com' }); assert.equal(mails.length, 0);
});
test('a refund request reaches a person with the facts, and the buyer hears it arrived', async () => {
  world([bought()]); assert.equal((await post(refund, { email: 'buyer@example.com', why: 'Not for me <b>' })).status, 200);
  assert.equal(mails.length, 2); const [us, them] = mails; assert.deepEqual(us.to, [config.supportEmail]); assert.equal(us.reply_to, 'Buyer@example.com'); assert.match(us.subject, /£99, within 14 days/); assert.match(us.text, /Not for me/); assert.ok(us.html.includes('&lt;b&gt;')); assert.match(us.text, /payments\/pi_1/);
  assert.deepEqual(them.to, ['Buyer@example.com']); assert.match(them.text, /I’ll send £99 back/); assert.ok(marks[0][1].includes('refund_asked')); await post(refund, { email: 'buyer@example.com' }); assert.equal(mails.length, 2);
});
test('late, unmatched and mistaken refund requests are still read by somebody', async () => {
  const at = now() - 30 * DAY; world([bought({ created: at, payment_intent: { id: 'pi_1', latest_charge: { created: at, refunded: false } } })]); await post(refund, { email: 'buyer@example.com' }); assert.match(mails[0].text, /outside the 14 days/); assert.ok(!/I’ll send £99 back/.test(mails[1].text));
  const edge = now() - 14 * DAY - 3600; world([bought({ payment_intent: { id: 'pi_1', latest_charge: { created: edge, refunded: false } } })]); await post(refund, { email: 'buyer@example.com' }); assert.match(mails[0].subject, /within/);
  world([]); await post(refund, { email: 'typo@example.com', why: 'help' }); assert.equal(mails.length, 1); assert.deepEqual(mails[0].to, [config.supportEmail]); assert.match(mails[0].text, /no open order/);
  world([bought()]); await post(refund, { email: 'stranger@example.com', order: ID }); assert.equal(mails.length, 1); assert.deepEqual(mails[0].to, [config.supportEmail]); assert.ok(!mails[0].text.includes('Buyer@'), 'a link alone cannot ask for somebody else’s refund');
});
test('the help forms refuse nonsense, other sites’ forms and hammering, and say so when email is off', async () => {
  for (const fn of [recover, refund]) {
    world([bought()]); for (const email of ['', 'x', 'a@b', 'a b@c.com', 'a@b.com,c@d.com', 'x@y.com\nBcc: z@z.com', { a: 1 }]) assert.equal((await post(fn, { email })).status, 400);
    assert.equal((await post(fn, { email: 'buyer@example.com' }, { type: 'text/plain' })).status, 400); assert.equal((await call(fn, {})).status, 405); assert.equal(mails.length, 0);
    const ip = '9.9.9.' + (fn === recover ? 1 : 2); const got = []; for (let i = 0; i < 7; i++) got.push((await post(fn, { email: 'n@example.com' }, { ip })).status); assert.deepEqual(got, [200, 200, 200, 200, 200, 429, 429]);
    down = 'api.stripe.com'; assert.equal((await post(fn, { email: 'buyer@example.com' })).status, 502);
    world([bought()]); delete process.env.RESEND_API_KEY; assert.equal((await post(fn, { email: 'buyer@example.com' })).status, 503);
  }
});
test('pressing twice reopens one order, and where the buyer came from is kept with it', async () => {
  open(); mock(200, { url: 'https://checkout.stripe.com/c/x' }); const press = 'a'.repeat(32), body = { press, from: { utm_source: 'youtube', ref: '<x>short 1', other: 'no' } };
  await post(checkout, body); await post(checkout, body); const keys = sent.map(([, o]) => o.headers['idempotency-key']); assert.equal(keys[0], keys[1]); assert.ok(keys[0].startsWith(press + '-'));
  const p = new URLSearchParams(sent[0][1].body); assert.equal(p.get('metadata[from_source]'), 'youtube'); assert.equal(p.get('metadata[from_ref]'), 'xshort 1'); assert.ok(!sent[0][1].body.includes('other'));
  await post(checkout, { press: 'x', from: 'junk' }); assert.equal(sent[2][1].headers['idempotency-key'], undefined); assert.equal((await post(checkout, '{broken')).status, 200);
  config.price = 100; await post(checkout, body); assert.notEqual(sent[4][1].headers['idempotency-key'], keys[0]); config.price = 9900;
});
