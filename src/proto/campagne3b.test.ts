import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import { ROBES, robeDir, robeFile, robeModel } from '../data/robes';
import { GLB_FILES } from './glbfish';
import { OUTILS } from '../data/outils';
import { ventre } from './ventre';
import { pickWidth, MEUBLES } from './meuble';
import { makeFish } from '../sim/fish';
import { newGame, activeTank } from '../sim/game';

describe('souches de couleur (pack A2)', () => {
  it('chaque carte déclarée existe dans public/models', () => {
    for (const rs of Object.values(ROBES)) for (const r of rs) for (const d of [r.m, r.f, r.any]) if (d) expect(fs.existsSync(`public/${robeFile(d)}`), d).toBe(true);
  });
  it('une robe propre à un sexe ne touche pas l’autre sexe', () => {
    expect(robeDir('guppy', 'cobra', 'm')).toBe('variant_guppy_m_cobra'); expect(robeDir('guppy', 'cobra', 'f')).toBeUndefined();
    expect(robeDir('guppy', 'albinos', 'f')).toBe('variant_guppy_f_albinos'); expect(robeDir('discus', 'turquoise', 'f')).toBe('variant_discus_turquoise');
    expect(robeDir('guppy', undefined, 'm')).toBeUndefined();
  });
});
describe('variantes de forme (groupe 14)', () => {
  it('chaque modèle de variante est déclaré et présent', () => {
    for (const [sp, rs] of Object.entries(ROBES)) for (const r of rs) if (r.model) { expect(GLB_FILES[r.model], r.model).toBeDefined(); expect(fs.existsSync(`public/models/${r.model}/${r.model}_lod0.glb`)).toBe(true); expect(robeModel(sp, r.id, r.sex ?? 'm')?.key).toBe(r.model); }
  });
  it('la queue de combattant ne concerne que les mâles ; l’Oranda pilote la cible wen', () => {
    expect(robeModel('betta', 'halfmoon', 'f')).toBeUndefined(); expect(robeModel('poisson_rouge', 'oranda', 'f')).toEqual({ key: 'goldfish_fantail', morph: 'wen' });
  });
});
describe('matériel et meubles', () => {
  it('chaque outil a son modèle', () => { for (const o of OUTILS) expect(fs.existsSync(`public/models/${o.id}/${o.id}_lod0.glb`), o.id).toBe(true); });
  it('la largeur de meuble couvre le bac', () => { expect(pickWidth([60, 80, 100, 120, 150], 98)).toBe(100); expect(pickWidth([60, 80, 100, 120, 150], 168)).toBe(150); });
  it('chaque meuble existe', () => { for (const m of MEUBLES) if (m.model) expect(fs.existsSync(`public/models/${m.model}/${m.model}_lod0.glb`), m.model).toBe(true); });
});
describe('ventre gonflé (pack A1)', () => {
  it('vivipare : de plus en plus rond pendant la gestation', () => {
    const g = newGame('fresh', 'T'); const t = activeTank(g); const f = makeFish(g, t, 'guppy', { len: 5, robe: 'cobra' }); f.sex = 'f'; f.lenMax = 5;
    expect(f.robe).toBe('cobra'); expect(ventre(f, t).belly).toBe(0);
    f.preg = { t: 26 * 24 * 0.9, n: 8 }; const a = ventre(f, t).belly; f.preg = { t: 26 * 24 * 0.1, n: 8 }; const b = ventre(f, t).belly; f.preg = { t: 1, n: 8 }; const c = ventre(f, t).belly;
    expect(a).toBeLessThan(b); expect(b).toBeLessThan(c + 1e-9); expect(c).toBeGreaterThan(0.95);
    f.state = 'dead'; expect(ventre(f, t).belly).toBe(0);
  });
});

describe('pack E (lot E1)', () => {
  it('chaque espèce a un modèle (par sexe si le manifeste en a deux), une fiche et des plages d’eau', async () => {
    const { SPECIES_E, SPECIES_META_E } = await import('../data/species_e');
    for (const s of SPECIES_E) {
      const keys = [s.id, s.id + '-m', s.id + '-f'].filter((k) => GLB_FILES[k]);
      expect(keys.length, s.id).toBeGreaterThan(0);
      for (const k of keys) for (const l of [0, 1, 2]) expect(fs.existsSync('public/' + GLB_FILES[k].file(l)), k + l).toBe(true);
      expect(SPECIES_META_E.some((m) => m.id === s.id), s.id).toBe(true);
      expect(s.temp[0] < s.temp[2] && s.ph[0] < s.ph[1], s.id).toBe(true);
    }
  });
});
