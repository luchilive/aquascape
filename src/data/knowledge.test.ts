import { describe, it, expect } from 'vitest';
import { validateKnowledge, CATALOGUE, SPECIES_META, KNOWLEDGE_VERSION } from './knowledge';
import { SPECIES } from './species';

describe('connaissances (référentiel §21)', () => {
  it('le jeu de connaissances est cohérent', () => { expect(validateKnowledge()).toEqual([]); });
  it('toute espèce jouable a une fiche, et inversement', () => {
    expect(SPECIES_META.map((m) => m.id).sort()).toEqual(SPECIES.map((s) => s.id).sort());
  });
  it('seuls néon et cardinal sont vérifiés (selon le référentiel)', () => {
    expect(SPECIES_META.filter((m) => m.status === 'verified').map((m) => m.id).sort()).toEqual(['cardinal', 'neon']);
  });
  it('le catalogue de travail n’est jamais activé ni vérifié', () => {
    expect(CATALOGUE.length).toBeGreaterThan(40);
    expect(CATALOGUE.every((c) => !c.activated && c.status === 'provisional')).toBe(true);
  });
  it('versionné', () => { expect(KNOWLEDGE_VERSION).toBe(1); });
});
