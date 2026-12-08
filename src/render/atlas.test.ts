import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { SPECIES } from '../data/species';
import { HARDSCAPE, PLANTS } from '../data/materials';
import { EQUIPMENT } from '../data/equipment';
import { SHIPPED_ATLASES, validAtlas, type AtlasData } from './atlas';

const dir = resolve('public/assets/sprites');
const definitions = { fish: SPECIES, props: HARDSCAPE, plants: PLANTS, equipment: EQUIPMENT, 'ui-decor': [] };
const read = (category: string): AtlasData => JSON.parse(readFileSync(resolve(dir, category + '.json'), 'utf8'));
const widths: Record<string, number> = { neon:22, cardinal:24, guppy:22, cory:28, rasbora:22, ancistrus:40, angel:48, discus:56, piranha:44, oscar:64, clown:32, chromis:26, gramma:30, pseudo:30, yellowtang:46, bluetang:52 };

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
    expect(Object.keys(data.assets).sort()).toEqual(SPECIES.map(s => s.id).sort());
    for (const sp of SPECIES) for (const variant of sp.id === 'guppy' ? ['m', 'f'] : ['default']) {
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
    const data = read('fish');
    const png = readFileSync(resolve(dir, 'fish.png'));
    expect(png[24]).toBe(8); expect(png[25]).toBe(3);
    const { data: pixels, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([data.width, data.height]);
    const palette = JSON.parse(readFileSync('tools/assets/palette.json', 'utf8')).colors as string[];
    expect(data.palette).toEqual(palette); expect(palette.length).toBe(48);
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
  });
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
  it('la totalité des sprites livrés reste sous 1,5 Mo', () => {
    const bytes = readdirSync(dir).filter(f => /\.(png|json)$/.test(f)).reduce((sum, f) => sum + statSync(resolve(dir, f)).size, 0);
    expect(bytes).toBeLessThanOrEqual(1.5 * 1024 * 1024);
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
    const fetch = vi.fn().mockResolvedValue({ ok:true, json:async () => data });
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('Image', class {
      naturalWidth = data.width; naturalHeight = data.height;
      onload?: () => void;
      set src(_url: string) { queueMicrotask(() => this.onload?.()); }
    });
    const atlas = await import('./atlas');
    await Promise.all([atlas.preloadAtlases(), atlas.preloadAtlases()]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(atlas.getFrame('fish', 'neon', 'default', 7)?.x).toBe(data.assets.neon.default[1].x);
    expect(atlas.getFrame('fish', 'neon', 'default', -1)?.x).toBe(data.assets.neon.default[5].x);
    expect(atlas.getFrame('fish', 'missing')).toBeUndefined();
    expect(atlas.getFrame('fish', 'guppy', 'default')).toBeUndefined();
  });
});
