import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { INCIDENTS } from './incidents';
describe('registre des incidents (référentiel §19)', () => {
  it('identifiants uniques et champs obligatoires remplis', () => {
    expect(new Set(INCIDENTS.map((i) => i.id)).size).toBe(INCIDENTS.length);
    for (const i of INCIDENTS) for (const k of ['nom', 'cause', 'signes', 'gravite', 'diagnostic', 'traitements', 'prevention'] as const) expect(i[k].length, `${i.id}.${k}`).toBeGreaterThan(2);
  });
  it('honnêteté : rien n’est présenté comme sourcé ou validé, toute fréquence est étiquetée', () => {
    for (const i of INCIDENTS) { expect(i.verification).toBe('non validé'); expect(i.confiance).toBe('faible'); expect(i.sources).toEqual([]); expect(['conception', 'ND']).toContain(i.frequence.type); expect(i.implementation.limites.length).toBeGreaterThan(5); }
  });
  it('les fichiers de code cités existent', () => { for (const i of INCIDENTS) for (const f of i.implementation.code) expect(existsSync(f), `${i.id} → ${f}`).toBe(true); });
});
