// Who bought, when, where they came from and what was refunded. Reads Stripe and changes nothing.
import { day, money, paidAt, stateOf, stripe } from '../lib/shop.js';
const all = []; let after = '';
do {
  const l = await stripe('checkout/sessions?status=complete&limit=100&expand[]=data.payment_intent.latest_charge' + after);
  all.push(...l.data.filter((s) => !['other', 'unpaid'].includes(stateOf(s)))); after = l.has_more ? '&starting_after=' + l.data.at(-1).id : '';
} while (after);
const kept = all.filter((s) => stateOf(s) === 'open'), from = {};
for (const s of all) console.log([day(paidAt(s)).padEnd(18), money(s.amount_total, s.currency).padEnd(8), stateOf(s) === 'refunded' ? 'refunded' : s.metadata.refund_asked ? 'refund asked for' : s.metadata.emailed ? 'emailed' : 'not emailed', s.metadata.from_source || s.metadata.from_ref || ''].join('  '));
for (const s of kept) { const k = s.metadata.from_source || s.metadata.from_ref || 'no label'; from[k] = (from[k] || 0) + 1; }
console.log(`\n${kept.length} kept, ${all.length - kept.length} refunded, ${money(kept.reduce((n, s) => n + s.amount_total, 0))} before fees`);
for (const [k, n] of Object.entries(from).sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${k}`);
