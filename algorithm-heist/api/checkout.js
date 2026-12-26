import { createHash } from 'node:crypto';
import { config, jsonBody, missing, reply, siteOf, stripe } from '../lib/shop.js';

// where the buyer came from, kept with the order
const FROM = { utm_source: 'source', utm_medium: 'medium', utm_campaign: 'campaign', ref: 'ref' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' }, { allow: 'POST' });
  const gaps = missing();
  if (gaps.length) {
    console.warn('Checkout is closed. Still missing: ' + gaps.join(', '));
    return reply(res, 503, { error: 'not_open' });
  }
  const site = siteOf(req);
  const sent = (await jsonBody(req)) || {};
  const from = Object.entries(FROM).flatMap(([k, n]) => { const v = typeof sent.from?.[k] === 'string' ? sent.from[k].replace(/[^\w .+-]/g, '').trim().slice(0, 60) : ''; return v ? [['metadata[from_' + n + ']', v]] : []; });
  const order = {
    mode: 'payment',
    submit_type: 'pay',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': config.currency,
    'line_items[0][price_data][unit_amount]': String(config.price),
    'line_items[0][price_data][product_data][name]': config.name,
    'line_items[0][price_data][product_data][description]': 'The 30-day plan, nine AI skills, the Control Room and The Ledger. All digital.',
    'metadata[product]': config.product,
    ...Object.fromEntries(from),
    'payment_intent_data[metadata][product]': config.product,
    'custom_text[submit][message]': `Your files open as soon as you've paid. Refunds within ${config.refundDays} days.`,
    allow_promotion_codes: 'true',
    success_url: `${site}/delivered.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/?checkout=cancelled#buy`,
  };
  // This shop's own name and colours on Stripe's page, and its own words on the bank statement, without touching the account's settings.
  const dress = {
    'payment_intent_data[statement_descriptor_suffix]': 'ALGO HEIST',
    'branding_settings[display_name]': config.name,
    'branding_settings[background_color]': '#000000',
    'branding_settings[button_color]': '#ffb21f',
    'branding_settings[border_style]': 'pill',
    'branding_settings[font_family]': 'inter',
    ...(site.startsWith('https:') && {
      'branding_settings[icon][type]': 'url',
      'branding_settings[icon][url]': `${site}/img/icon.png`,
      'line_items[0][price_data][product_data][images][0]': `${site}/img/share.jpg`,
    }),
  };
  // Pressing the button twice, or coming back to it, reopens the same order. It can't make a second one.
  const press = typeof sent.press === 'string' && /^[\w-]{16,64}$/.test(sent.press) ? sent.press : null;
  const open = (o) => stripe('checkout/sessions', o, press && press + '-' + createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16));
  try {
    let s;
    try {
      s = await open({ ...order, ...dress });
    } catch (e) {
      if (e.status !== 400) throw e;
      console.warn('Stripe refused the styling, so checkout opened plain:', e.message);
      s = await open(order);
    }
    return reply(res, 200, { url: s.url });
  } catch (e) {
    console.error('Checkout failed:', e.message);
    return reply(res, 502, { error: 'stripe' });
  }
}
