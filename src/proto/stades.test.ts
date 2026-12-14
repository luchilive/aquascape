import { describe, it, expect } from 'vitest';
import { stadeOf, fryFamily, JUV_FRAC } from './stades';
import { SPECIES } from '../data/species';
import { GLB_FILES } from './glbfish';

const fish = (sp: string, len: number, ageH: number, lenMax: number) => ({ sp, len, ageH, lenMax });
describe('stades visibles', () => {
  it('chaque poisson a une silhouette de juvénile dont le modèle existe dans GLB_FILES', () => {
    for (const s of SPECIES) if (!s.invert) expect(GLB_FILES['fry_' + fryFamily(s.id)], s.id).toBeTruthy();
  });
  it('la loche n’a pas la silhouette du poisson-chat (observation de Codex)', () => {
    expect(fryFamily('pangio')).toBe('goby_blenny'); expect(fryFamily('cory')).toBe('catfish'); expect(fryFamily('guppy')).toBe('livebearer');
  });
  it('larve à sac vitellin chez une espèce qui pond, juste après l’éclosion', () => {
    expect(stadeOf(fish('neon', 0.25, 5, 3.5), 'neon').stage).toBe('larva');
    expect(stadeOf(fish('neon', 0.25, 5, 3.5), 'neon').key).toBe('larva_yolksac_s');
    expect(stadeOf(fish('neon', 0.5, 80, 3.5), 'neon').key).toBe('larva_yolksac_l');
  });
  it('un vivipare naît sans sac vitellin : juvénile directement', () => {
    expect(stadeOf(fish('guppy', 0.8, 0, 5), 'guppy-m').key).toBe('fry_livebearer');
  });
  it('juvénile puis adulte au seuil de fraction de longueur', () => {
    expect(stadeOf(fish('angel', 2, 800, 12), 'angel').key).toBe('fry_cichlid');
    expect(stadeOf(fish('angel', JUV_FRAC * 12 + 0.1, 900, 12), 'angel').key).toBe('angel');
  });
  it('un invertébré garde son modèle adulte (développement direct)', () => {
    expect(stadeOf(fish('neocaridina', 0.4, 2, 3), 'neocaridina').stage).toBe('adult');
  });
});
