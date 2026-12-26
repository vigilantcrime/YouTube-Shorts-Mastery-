// Local server: the built site plus the functions
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
import checkout from '../api/checkout.js'; import deliver from '../api/deliver.js'; import recover from '../api/recover.js'; import refund from '../api/refund.js'; import { POST as webhook } from '../api/webhook.js'; import { rawBody } from '../lib/shop.js';
const pub = fileURLToPath(new URL('../public', import.meta.url));
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.zip': 'application/zip' };
export const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const fn = { '/api/checkout': checkout, '/api/deliver': deliver, '/api/recover': recover, '/api/refund': refund }[p];
  if (fn) return fn(q, r);
  if (p === '/api/webhook' && q.method === 'POST') { const a = await webhook(new Request('http://' + q.headers.host + q.url, { method: 'POST', headers: q.headers, body: await rawBody(q) })); r.writeHead(a.status, { 'content-type': 'application/json' }); return r.end(await a.text()); }
  try { const f = normalize(join(pub, p.endsWith('/') ? p + 'index.html' : p)); if (!f.startsWith(pub)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404, { 'content-type': T['.html'] }); r.end(await readFile(join(pub, '404.html')).catch(() => 'Not found')); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(process.env.PORT || 4173, () => console.log('http://localhost:' + (process.env.PORT || 4173)));
