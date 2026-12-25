// Run before opening: checks every setting, the key and your Stripe connection. Takes no payment.
import { config, FILES, missing, openFile, stripe } from '../lib/shop.js';
let bad = 0; const line = (ok, t) => { console.log((ok ? 'ok    ' : 'FIX   ') + t); if (!ok) bad++; };
const gaps = missing(); const has = (k) => !gaps.includes(k);
line(has('sellerName'), 'sellerName in site.config.json'); line(has('sellerAddress'), 'sellerAddress in site.config.json');
line(/^[^@\s]+@[^@\s]+\.\w+$/.test(config.supportEmail), 'support email: ' + config.supportEmail);
line(Number.isInteger(config.price) && config.price >= 100, `price: ${config.price / 100} ${config.currency.toUpperCase()}`);
line(has('DELIVERY_KEY'), 'DELIVERY_KEY');
if (has('DELIVERY_KEY')) for (const id of Object.keys(FILES)) { let ok = false; try { ok = openFile(id, process.env.DELIVERY_KEY).length > 1000; } catch {} line(ok, 'vault opens: ' + id); }
line(has('STRIPE_SECRET_KEY'), 'STRIPE_SECRET_KEY');
if (has('STRIPE_SECRET_KEY')) try { await stripe('checkout/sessions?limit=1'); line(true, 'Stripe answers, in ' + (process.env.STRIPE_SECRET_KEY.includes('_test_') ? 'TEST mode' : 'live mode')); } catch (e) { line(false, 'Stripe said: ' + e.message); }
if (has('STRIPE_SECRET_KEY')) for (const [path, name] of [['payment_intents', 'PaymentIntents'], ['charges', 'Charges']]) try { await stripe(path + '?limit=1'); line(true, 'the key can read ' + name); } catch (e) { line(false, `give the key read access to ${name}, or refunded orders keep working: ` + e.message); }
console.log(bad ? `\n${bad} to fix. Checkout stays closed until then.` : '\nReady to open.'); process.exit(bad ? 1 : 0);
