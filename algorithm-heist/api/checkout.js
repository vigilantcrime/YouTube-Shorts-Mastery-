import { config, missing, reply, stripe } from '../lib/shop.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' }, { allow: 'POST' });
  const gaps = missing();
  if (gaps.length) {
    console.warn('Checkout is closed. Still missing: ' + gaps.join(', '));
    return reply(res, 503, { error: 'not_open' });
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const site = (process.env.SITE_URL || `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`).replace(/\/$/, '');
  try {
    const s = await stripe('checkout/sessions', {
      mode: 'payment',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': config.currency,
      'line_items[0][price_data][unit_amount]': String(config.price),
      'line_items[0][price_data][product_data][name]': config.name,
      'line_items[0][price_data][product_data][description]': 'The plan, nine AI skills, Control Room and The Ledger. All digital.',
      'metadata[product]': config.product,
      'payment_intent_data[metadata][product]': config.product,
      'custom_text[submit][message]': `Your files open as soon as you've paid. Refunds within ${config.refundDays} days.`,
      allow_promotion_codes: 'true',
      success_url: `${site}/delivered.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/#buy`,
    });
    return reply(res, 200, { url: s.url });
  } catch (e) {
    console.error('Checkout failed:', e.message);
    return reply(res, 502, { error: 'stripe' });
  }
}
