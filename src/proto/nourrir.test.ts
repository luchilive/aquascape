import { describe, expect, it } from 'vitest';
import { dose } from './nourrir';
import { FOODS } from '../data/equipment';

describe('nourrissage 3D : dose', () => {
  it('reste bornée et croît avec le nombre de poissons', () => {
    const flakes = FOODS.find((f) => f.id === 'flakes')!, wafer = FOODS.find((f) => f.id === 'wafer')!;
    expect(dose(flakes, 1)).toBe(4); expect(dose(flakes, 20)).toBe(20); expect(dose(flakes, 500)).toBe(40);
    expect(dose(wafer, 1)).toBe(2); expect(dose(wafer, 500)).toBe(12);
    expect(dose(flakes, 30)).toBeGreaterThan(dose(flakes, 10));
  });
});
