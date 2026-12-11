import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank, buyFish, simulate, exportFile, importFile } from './game';
import { listFish, cancelListing, processListings, reputation, fairValue, buyerCeiling, buyerRating, quarantineDone, MAX_ACTIVE, HOUR } from './reputation';
import type { Game, Listing, Tank } from '../core/types';

const T0 = 1_800_000_000_000;
function setup() { const g = newGameEmpty({ capital: 3000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); const t = activeTank(g);
  installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); buyFish(g, t, 'angel', 6, true); t.fish.forEach((f) => { f.len = f.lenMax; f.health = 100; f.stress = 5; f.carrier = false; f.disease = null; }); return { g, t }; }
const fishOf = (t: Tank, i = 0) => t.fish[i];
const run = (g: Game, hours: number) => processListings(g, T0 + hours * HOUR);

describe('réputation du vendeur (LeBonFish)', () => {
  it('un poisson sain, annonce honnête au juste prix : vendu, argent encaissé, poisson sorti du bac, avis ≥ 4', () => {
    const { g, t } = setup(); const f = fishOf(t); const fair = fairValue(f); const m0 = g.money; const n0 = t.fish.length;
    const r = listFish(g, t, f.id, fair * 0.7, true, T0); expect(r.ok).toBe(true);
    run(g, 100); const l = g.listings![0];
    expect(l.status).toBe('vendue'); expect(g.money).toBeCloseTo(m0 + l.price, 2); expect(t.fish.length).toBe(n0 - 1);
    expect(l.rating!).toBeGreaterThanOrEqual(4); expect(reputation(g).stars).toBe(l.rating); expect(reputation(g).n).toBe(1);
  });
  it('défaut visible : l’annonce honnête garde un bon avis, l’annonce qui le cache est sanctionnée', () => {
    const { g, t } = setup(); const a = fishOf(t, 0), b = fishOf(t, 1); a.health = b.health = 50; a.carrier = b.carrier = false; a.disease = b.disease = null;
    const fa = fairValue(a), fb = fairValue(b);
    const ra = buyerRating(a, { id: 'x1', honest: true, price: fa } as Listing, fa), rb = buyerRating(b, { id: 'x1', honest: false, price: fb } as Listing, fb);
    expect(ra.stars).toBeGreaterThanOrEqual(3.5); expect(rb.stars).toBeLessThanOrEqual(2); expect(rb.note).toMatch(/cachés/);
  });
  it('portage caché : pénalisé sans quarantaine, presque pardonné après 21 jours', () => {
    const { g, t } = setup(); const f = fishOf(t); f.carrier = true; const fair = fairValue(f); const l = { id: 'y', honest: true, price: fair } as Listing;
    const sans = buyerRating(f, l, fair).stars; f.quarantineH = 21 * 24; expect(quarantineDone(f)).toBe(true); const avec = buyerRating(f, l, fair).stars;
    expect(avec).toBeGreaterThan(sans); expect(sans).toBeLessThanOrEqual(3.5);
  });
  it('trop cher : aucun acheteur, le poisson reste ; l’annonce expire sans avis', () => {
    const { g, t } = setup(); const f = fishOf(t); listFish(g, t, f.id, fairValue(f) * 3, true, T0); run(g, 100);
    expect(g.listings![0].status).toBe('expiree'); expect(t.fish.includes(f)).toBe(true); expect(reputation(g).n).toBe(0);
  });
  it('la note monte ou baisse ce que les acheteurs acceptent de payer', () => {
    const { g } = setup(); const fair = 10; g.rep = [{ t: 1, stars: 5, sp: 'guppy', note: '' }]; const hi = buyerCeiling(g, fair);
    g.rep = [{ t: 1, stars: 1.5, sp: 'guppy', note: '' }]; const lo = buyerCeiling(g, fair); expect(hi).toBeGreaterThan(lo); expect(lo).toBeGreaterThanOrEqual(7);
  });
  it('règles : une annonce par poisson, 6 au plus, retrait possible, poisson mort ou disparu = annulée', () => {
    const { g, t } = setup(); const f = fishOf(t); expect(listFish(g, t, f.id, 5, true, T0).ok).toBe(true); expect(listFish(g, t, f.id, 5, true, T0).ok).toBe(false);
    for (let i = 1; i < MAX_ACTIVE; i++) expect(listFish(g, t, fishOf(t, i).id, 5, true, T0).ok).toBe(true);
    buyFish(g, t, 'angel', 1, true); expect(listFish(g, t, fishOf(t, 6).id, 5, true, T0).ok).toBe(false);
    expect(cancelListing(g, g.listings![0].id).ok).toBe(true); expect(g.listings![0].status).toBe('annulee');
    fishOf(t, 1).state = 'dead'; run(g, 100); expect(g.listings![1].status).toBe('annulee');
    expect(listFish(g, t, 99999, 5, true, T0).ok).toBe(false); expect(listFish(g, t, fishOf(t, 2).id, 0, true, T0).ok).toBe(false);
  });
  it('les annonces se règlent aussi après une absence (simulate) et survivent à l’export/import', () => {
    const { g, t } = setup(); const f = fishOf(t); listFish(g, t, f.id, 1, true, T0);   // prix plancher : le poisson perd de la valeur pendant l'absence (bac non entretenu)
    const r = importFile(exportFile(g)); expect(r.ok && r.game.listings!.length).toBe(1);
    simulate(g, 30 * 3600, T0, false); expect(g.listings![0].status).toBe("vendue"); expect(g.rep!.length).toBe(1);
  });
});
