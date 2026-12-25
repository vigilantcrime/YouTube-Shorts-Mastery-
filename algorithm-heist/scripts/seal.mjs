// node scripts/seal.mjs <folder with the finished product files>   (needs DELIVERY_KEY)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILES, seal, unseal } from '../lib/shop.js';
const dir = process.argv[2]; if (!dir) throw new Error('Give the folder that holds the product files');
const vault = new URL('../vault/', import.meta.url); mkdirSync(vault, { recursive: true });
for (const [id, [name]] of Object.entries(FILES)) {
  const data = readFileSync(join(dir, name)); if (data.length > 4.2e6) throw new Error(name + ' is too big for one download (limit 4.2 MB)');
  const box = seal(id, data, process.env.DELIVERY_KEY); if (!unseal(id, box, process.env.DELIVERY_KEY).equals(data)) throw new Error('check failed');
  writeFileSync(new URL(id + '.enc', vault), box); console.log('sealed', name, (data.length / 1024 | 0) + ' KB');
}
