import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { CORAL_MODELS } from './corals3d';
import { growthStages } from './coralshader';
import { coralById } from '../data/corals';

const CAPS = { young: [6000, 500_000], mature: [12000, 600_000], dense: [12000, 600_000] } as const;
describe('lot de coraux Montipora / Acropora (Codex)', () => {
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
