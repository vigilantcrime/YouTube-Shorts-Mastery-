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
  const order = {
    mode: 'payment',
    submit_type: 'pay',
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
  };
  // This shop's own name and colours on Stripe's page, and its own words on the bank statement, without touching the account's settings.
  const dress = {
    'payment_intent_data[statement_descriptor_suffix]': 'ALGO HEIST',
    'branding_settings[display_name]': config.name,
    'branding_settings[background_color]': '#0a0506',
    'branding_settings[button_color]': '#d9ab5c',
    'branding_settings[border_style]': 'rectangular',
    'branding_settings[font_family]': 'inter',
    ...(site.startsWith('https:') && {
      'branding_settings[icon][type]': 'url',
      'branding_settings[icon][url]': `${site}/img/icon.png`,
      'line_items[0][price_data][product_data][images][0]': `${site}/img/share.jpg`,
    }),
  };
  try {
    let s;
    try {
      s = await stripe('checkout/sessions', { ...order, ...dress });
    } catch (e) {
      if (e.status !== 400) throw e;
      console.warn('Stripe refused the styling, so checkout opened plain:', e.message);
      s = await stripe('checkout/sessions', order);
    }
    return reply(res, 200, { url: s.url });
  } catch (e) {
    console.error('Checkout failed:', e.message);
    return reply(res, 502, { error: 'stripe' });
  }
}
