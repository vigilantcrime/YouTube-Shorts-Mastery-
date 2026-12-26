// Stamps the settings into the pages and writes the finished site to public/
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const cfg = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const out = process.argv[2] || join(root, 'public');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const symbol = { gbp: '£', usd: '$', eur: '€' }[cfg.currency];
if (!symbol) throw new Error('Add a symbol for currency ' + cfg.currency);
const vars = {
  price: symbol + (cfg.price % 100 ? (cfg.price / 100).toFixed(2) : cfg.price / 100),
  site: ((process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/$/, '') + '/').replace(/^\/$/, ''),
  pages: cfg.pages, supportEmail: esc(cfg.supportEmail), refundDays: cfg.refundDays,
  seller: cfg.sellerName ? esc(cfg.sellerName) + (cfg.sellerAddress ? ', ' + esc(cfg.sellerAddress) : '') + '<br>' : '',
  sellerBlock: cfg.sellerName ? `${esc(cfg.sellerName)}, ${esc(cfg.sellerAddress)}` : 'the seller, whose name and address appear here before the shop opens',
};
vars.canonical = vars.site ? `<link rel="canonical" href="${vars.site}">\n<meta property="og:url" content="${vars.site}">\n` : '';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'site'), out, { recursive: true });
const pages = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? pages(join(dir, f.name)) : f.name.endsWith('.html') ? [join(dir, f.name)] : []));
for (const p of pages(out)) {
  const html = readFileSync(p, 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (vars[k] === undefined) throw new Error(`${m} in ${p} has no value`); return vars[k]; });
  writeFileSync(p, html);
}
console.log('Built', pages(out).length, 'pages into', out);
