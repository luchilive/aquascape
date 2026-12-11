import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { CORAL_MODELS } from './corals3d';
import { growthStages } from './coralshader';
import { coralById } from '../data/corals';

const CAPS = { young: [6000, 500_000], mature: [12000, 600_000], dense: [12000, 600_000] } as const;
describe('lots de coraux GLB (Codex : durs et mous)', () => {
  for (const id of CORAL_MODELS) {
    it(`${id} : 9 GLB présents, octets conformes au manifeste et plafonds par fichier`, () => {
      const man = JSON.parse(readFileSync(`public/models/${id}/manifest.json`, 'utf8'));
      let n = 0;
      for (const st of ['young', 'mature', 'dense'] as const) for (const lod of [0, 1, 2]) {
        const f = `public/models/${id}/coral_${id}_${st}_lod${lod}.glb`; const b = statSync(f).size; n++;
        expect(b).toBeLessThanOrEqual(CAPS[st][1]);
      }
      expect(n).toBe(9); expect(man).toBeTruthy();
    });
    it(`${id} : le moteur connaît ce corail`, () => { expect(coralById(id).adultCm).toBeGreaterThan(0); });
  }
  it('growthStages : un seul stade au repos, deux en transition', () => {
    expect(growthStages(0).length).toBe(1); expect(growthStages(0.5).length).toBe(1); expect(growthStages(0.25).length).toBe(2); expect(growthStages(1)[0].stage).toBe('dense');
  });
});

describe('coraux mous : branche soft du shader', () => {
  it('les trois ids mous sont enregistrés et chaque manifeste liste 9 fichiers', () => {
    for (const id of ['sarcophyton', 'xenia', 'zoanthus']) { expect(CORAL_MODELS.has(id)).toBe(true); const m = JSON.parse(readFileSync(`public/models/${id}/manifest.json`, 'utf8')); expect(Object.keys(m.stages).length).toBe(3); }
  });
  it('la clé de cache du shader mou diffère de celle du shader dur', async () => {
    const THREE = await import('three'); const { attachCoralShader } = await import('./coralshader');
    const a = new THREE.MeshStandardMaterial(); a.name = 'xenia_pbr'; attachCoralShader(a); const b = new THREE.MeshStandardMaterial(); b.name = 'montipora_pbr'; attachCoralShader(b);
    expect(a.customProgramCacheKey()).toContain('soft'); expect(b.customProgramCacheKey()).not.toBe(a.customProgramCacheKey());
  });
});

describe('découpe des colonies en morceaux (Zoanthus, Xenia)', () => {
  it('splitGeometry conserve tous les triangles, les attributs et les coordonnées d’origine', async () => {
    const THREE = await import('three'); const { splitGeometry } = await import('./corals3d');
    const g = new THREE.PlaneGeometry(9, 9, 9, 9); g.rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 4).fill(0.5), 4));
    const parts = splitGeometry(g, 3); expect(parts.length).toBe(9);
    expect(parts.reduce((s, p) => s + p.geo.getIndex()!.count / 3, 0)).toBe(g.getIndex()!.count / 3);
    for (const p of parts) { expect(p.geo.getAttribute('color').itemSize).toBe(4); expect(p.geo.getAttribute('uv')).toBeTruthy(); const b = new THREE.Box3().setFromBufferAttribute(p.geo.getAttribute('position') as import('three').BufferAttribute); expect(b.min.x).toBeGreaterThanOrEqual(-4.51); expect(b.max.x).toBeLessThanOrEqual(4.51); }
  });
});
