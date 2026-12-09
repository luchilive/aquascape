import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Outil de développement : enregistre une capture envoyée par la page (POST /__snap?name=x).
function snapPlugin(): Plugin {
  return { name: 'aquascape-snap', apply: 'serve', configureServer(srv) {
    srv.middlewares.use('/__snap', (req, res) => {
      const name = (new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? 'snap').replace(/[^a-z0-9_-]/gi, '');
      const chunks: Buffer[] = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
        const d = Buffer.concat(chunks).toString().replace(/^data:image\/\w+;base64,/, '');
        import('node:fs').then((fs) => { fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync(`shots/${name}.png`, Buffer.from(d, 'base64')); res.end('ok'); });
      });
    });
  } };
}
// Génère sw.js avec la liste des fichiers du build (précache) et une version dérivée du contenu.
function swPlugin(): Plugin {
  return {
    name: 'aquascape-sw',
    apply: 'build',
    generateBundle(_o, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const h = createHash('sha1');
      for (const f of files) {
        const b = bundle[f];
        h.update(f);
        h.update(b.type === 'chunk' ? b.code : (b.source as string | Uint8Array));
      }
      // Public files are copied by Vite, so they are absent from `bundle`.
      // Hash sprite bytes as well: art-only changes must invalidate the cache.
      const spritesDir = resolve('public/assets/sprites');
      const sprites = readdirSync(spritesDir).filter(f => /\.(png|json)$/.test(f)).sort();
      for (const f of sprites) { h.update(f); h.update(readFileSync(resolve(spritesDir, f))); }
      const version = h.digest('hex').slice(0, 10);
      const precache = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
        '/icons/logo-main.webp', '/icons/logo-icon.webp', ...sprites.map(f => '/assets/sprites/' + f), ...files.map((f) => '/' + f)];
      const src = `const VERSION='${version}';const CORE=${JSON.stringify(precache)};\n` + SW_BODY;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

const SW_BODY = `
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open('aquascape-'+VERSION).then((c) => c.addAll(CORE.map((u)=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks)=>Promise.all(ks.filter((k)=>k.startsWith('aquascape-')&&k!=='aquascape-'+VERSION).map((k)=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, {ignoreSearch:false}).then((hit) => {
    const net = fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open('aquascape-'+VERSION).then((c)=>c.put(r,cp)); } return res; }).catch(()=>hit);
    if (hit) return hit;
    if (r.mode === 'navigate') return net.catch(()=>caches.match('/'));
    return net;
  }));
});
`;

export default defineConfig({
  plugins: [snapPlugin(), swPlugin()],
  build: { target: 'es2020', rollupOptions: { input: { main: resolve('index.html'), proto3d: resolve('proto3d.html'), maquettes: resolve('maquettes.html') } }, sourcemap: false, chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as any);
