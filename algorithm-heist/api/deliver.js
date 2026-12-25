import { config, FILES, openFile, reply, stripe } from '../lib/shop.js';

// Every download asks Stripe again, so a refunded order stops working by itself.
export default async function handler(req, res) {
  if (req.method !== 'GET') return reply(res, 405, { error: 'method' }, { allow: 'GET' });
  const q = new URL(req.url, 'http://x').searchParams;
  const id = q.get('session_id') || '';
  const file = q.get('file');
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return reply(res, 404, { error: 'not_found' });
  if (file !== null && !Object.hasOwn(FILES, file)) return reply(res, 404, { error: 'no_file' });
  if (!process.env.STRIPE_SECRET_KEY || !process.env.DELIVERY_KEY) return reply(res, 503, { error: 'not_open' });

  let s;
  try {
    s = await stripe(`checkout/sessions/${id}?expand[]=payment_intent.latest_charge`).catch((e) => {
      // The key may read orders but not charges: someone who has paid still gets their files. Refund checks are off until the key is fixed.
      if (e.status !== 401 && e.status !== 403) throw e;
      console.error('Refund check is off. Give the Stripe key read access to PaymentIntents and Charges:', e.message);
      return stripe('checkout/sessions/' + id);
    });
  } catch (e) {
    if (e.status === 404 || e.status === 400) return reply(res, 404, { error: 'not_found' });
    console.error('Order lookup failed:', e.message);
    return reply(res, 502, { error: 'stripe' });
  }
  if (s.metadata?.product !== config.product) return reply(res, 404, { error: 'not_found' });
  if (!['paid', 'no_payment_required'].includes(s.payment_status)) return reply(res, 402, { error: 'unpaid' });
  if (s.payment_intent?.latest_charge?.refunded) return reply(res, 403, { error: 'refunded' });
  if (file === null) return reply(res, 200, { ok: true });

  const [name, type, how] = FILES[file];
  try {
    const data = openFile(file, process.env.DELIVERY_KEY);
    return reply(res, 200, data, {
      'content-type': type,
      'content-length': String(data.length),
      'content-disposition': `${how}; filename="${name}"`,
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex',
      ...(file === 'room' && { 'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }),
    });
  } catch (e) {
    console.error('Could not open ' + file + ':', e.message);
    return reply(res, 500, { error: 'vault' });
  }
}
