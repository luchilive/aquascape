import { describe, it, expect } from 'vitest';
import { lampColor } from './lamp';
import { lampLevel } from './step';
import { EQUIPMENT } from '../data/equipment';
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
describe('lampe haut de gamme', () => {
  it('la couleur change avec l’heure : ambrée à l’aube, froide à midi, bleue la nuit, continue autour de minuit', () => {
    const r = (h: string) => parseInt(h.slice(1, 3), 16), b = (h: string) => parseInt(h.slice(5, 7), 16);
    expect(r(lampColor(6.5))).toBeGreaterThan(b(lampColor(6.5)));       // aube : chaud
    expect(b(lampColor(13))).toBeGreaterThanOrEqual(r(lampColor(13)));  // midi : froid
    expect(b(lampColor(2))).toBeGreaterThan(r(lampColor(2)));           // nuit : bleu
    expect(lum(lampColor(13))).toBeGreaterThan(lum(lampColor(2)));
    expect(lampColor(0)).toBe(lampColor(24)); expect(lampColor(23.99)).toBe(lampColor(-0.01 + 24));
    expect(lampColor(9, true)).not.toBe(lampColor(9, false));
  });
  it('rampes plus longues pour la rampe haut de gamme, le catalogue contient les deux familles', () => {
    expect(lampLevel(8, 20, 7.0, 1.5)).toBeGreaterThan(lampLevel(8, 20, 7.0, 0.66));
    const l = EQUIPMENT.filter((e) => e.kind === 'light'); expect(l.some((e) => e.smart)).toBe(true); expect(l.some((e) => !e.smart)).toBe(true);
    expect(l.filter((e) => e.smart).every((e) => e.price > Math.max(...l.filter((x) => !x.smart && x.water === e.water).map((x) => x.price)))).toBe(true);
  });
  it('réglages du joueur : la courbe suit la photopériode choisie et la teinte décale la couleur', () => {
    expect(lampColor(10, false, 0, 8, 20)).toBe(lampColor(10));
    expect(lampColor(10, false, 0, 10, 22)).toBe(lampColor(8));          // allumage décalé de 2 h : l'« aube » se déplace d'autant
    expect(lampColor(22, false, 0, 10, 22)).toBe(lampColor(20));
    const r = (h: string) => parseInt(h.slice(1, 3), 16), b = (h: string) => parseInt(h.slice(5, 7), 16);
    expect(r(lampColor(13, false, -1)) - b(lampColor(13, false, -1))).toBeGreaterThan(r(lampColor(13)) - b(lampColor(13)));
    expect(b(lampColor(13, false, 1)) - r(lampColor(13, false, 1))).toBeGreaterThan(b(lampColor(13)) - r(lampColor(13)));
  });
  it('la durée de rampe réglée change le niveau juste avant l’allumage', () => {
    expect(lampLevel(8, 20, 6.5, 3)).toBeGreaterThan(lampLevel(8, 20, 6.5, 0.5));
  });
});
