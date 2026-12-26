import { canMail, config, day, EMAIL, jsonBody, mail, mark, money, ORDER, orderBy, ordersOf, paidAt, reply, stateOf, tooMany, wait } from '../lib/shop.js';

// Takes a refund request, puts it in front of a person and tells the buyer it arrived. It never moves money itself.
export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' }, { allow: 'POST' });
  const q = (await jsonBody(req)) || {};
  const email = String(q.email || '').trim(), why = String(q.why || '').trim().slice(0, 1000);
  if (!EMAIL.test(email)) return reply(res, 400, { error: 'email' });
  if (tooMany(req, 'refund')) return reply(res, 429, { error: 'slow_down' });
  if (!process.env.STRIPE_SECRET_KEY || !canMail()) return reply(res, 503, { error: 'not_open' });

  const ask = async () => {
    const same = (s) => s?.customer_details?.email?.toLowerCase() === email.toLowerCase();
    let s = ORDER.test(q.order || '') ? await orderBy(q.order).catch((e) => { if (e.status === 404 || e.status === 400) return null; throw e; }) : null;
    if (!same(s) || stateOf(s) !== 'open') s = (await ordersOf(email)).find((x) => stateOf(x) === 'open');
    const said = why ? `They said:\n${why}` : 'They didn’t give a reason, and don’t have to.';
    if (!s) return mail({ to: config.supportEmail, replyTo: email, once: `refund-none/${email.toLowerCase()}/${new Date().toISOString().slice(0, 10)}`, subject: 'Refund request with no matching order', text: `${email} asked for a refund, but there’s no open order under that address. They may have paid with a different one.\n\n${said}\n\nReply to this email to reach them. They’ve been told to email you if they don’t hear back.` });

    const at = paidAt(s), inTime = Date.now() / 1000 - at < (config.refundDays + 1) * 86400;
    const paid = money(s.amount_total, s.currency), pi = s.payment_intent?.id || s.payment_intent;
    await mail({
      to: config.supportEmail, replyTo: s.customer_details.email, once: 'refund/' + s.id, subject: `Refund request: ${paid}, ${inTime ? 'within' : 'after'} ${config.refundDays} days`,
      text: `${s.customer_details.email} asked for a refund.\n\nPaid ${paid} on ${day(at)}. That’s ${inTime ? 'inside' : 'outside'} the ${config.refundDays} days.\nOrder ${s.id}${pi ? `\nhttps://dashboard.stripe.com/payments/${pi}` : ''}\n\n${said}\n\nTo refund it, open that payment in Stripe and press Refund. Their download link closes by itself.${inTime ? ` It has to be done by ${day(Date.now() / 1000 + 14 * 86400)}.` : ''}`,
    });
    await mail({
      to: s.customer_details.email, once: 'refund-ack/' + s.id, subject: 'I’ve got your refund request',
      text: inTime
        ? `Hi,\n\nYou’ve asked for a refund on the order you made on ${day(at)}. I’ll send ${paid} back to the way you paid, by ${day(Date.now() / 1000 + 14 * 86400)} at the latest. Your bank may take a few more days to show it.\n\nWhen it goes through, your download link closes. Please delete any copies.\n\nIf you didn’t ask for this, reply and tell me.\n\nYasin`
        : `Hi,\n\nYou’ve asked for a refund on the order you made on ${day(at)}. That’s past the ${config.refundDays} days, so it isn’t automatic. I’ll read what you’ve said and reply.\n\nIf something was faulty or not as described, tell me what. The ${config.refundDays} days don’t apply to that.\n\nYasin`,
    });
    await mark(s.id, 'refund_asked');
  };
  try { await Promise.all([ask(), wait(process.env.NODE_ENV === 'test' ? 0 : 1200)]); return reply(res, 200, { ok: true }); } catch (e) {
    console.error('Refund request was not passed on:', e.message);
    return reply(res, 502, { error: 'later' });
  }
}
