import { describe, expect, it } from 'vitest';
import { clampCoralVisual, validateAsset, INVERT_CLIPS, BUDGETS } from './contracts';

describe('contrats invertébrés et coraux', () => {
  it('borne les paramètres visuels et remplace les valeurs invalides', () => {
    expect(clampCoralVisual({ growth: 3, bleach: -1, flow: NaN })).toEqual({ growth: 1, polypOpen: 0.8, bleach: 0, tissueLoss: 0, flow: 0.3 });
  });
  it('accepte une crevette conforme et refuse les manques et dépassements', () => {
    const ok = { id: 'neocaridina', category: 'invert' as const, kind: 'shrimp', budget: 'invertSmall' as const, triangles: [2800, 1100, 380], sizeBytes: 300_000, materials: 1, clips: [...INVERT_CLIPS.shrimp], unitIsCm: true };
    expect(validateAsset(ok)).toEqual([]);
    const bad = { ...ok, triangles: [9000, 1100, 380], clips: ['walk'], materials: 3 };
    const p = validateAsset(bad).join(' | ');
    expect(p).toMatch(/LOD0/); expect(p).toMatch(/animation manquante/); expect(p).toMatch(/un seul matériau/);
  });
  it('exige pour un corail : couleurs de sommet, trois stades, bouturage, emprise, et aucun clip squelettique', () => {
    const c = { id: 'montipora', category: 'coral' as const, kind: 'montipora', budget: 'coralColony' as const, triangles: [11000, 4500, 1400], sizeBytes: 500_000, materials: 1, vertexColors: ['R', 'G', 'B'], stages: ['young', 'mature', 'dense'], fragPoints: 3, footprintCm: 18, unitIsCm: true };
    expect(validateAsset(c)).toEqual([]);
    const p = validateAsset({ ...c, vertexColors: ['R'], stages: ['young'], fragPoints: 0, footprintCm: 0, clips: ['sway'] }).join(' | ');
    expect(p).toMatch(/couleur de sommet G/); expect(p).toMatch(/stade manquant : mature/); expect(p).toMatch(/bouturage/); expect(p).toMatch(/emprise/); expect(p).toMatch(/squelettiques/);
  });
  it('les budgets de colonie sont plus larges que ceux des boutures', () => { expect(BUDGETS.coralColony.tris[0]).toBeGreaterThan(BUDGETS.coralFrag.tris[0]); });
});
