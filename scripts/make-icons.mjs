// Génère les icônes PWA / favicon depuis le petit logo carré, et optimise le grand logo.
import sharp from 'sharp';
const src = 'assets-src/logo-icon.webp';
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
// Masque : flood-fill du blanc depuis les bords -> transparent (coins du squircle)
const isWhite = (i) => data[i] > 238 && data[i + 1] > 238 && data[i + 2] > 238;
const seen = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
while (stack.length) {
  const p = stack.pop();
  if (seen[p]) continue;
  if (!isWhite(p * 4)) continue;
  seen[p] = 1;
  const x = p % W, y = (p / W) | 0;
  if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1);
  if (y > 0) stack.push(p - W); if (y < H - 1) stack.push(p + W);
}
let minX = W, minY = H, maxX = 0, maxY = 0;
for (let p = 0; p < W * H; p++) {
  if (seen[p]) { data[p * 4 + 3] = 0; continue; }
  const x = p % W, y = (p / W) | 0;
  if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
}
const bw = maxX - minX + 1, bh = maxY - minY + 1;
const side = Math.max(bw, bh);
const base = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left: minX, top: minY, width: bw, height: bh }).png().toBuffer();
const sq = await sharp(base).resize(side, side, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const out = (n, s, buf = sq) => sharp(buf).resize(s, s).png().toFile(`public/icons/${n}`);
await out('icon-512.png', 512); await out('icon-192.png', 192);
await out('favicon-32.png', 32); await out('favicon-64.png', 64);
// apple-touch + maskable : fond bleu plein, logo réduit (zone de sécurité)
const bg = { r: 11, g: 77, b: 128, alpha: 1 };
const padded = (s, k) => sharp({ create: { width: s, height: s, channels: 4, background: bg } })
  .composite([{ input: sharp(sq).resize(Math.round(s * k), Math.round(s * k)).toBuffer() }]);
const comp = async (name, s, k) => {
  const inner = await sharp(sq).resize(Math.round(s * k), Math.round(s * k)).png().toBuffer();
  await sharp({ create: { width: s, height: s, channels: 4, background: bg } })
    .composite([{ input: inner, gravity: 'center' }]).png().toFile(`public/icons/${name}`);
};
await comp('apple-touch-icon.png', 180, 0.9);
await comp('maskable-512.png', 512, 0.74);
await comp('maskable-192.png', 192, 0.74);
// grand logo
await sharp('assets-src/logo-main.webp').resize({ width: 1536 }).webp({ quality: 82 }).toFile('public/icons/logo-main.webp');
await sharp('assets-src/logo-main.webp').resize({ width: 640 }).webp({ quality: 80 }).toFile('public/icons/logo-main-640.webp');
await sharp(sq).resize(256, 256).webp({ quality: 90 }).toFile('public/icons/logo-icon.webp');
console.log('icons ok', { bw, bh });
