import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { hardscapeVariant } from './atlas-props';
import { SPECIES } from '../data/species';
import { HARDSCAPE, PLANTS } from '../data/materials';
import { EQUIPMENT } from '../data/equipment';
import { SHIPPED_ATLASES, validAtlas, type AtlasData } from './atlas';

const dir = resolve('public/assets/sprites');
// Les invertébrés (ajoutés après les atlas 2D, suspendus) n'ont pas de sprite : le moteur 2D utilise son repli.
// Le lot 3 de Codex (13 déc. 2026) est livré en 3D seulement : pas de sprite 2D, le moteur 2D utilise son repli procédural.
const NO_2D = new Set(['faux_neon', 'tetra_amande', 'nez_rouge', 'danio', 'neon_chinois', 'barbus_tetrazona', 'molly', 'platy', 'xipho', 'betta', 'gourami_miel', ...['cory_paleatus', 'cory_sterbai', 'otocinclus', 'pangio', 'ramirezi', 'apisto', 'pelvicachromis', 'labidochromis', 'multifasciatus', 'poisson_rouge', 'clown_percula', 'kauderni', 'magnifica', 'cinctus', 'blenny_fasciatus', 'mandarin', 'halichoeres', 'centropyge', 'pseudocheilinus']]);
const SPECIES2D = SPECIES.filter((s) => !s.invert && !NO_2D.has(s.id) && !s.id.startsWith('cat_'));   // pack E (16 déc. 2026) : 3D seulement
const definitions = { fish: SPECIES2D, props: HARDSCAPE, plants: PLANTS, equipment: EQUIPMENT, 'ui-decor': [] };
const read = (category: string): AtlasData => JSON.parse(readFileSync(resolve(dir, category + '.json'), 'utf8'));
const widths: Record<string, number> = { neon:22, cardinal:24, guppy:22, cory:28, rasbora:22, ancistrus:40, angel:48, discus:56, piranha:44, oscar:64, clown:32, chromis:26, gramma:30, pseudo:30, yellowtang:46, bluetang:52 };

describe('Lot A — dimensions, formes et compatibilité', () => {
  it('conserve les 48 couleurs historiques à leurs indices exacts', () => {
    const palette = JSON.parse(readFileSync('tools/assets/palette.json', 'utf8')).colors;
    const hash = createHash('sha256').update(JSON.stringify(palette.slice(0, 48))).digest('hex');
    expect(hash).toBe('b4ee616341fd0d6593867afcfe2fed0e09bd91425d45ffb4ca6a647faf06acdc');
  });
  it('livre exactement les dix ids, quatre formes de roche et trois de bois, en trois tailles', () => {
    const data = read('props');
    expect(validAtlas(data, 'props')).toBe(true);
    expect(Object.keys(data.assets).sort()).toEqual(HARDSCAPE.map(d => d.id).sort());
    let total = 0;
    for (const def of HARDSCAPE) {
      const count = def.kind === 'rock' ? 4 : 3;
      expect(Object.keys(data.assets[def.id])).toHaveLength(count * 3);
      const sizes = def.sizes.length === 3 ? def.sizes : [{ w:Math.round(def.sizes[0].w * .6), h:Math.round(def.sizes[0].h * .6) }, ...def.sizes];
      for (let shape = 0; shape < count; shape++) for (let size = 0; size < 3; size++) {
        const key = `${['small', 'medium', 'large'][size]}-${shape}`;
        const frames = data.assets[def.id][key];
        expect(frames, `${def.id}/${key}`).toHaveLength(1);
        const f = frames[0]; total++;
        expect([f.w, f.h]).toEqual([sizes[size].w + 6, sizes[size].h + 6]);
        expect(f.cx).toBe(Math.floor(f.w / 2));
        expect(f.cy).toBeGreaterThan(f.h / 2);
        expect(f.cy).toBeLessThan(f.h - 1);
      }
    }
    expect(total).toBe(111);
  });
  it('mappe les index existants sans inventer de taille de gameplay', () => {
    expect(hardscapeVariant('dragon', 0, 0)).toBe('small-0');
    expect(hardscapeVariant('dragon', 2, 7)).toBe('large-3');
    expect(hardscapeVariant('slate', 0, 0)).toBe('medium-0');
    expect(hardscapeVariant('dryrock', 1, 0)).toBe('large-0');
    expect(hardscapeVariant('mangrove', 0, 4)).toBe('medium-1');
    expect(hardscapeVariant('driftwood', 1, -1)).toBe('large-2');
    expect(hardscapeVariant('unknown', 0, 0)).toBeUndefined();
  });
  it('les grandes formes ont des silhouettes distinctes et un contact au sol opaque', async () => {
    const atlas = read('props');
    const { data: pixels, info } = await sharp(resolve(dir, 'props.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const def of HARDSCAPE) {
      const count = def.kind === 'rock' ? 4 : 3;
      const masks = [];
      for (let shape = 0; shape < count; shape++) {
        const f = atlas.assets[def.id][`large-${shape}`][0];
        const mask = Buffer.alloc(f.w * f.h);
        for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) mask[y * f.w + x] = pixels[((f.y + y) * info.width + f.x + x) * 4 + 3];
        expect(mask.subarray(f.cy * f.w, (f.cy + 1) * f.w).some(a => a === 255)).toBe(true);
        expect(mask.subarray((f.cy + 1) * f.w).every(a => a === 0)).toBe(true);
        masks.push(mask.toString('base64'));
      }
      expect(new Set(masks).size, def.id).toBe(count);
    }
  });
});

describe('Atlas livrés — couverture des définitions et format', () => {
  for (const category of SHIPPED_ATLASES) {
    it(`${category}: chaque identifiant du jeu possède une entrée valide`, () => {
      const data = read(category);
      expect(validAtlas(data, category)).toBe(true);
      expect(data.width & (data.width - 1)).toBe(0);
      expect(data.height & (data.height - 1)).toBe(0);
      for (const { id } of definitions[category]) expect(data.assets[id], id).toBeDefined();
    });
  }
  it('poissons: 6 poses + mort + ich, et deux sexes distincts pour le guppy', () => {
    const data = read('fish');
    expect(Object.keys(data.assets).sort()).toEqual(SPECIES2D.map(s => s.id).sort());
    for (const sp of SPECIES2D) for (const variant of sp.id === 'guppy' ? ['m', 'f'] : ['default']) {
      const normal = data.assets[sp.id][variant];
      const dead = data.assets[sp.id][variant + '-dead'];
      const sick = data.assets[sp.id][variant + '-sick'];
      expect(normal.length, sp.id).toBe(6); expect(dead.length).toBe(1); expect(sick.length).toBe(6);
      expect(normal.every(f => f.w === widths[sp.id])).toBe(true);
      expect(dead[0].cy).toBe(normal[0].h - 1 - normal[0].cy);
      expect(new Set(normal.map(f => `${f.w},${f.h},${f.cx},${f.cy}`)).size).toBe(1);
    }
  });
  it('PNG-8, couleurs exactes de la palette commune, alpha binaire, <=24 couleurs et padding intact', async () => {
    for (const category of SHIPPED_ATLASES) {
      const data = read(category);
      const png = readFileSync(resolve(dir, category + '.png'));
      expect(png[24]).toBe(8); expect(png[25]).toBe(3);
      const { data: pixels, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect([info.width, info.height]).toEqual([data.width, data.height]);
      const palette = JSON.parse(readFileSync('tools/assets/palette.json', 'utf8')).colors as string[];
      // Older atlas palettes may be a prefix after an append-only extension.
      expect(data.palette).toEqual(palette.slice(0, data.palette.length)); expect(palette.length).toBe(64);
      const master = new Set(palette.map(c => c.toLowerCase()));
      const allRects = Object.values(data.assets).flatMap(v => Object.values(v).flat());
      for (const f of allRects) {
        const colors = new Set<string>(); let opaque = 0;
        for (let y = f.y - 1; y <= f.y + f.h; y++) for (let x = f.x - 1; x <= f.x + f.w; x++) {
          const i = (y * info.width + x) * 4;
          expect([0, 255]).toContain(pixels[i + 3]);
          if (x < f.x || y < f.y || x === f.x + f.w || y === f.y + f.h) { expect(pixels[i + 3]).toBe(0); continue; }
          if (pixels[i + 3]) {
            const color = '#' + [...pixels.subarray(i, i + 3)].map(c => c.toString(16).padStart(2, '0')).join('');
            colors.add(color); expect(master.has(color), color).toBe(true); opaque++;
          }
        }
        expect(colors.size).toBeLessThanOrEqual(24); expect(opaque).toBeGreaterThan(0);
      }
    }
  }, 30_000);
  it('les poses animent réellement la silhouette et le calque ich reste sur le poisson', async () => {
    const atlas = read('fish');
    const { data: pixels, info } = await sharp(resolve(dir, 'fish.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const rgba = (f: { x:number; y:number; w:number; h:number }) => {
      const rows = [];
      for (let y = 0; y < f.h; y++) rows.push(pixels.subarray(((f.y + y) * info.width + f.x) * 4, ((f.y + y) * info.width + f.x + f.w) * 4));
      return Buffer.concat(rows);
    };
    for (const [id, variants] of Object.entries(atlas.assets)) for (const variant of id === 'guppy' ? ['m', 'f'] : ['default']) {
      const poses = variants[variant].map(rgba);
      expect(new Set(poses.map(b => b.toString('base64'))).size, id).toBeGreaterThanOrEqual(3);
      variants[variant + '-sick'].forEach((frame, n) => {
        const spots = rgba(frame);
        for (let i = 3; i < spots.length; i += 4) if (spots[i]) expect(poses[n][i], id).toBe(255);
      });
    }
  });
  it('la totalité des sprites livrés reste sous 2 Mo', () => {
    const bytes = readdirSync(dir).filter(f => /\.(png|json)$/.test(f)).reduce((sum, f) => sum + statSync(resolve(dir, f)).size, 0);
    expect(bytes).toBeLessThan(2_000_000);
  });
});

describe('Chargement et secours procédural', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); });
  it('refuse un atlas tronqué ou une pose hors de la feuille', () => {
    const data = read('fish');
    expect(validAtlas({}, 'fish')).toBe(false);
    data.assets.neon.default[0].x = data.width;
    expect(validAtlas(data, 'fish')).toBe(false);
  });
  it('une panne réseau laisse getFrame indisponible sans bloquer le démarrage', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const atlas = await import('./atlas');
    await atlas.preloadAtlases();
    expect(atlas.getFrame('fish', 'neon')).toBeUndefined();
    expect(atlas.atlasFailures.has('fish')).toBe(true);
  });
  it('attend l’image, charge une seule fois et boucle les poses positives ou négatives', async () => {
    const data = read('fish');
    const fetch = vi.fn().mockImplementation(async (url: string) => {
      const category = url.split('/').pop()!.replace('.json', '');
      return { ok:true, json:async () => read(category) };
    });
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('Image', class {
      naturalWidth = 0; naturalHeight = 0;
      onload?: () => void;
      set src(url: string) {
        const category = url.split('/').pop()!.replace('.png', '');
        const d = read(category); this.naturalWidth = d.width; this.naturalHeight = d.height;
        queueMicrotask(() => this.onload?.());
      }
    });
    const atlas = await import('./atlas');
    await Promise.all([atlas.preloadAtlases(), atlas.preloadAtlases()]);
    expect(fetch).toHaveBeenCalledTimes(SHIPPED_ATLASES.length);
    expect(atlas.getFrame('fish', 'neon', 'default', 7)?.x).toBe(data.assets.neon.default[1].x);
    expect(atlas.getFrame('fish', 'neon', 'default', -1)?.x).toBe(data.assets.neon.default[5].x);
    expect(atlas.getFrame('fish', 'missing')).toBeUndefined();
    expect(atlas.getFrame('fish', 'guppy', 'default')).toBeUndefined();
    const { getHardscapeFrame, drawHardscapeAtlas } = await import('./atlas-props');
    expect(getHardscapeFrame('slate', 0, 0)?.w).toBe(read('props').assets.slate['medium-0'][0].w);
    const ctx = {
      getTransform: () => ({ a:.25, b:0, c:0, d:.25, e:5, f:7 }),
      save:vi.fn(), restore:vi.fn(), setTransform:vi.fn(), scale:vi.fn(), drawImage:vi.fn(),
      imageSmoothingEnabled:true,
    };
    expect(drawHardscapeAtlas(ctx as unknown as CanvasRenderingContext2D, 'dragon', 1, 0, 100, 40, 6, true)).toBe(true);
    expect(ctx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 30, 17);
    expect(ctx.scale).toHaveBeenCalledWith(-2, 2);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
    expect(ctx.imageSmoothingEnabled).toBe(false);
    ctx.save.mockClear();
    expect(drawHardscapeAtlas(ctx as unknown as CanvasRenderingContext2D, 'missing', 0, 0, 0, 0, 1)).toBe(false);
    expect(ctx.save).not.toHaveBeenCalled();
  });
});
