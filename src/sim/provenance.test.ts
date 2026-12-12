import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, buyFish } from './game';
import { SUPPLIERS, supplierById } from './commerce';

describe('provenance sanitaire par fournisseur (paramètre de conception)', () => {
  it('les spécialistes isolés vendent moins de porteurs que le généraliste ; FishLand = référence', () => {
    expect(supplierById('fishland').carrier).toBe(1);
    expect(supplierById('reefland').carrier).toBeLessThan(1);
    for (const s of SUPPLIERS) if (s.carrier != null) expect(s.health).toBeTruthy();
    const count = (mul: number) => {
      let x = 99; const real = Math.random; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; let n = 0;
      try { const g = buildShowTank('fresh'); const t = activeTank(g); g.money = 1e9;
        for (let k = 0; k < 400; k++) { t.fish = []; buyFish(g, t, 'neon', 5, true, true, { carrierMul: mul }); n += t.fish.filter((f) => f.carrier).length; } }
      finally { Math.random = real; }
      return n;
    };
    const ref = count(1), iso = count(0.6);
    expect(ref).toBeGreaterThan(100); expect(iso).toBeLessThan(ref * 0.8); expect(iso).toBeGreaterThan(ref * 0.4);
  });
});
