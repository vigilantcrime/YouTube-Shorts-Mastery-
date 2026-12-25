// Stamps the settings into the pages and writes the finished site to public/
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const cfg = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const out = process.argv[2] || join(root, 'public');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const D = JSON.parse(readFileSync(join(root, 'site/drawers.json'), 'utf8'));
const body = (d) => `<div><h3>${esc(d.line)}</h3></div><dl><dt>You say</dt><dd>${esc(d.say)}</dd><dt>You get</dt><dd>${esc(d.get)}</dd><dt>The method</dt><dd>${esc(d.idea)}</dd></dl>`;
const symbol = { gbp: '£', usd: '$', eur: '€' }[cfg.currency];
if (!symbol) throw new Error('Add a symbol for currency ' + cfg.currency);
const vars = {
  price: symbol + (cfg.price % 100 ? (cfg.price / 100).toFixed(2) : cfg.price / 100),
  pages: cfg.pages, supportEmail: esc(cfg.supportEmail), refundDays: cfg.refundDays,
  seller: cfg.sellerName ? esc(cfg.sellerName) + (cfg.sellerAddress ? ', ' + esc(cfg.sellerAddress) : '') + '<br>' : '',
  sellerBlock: cfg.sellerName ? `${esc(cfg.sellerName)}, ${esc(cfg.sellerAddress)}` : 'the seller, whose name and address appear here before the shop opens',
  drawers: D.map((d, i) => `<button class="dr" type="button" aria-expanded="false" aria-controls="tray" data-x="x${i}"><strong>${esc(d.t)}</strong><span>${esc(d.who)}</span></button>`).join('') + '<div class="tray" id="tray" hidden></div>' + D.map((d, i) => `<template id="x${i}">${body(d)}</template>`).join('') + `<noscript>${D.map((d) => `<div class="tray">${body(d)}</div>`).join('')}</noscript>`,
  invert: esc(readFileSync(join(root, 'site/free/invert.md'), 'utf8').trim()),
};
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'site'), out, { recursive: true, filter: (p) => !/drawers\.json$|\.md$/.test(p) });
const pages = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? pages(join(dir, f.name)) : f.name.endsWith('.html') ? [join(dir, f.name)] : []));
for (const p of pages(out)) {
  const html = readFileSync(p, 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (vars[k] === undefined) throw new Error(`${m} in ${p} has no value`); return vars[k]; });
  writeFileSync(p, html);
}
console.log('Built', pages(out).length, 'pages into', out);
