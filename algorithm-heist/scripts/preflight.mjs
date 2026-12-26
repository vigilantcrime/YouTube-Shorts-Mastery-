// Run before opening: checks every setting, the key and your Stripe connection. Takes no payment.
import { canMail, config, FILES, missing, openFile, stripe } from '../lib/shop.js';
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
// Without these the shop can still take money and open the files, but nobody gets an email.
line(canMail(), 'RESEND_API_KEY and MAIL_FROM, for confirmation emails, lost links and refund requests');
if (canMail()) try { const r = await fetch('https://api.resend.com/domains', { headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY } }); const d = (await r.json().catch(() => ({}))).data || []; const at = process.env.MAIL_FROM.split('@')[1]; if (r.status === 401 || r.status === 403) console.log('note  this email key can only send, so check in Resend that ' + at + ' says Verified'); else line(d.some((x) => x.name === at && x.status === 'verified'), 'Resend may send from ' + at); } catch (e) { line(false, 'Resend did not answer: ' + e.message); }
line(/^whsec_\w+/.test(process.env.STRIPE_WEBHOOK_SECRET || ''), 'STRIPE_WEBHOOK_SECRET, so Stripe can say when an order is paid');
line(/^https:\/\/[^/]+\.[^/]+$/.test((process.env.SITE_URL || '').replace(/\/$/, '')), 'SITE_URL, the address in the emails');
console.log(gaps.length ? `\n${bad} to fix. Checkout stays closed until then.` : bad ? `\n${bad} to fix. Checkout would open, but finish these first.` : '\nReady to open.'); process.exit(bad ? 1 : 0);
