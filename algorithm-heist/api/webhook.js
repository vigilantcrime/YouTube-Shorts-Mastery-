import { canMail, config as shop, day, fromStripe, mail, mark, money, orderBy, ordersOf, siteOf, stateOf } from '../lib/shop.js';

const say = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const PAID = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
const FAILED = 'checkout.session.async_payment_failed';

// Stripe signs the exact bytes it sends, so this takes the request untouched instead of already parsed.
export async function POST(request) {
  if (!process.env.STRIPE_WEBHOOK_SECRET) return say(503, { error: 'not_open' });
  const raw = Buffer.from(await request.arrayBuffer());
  if (raw.length > 1e6 || !fromStripe(raw, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) return say(400, { error: 'signature' });
  let ev;
  try { ev = JSON.parse(raw.toString('utf8')); } catch { return say(400, { error: 'body' }); }

  const o = ev.data?.object;
  // The same Stripe account may sell other things. Those aren't ours to answer.
  if (![...PAID, FAILED].includes(ev.type) || o?.metadata?.product !== shop.product) return say(200, { ignored: true });
  if (!canMail()) { console.warn('An order came in, but email is not set up.'); return say(200, { mailed: false }); }

  const site = siteOf({ headers: { 'x-forwarded-host': request.headers.get('x-forwarded-host'), host: request.headers.get('host') || new URL(request.url).host } });
  try {
    if (ev.type === FAILED) {
      const to = o.customer_details?.email;
      if (to) await mail({ to, once: 'failed/' + o.id, subject: `Your payment didn’t go through`, text: `Hi,\n\nYour bank turned down the payment for ${shop.name}, so nothing has been taken and there’s no order.\n\nIf you’d still like it, you can try again here:\n${site}/#buy\n\nIf it keeps failing, reply to this and I’ll help.\n\nYasin` });
      return say(200, { mailed: !!to });
    }
    const s = await orderBy(o.id);
    const to = s.customer_details?.email;
    // Stripe sends the same news more than once. Paid later, refunded already, or told already: nothing to do.
    if (stateOf(s) !== 'open' || s.metadata.emailed || !to) return say(200, { mailed: false });

    const twice = (await ordersOf(to)).filter((x) => x.id !== s.id && stateOf(x) === 'open' && x.amount_total > 0);
    const paid = money(s.amount_total, s.currency);
    await mail({
      to, once: 'files/' + s.id, subject: `Your files: ${shop.name}`,
      text: [
        'Hi,',
        `Thanks for buying ${shop.name}. Your files are here:\n${site}/delivered.html?session_id=${s.id}`,
        'That link is yours and it keeps working, so keep this email and don’t pass it on. Open the Control Room first and do Day 1. It takes about ten minutes.',
        s.amount_total > 0 && `You paid ${paid} on ${day(s.created)}. ${shop.statement ? `It’ll show on your bank statement as ${shop.statement}. ` : ''}If it isn’t for you, ask within ${shop.refundDays} days and you’ll get all of it back:\n${site}/refund.html`,
        twice.length > 0 && s.amount_total > 0 && 'It looks like you’ve paid for this twice. If you didn’t mean to, reply to this and I’ll refund one of them.',
        'If anything won’t open, reply to this.',
        'Yasin',
      ].filter(Boolean).join('\n\n'),
    });
    if (twice.length && s.amount_total > 0) await mail({ to: shop.supportEmail, replyTo: to, once: 'twice/' + s.id, subject: 'Somebody may have paid twice', text: `${to} has ${twice.length + 1} paid orders for ${shop.name}.\n\nNewest: ${s.id}, ${day(s.created)}, ${paid}\n${twice.map((x) => `Earlier: ${x.id}, ${day(x.created)}, ${money(x.amount_total, x.currency)}`).join('\n')}\n\nNothing has been refunded. They’ve been told to reply if it was a mistake.` });
    await mark(s.id, 'emailed');
    return say(200, { mailed: true });
  } catch (e) {
    console.error('Order email failed, Stripe will ask again:', e.message);
    return say(500, { error: 'later' });
  }
}
