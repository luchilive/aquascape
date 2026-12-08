import { readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const value = process.argv.find(a => a.startsWith('--category='))?.slice(11);
const only = process.argv.some(a => a.startsWith('--only='));
const categories = value ? value.split(',') : only ? ['fish'] : ['fish', 'props'];
for (const category of categories) {
  if (!['fish', 'props'].includes(category)) throw Error(`Unknown asset category: ${category}`);
  await import(`./build-${category}.mjs`);
}
const dir = resolve(root, 'public/assets/sprites');
const files = (await readdir(dir)).filter(f => /\.(json|png)$/.test(f));
let bytes = 0;
for (const f of files) bytes += (await stat(resolve(dir, f))).size;
if (bytes >= 2_000_000) throw Error(`All shipped atlases exceed 2 MB: ${bytes}`);
console.log(`All shipped atlases: ${bytes} bytes / 2000000.`);
