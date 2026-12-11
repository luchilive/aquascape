import { GLB_FILES } from './glbfish';
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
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
  it('le pilote Neocaridina livré respecte le contrat (budget d\'exception du pilote) et les fichiers ont bien les poids annoncés', () => {
    const dir = 'public/models/neocaridina/'; const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'));
    const sizes = m.lods.map((l: { file: string }) => statSync(dir + l.file).size);
    expect(sizes).toEqual(m.lods.map((l: { bytes: number }) => l.bytes));
    const entry = { id: m.id, category: 'invert' as const, kind: m.kind, budget: 'invertShrimpPilot' as const, triangles: m.lods.map((l: { triangles: number }) => l.triangles), sizeBytes: sizes.reduce((a: number, b: number) => a + b, 0), materials: m.lods[0].materials, clips: Object.keys(m.clips), unitIsCm: m.units === 'centimetres' };
    expect(validateAsset(entry)).toEqual([]);
    expect(validateAsset({ ...entry, budget: 'invertSmall' }).length).toBeGreaterThan(0);   // hors exception, ce serait refusé
  });
  it('le pilote Néritine livré respecte le contrat (budget d\'exception du pilote), les fichiers ont les poids annoncés et le jeu a le modèle enregistré', () => {
    const dir = 'public/models/neritina/'; const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'));
    const sizes = m.lods.map((l: { file: string }) => statSync(dir + l.file).size);
    expect(sizes).toEqual(m.lods.map((l: { bytes: number }) => l.bytes));
    const entry = { id: m.id, category: 'invert' as const, kind: m.kind, budget: 'invertSnailPilot' as const, triangles: m.lods.map((l: { triangles: number }) => l.triangles), sizeBytes: sizes.reduce((a: number, b: number) => a + b, 0), materials: m.lods[0].materials, clips: Object.keys(m.clips), unitIsCm: m.units === 'centimetres' };
    expect(validateAsset(entry)).toEqual([]);
    expect(validateAsset({ ...entry, budget: 'invertSmall' }).length).toBeGreaterThan(0);   // hors exception, ce serait refusé
    expect(GLB_FILES.neritina.file(2)).toBe('models/neritina/' + m.lods[2].file);
  });
  it('le pilote Paguristes livré respecte le contrat propre à son assemblage animal + coquille (le plus gros des deux assemblages), 9 GLB ≤ 1 Mo, 6 clips, deux coquilles enregistrées', () => {
    const dir = 'public/models/paguristes/'; const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'));
    const files: { file: string; bytes: number; triangles: number }[] = [...m.lods, ...Object.values(m.shells as Record<string, { file: string; bytes: number; triangles: number }[]>).flat()];
    for (const f of files) expect(statSync(dir + f.file).size).toBe(f.bytes);
    const total = files.reduce((n, f) => n + f.bytes, 0) + statSync(dir + 'manifest.json').size;
    const tris = [0, 1, 2].map((l) => m.lods[l].triangles + Math.max(...Object.values(m.shells as Record<string, { triangles: number }[]>).map((v) => v[l].triangles)));
    const entry = { id: m.id, category: 'invert' as const, kind: m.kind, budget: 'invertHermitPilot' as const, triangles: tris, sizeBytes: total, materials: 1, clips: Object.keys(m.clips), unitIsCm: m.units === 'centimetres' };
    expect(validateAsset(entry)).toEqual([]);
    expect(validateAsset({ ...entry, budget: 'invertSmall' }).length).toBeGreaterThan(0);   // hors exception, ce serait refusé
    expect(GLB_FILES.paguristes.file(2)).toBe('models/paguristes/' + m.lods[2].file);
    expect(Object.keys(GLB_FILES.paguristes.shells!).sort()).toEqual(Object.keys(m.shells).sort());
    for (const v of Object.keys(m.shells)) expect(GLB_FILES.paguristes.shells![v](1)).toBe('models/paguristes/' + m.shells[v][1].file);
  });
});
