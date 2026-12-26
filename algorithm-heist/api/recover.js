import { canMail, config, day, EMAIL, jsonBody, mail, ordersOf, paidAt, reply, siteOf, stateOf, tooMany, wait } from '../lib/shop.js';

// Sends a lost download link to the address that paid. The page is never told whether an address has an order.
export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' }, { allow: 'POST' });
  const email = String((await jsonBody(req))?.email || '').trim();
  if (!EMAIL.test(email)) return reply(res, 400, { error: 'email' });
  if (tooMany(req, 'recover')) return reply(res, 429, { error: 'slow_down' });
  if (!process.env.STRIPE_SECRET_KEY || !canMail()) return reply(res, 503, { error: 'not_open' });
  const send = async () => {
    const all = (await ordersOf(email)).filter((s) => stateOf(s) !== 'unpaid');
    const s = all.find((x) => stateOf(x) === 'open') || all[0];
    if (!s) return;
    const once = `recover/${s.id}/${Math.floor(Date.now() / 3e5)}`, open = stateOf(s) === 'open';
    await mail({
      to: s.customer_details.email, once, subject: open ? 'Your download link' : 'Your order was refunded',
      text: open
        ? `Hi,\n\nHere’s the link to your files:\n${siteOf(req)}/delivered.html?session_id=${s.id}\n\nIt’s from the order you made on ${day(paidAt(s))}. Keep this email and don’t pass the link on.\n\nIf you didn’t ask for this, you can ignore it.\n\nYasin`
        : `Hi,\n\nSomebody asked for the download link on this address. The order from ${day(paidAt(s))} was refunded, so its link has closed.\n\nIf that’s wrong, reply to this.\n\nYasin`,
    });
  };
  try { await Promise.all([send(), wait(process.env.NODE_ENV === 'test' ? 0 : 1200)]); return reply(res, 200, { ok: true }); } catch (e) {
    console.error('Link was not sent:', e.message);
    return reply(res, 502, { error: 'later' });
  }
}
