// Local server: the built site plus the two functions
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
import checkout from '../api/checkout.js'; import deliver from '../api/deliver.js';
const pub = fileURLToPath(new URL('../public', import.meta.url));
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.zip': 'application/zip' };
export const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/api/checkout') return checkout(q, r); if (p === '/api/deliver') return deliver(q, r);
  try { const f = normalize(join(pub, p.endsWith('/') ? p + 'index.html' : p)); if (!f.startsWith(pub)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404, { 'content-type': T['.html'] }); r.end(await readFile(join(pub, '404.html')).catch(() => 'Not found')); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(process.env.PORT || 4173, () => console.log('http://localhost:' + (process.env.PORT || 4173)));
