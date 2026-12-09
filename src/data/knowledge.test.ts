import { describe, it, expect } from 'vitest';
import { validateKnowledge, CATALOGUE, SPECIES_META, KNOWLEDGE_VERSION } from './knowledge';
import { SPECIES } from './species';

describe('connaissances (référentiel §21)', () => {
  it('le jeu de connaissances est cohérent', () => { expect(validateKnowledge()).toEqual([]); });
  it('toute espèce jouable a une fiche, et inversement', () => {
    expect(SPECIES_META.map((m) => m.id).sort()).toEqual(SPECIES.map((s) => s.id).sort());
  });
  it('aucune fiche n’est « verified » sans source originale consultée (Master Prompt V2 §8.6)', () => {
    expect(SPECIES_META.filter((m) => m.status === 'verified')).toEqual([]);
  });
  it('le catalogue de travail n’est jamais activé ni vérifié', () => {
    expect(CATALOGUE.length).toBeGreaterThan(40);
    expect(CATALOGUE.every((c) => !c.activated && c.status === 'provisional')).toBe(true);
  });
  it('versionné', () => { expect(KNOWLEDGE_VERSION).toBe(1); });
});
