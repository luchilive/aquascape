import { describe, it, expect } from 'vitest';
import { clutchLook } from './vie3d';
import { eggStage, STAGE_UV, modelPath } from './modeles';
import { grimeLevels } from './salissures3d';
import { SPECIES } from '../data/species';
import type { Tank } from '../core/types';

describe('rendu des pontes', () => {
  it('les espèces à nid de bulles (anabantidés) ont un nid, les porteurs en bouche aucun œuf visible', () => {
    expect(clutchLook({ sp: 'betta', n: 200, site: 'cave', carried: false })?.kind).toBe('nest');
    expect(clutchLook({ sp: 'gourami_miel', n: 50, site: 'open', carried: false })?.model).toBe('bubble_nest_s');
    expect(clutchLook({ sp: 'labidochromis', n: 30, carried: true })).toBeNull();
  });
  it('le support de ponte choisit le modèle : feuille, abri, œufs semés', () => {
    expect(clutchLook({ sp: 'rasbora', n: 20, site: 'leaf', carried: false })).toMatchObject({ kind: 'leaf', model: 'egg_adhesive_leaf', count: 4 });
    expect(clutchLook({ sp: 'pseudo', n: 30, site: 'cave', carried: false })?.model).toBe('egg_clutch_cave_s');
    expect(clutchLook({ sp: 'angel', n: 150, site: 'cave', carried: false })?.model).toBe('egg_clutch_cave_l');
    expect(clutchLook({ sp: 'neon', n: 90, site: 'open', carried: false })).toMatchObject({ kind: 'scatter', model: 'egg_clear', count: 40 });
  });
  it('tous les modèles cités existent dans les modèles livrés (noms de modèle)', () => {
    const ok = new Set(['egg_clear', 'egg_adhesive_leaf', 'egg_clutch_cave_s', 'egg_clutch_cave_m', 'egg_clutch_cave_l', 'bubble_nest_s', 'bubble_nest_m', 'bubble_nest_l']);
    for (const s of SPECIES) for (const site of ['leaf', 'cave', 'open', undefined] as const) for (const n of [5, 80, 300, 900]) { const l = clutchLook({ sp: s.id, n, site, carried: false }); if (l) expect(ok.has(l.model), `${s.id}/${site}/${n}`).toBe(true); }
  });
  it('stades d’œuf par tiers du temps restant, trois cellules d’atlas distinctes', () => {
    expect([eggStage(48, 48), eggStage(30, 48), eggStage(10, 48)]).toEqual([0, 1, 2]);
    expect(new Set(STAGE_UV.map((u) => u.join(','))).size).toBe(3);
  });
});

describe('salissures', () => {
  const tank = (over: Partial<Tank['bio']>, ca = 20, gameH = 0, lastWC = 0, filled = true) => ({ filled, bio: { algaeG: 0, detS: 0, ...over }, water: { ca }, gameH, lastWC } as unknown as Tank);
  it('un bac propre n’a aucun dépôt ; un bac vide non plus', () => {
    expect(Object.values(grimeLevels(tank({}), 60, 30)).every((v) => v === 0)).toBe(true);
    expect(Object.values(grimeLevels(tank({ algaeG: 0.9 }, 20, 0, 0, false), 60, 30)).every((v) => v === 0)).toBe(true);
  });
  it('les dépôts suivent l’état simulé, bornés à 1', () => {
    const l = grimeLevels(tank({ algaeG: 0.6, diatom: 0.4, cyano: 0.2, detS: 1e6 }), 60, 30);
    expect(l.greenSpots).toBe(0.6); expect(l.diatom).toBe(0.4); expect(l.cyano).toBe(0.2); expect(l.mulm).toBe(1);
  });
  it('le calcaire demande de l’eau dure ET du temps sans changement d’eau', () => {
    expect(grimeLevels(tank({}, 420, 24 * 90, 0), 60, 30).limescale).toBe(1);
    expect(grimeLevels(tank({}, 420, 24 * 2, 24 * 2), 60, 30).limescale).toBe(0);
    expect(grimeLevels(tank({}, 30, 24 * 90, 0), 60, 30).limescale).toBe(0);
  });
});

describe('chemins des modèles de la série 43', () => {
  it('les objets organiques ont le préfixe organic_, les autres non', () => {
    expect(modelPath('feces_strand')).toBe('models/feces_strand/organic_feces_strand_lod0.glb');
    expect(modelPath('plant_debris_cards', 1)).toBe('models/plant_debris_cards/organic_plant_debris_cards_lod1.glb');
    expect(modelPath('skeleton_fish_elongate')).toBe('models/skeleton_fish_elongate/organic_skeleton_fish_elongate_lod0.glb');
    expect(modelPath('algae_valonia')).toBe('models/algae_valonia/algae_valonia_lod0.glb');
  });
});
