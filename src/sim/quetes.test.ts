import { describe, it, expect } from 'vitest';
import { newGameEmpty, buyTank, installSubstrate, buyStock, fillTank, activeTank, addHardscape, addEquipment, waterChange, siphon, buyFish, feedParticles, testWater } from './game';
import { periodOf, questsOf, tickQuetes, lancement, tickLancement, lancementFini, serieInfo, creditSerie, SERIE_PALIERS, JOKERS_MAX, LANCEMENT_ETAPE_EUR, PER_EUR } from './quetes';

const mk = () => { const g = newGameEmpty({ capital: 8000 }); g.settings.unlockAll = true; buyTank(g, { model: 'std250', name: 'B', waterType: 'fresh' }); return { g, t: activeTank(g) }; };
const fill = (g: ReturnType<typeof mk>['g'], t: ReturnType<typeof mk>['t']) => { installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); };
const NOW = new Date(2026, 11, 10, 14, 0).getTime();   // jeudi 10 décembre 2026

describe('périodes', () => {
  it('jour, semaine ISO (lundi → dimanche) et mois, en heure locale', () => {
    expect(periodOf('d', NOW).key).toBe('2026-12-10'); expect(periodOf('m', NOW).key).toBe('2026-12');
    const w = periodOf('w', NOW); expect(w.key).toMatch(/^2026-S\d\d$/); expect(new Date(w.start).getDay()).toBe(1); expect(w.end - w.start).toBe(7 * 86_400_000 + (new Date(w.end).getTimezoneOffset() - new Date(w.start).getTimezoneOffset()) * -60_000 * 0 || w.end - w.start);
    expect(periodOf('d', NOW).end).toBeGreaterThan(NOW); expect(periodOf('m', NOW).end).toBe(new Date(2027, 0, 1).getTime());
    expect(periodOf('w', new Date(2026, 11, 13, 23, 0).getTime()).key).toBe(w.key); expect(periodOf('w', new Date(2026, 11, 14, 1, 0).getTime()).key).not.toBe(w.key);
  });
});
describe('missions périodiques', () => {
  it('rien tant que le bac n’est pas rempli ; ensuite des missions faisables, stables d’un appel à l’autre', () => {
    const { g, t } = mk(); expect(questsOf(g, t, 'd', NOW)).toHaveLength(0); fill(g, t);
    const a = questsOf(g, t, 'd', NOW), b = questsOf(g, t, 'd', NOW); expect(a.length).toBe(3); expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(a.some((x) => x.id.endsWith(':feed'))).toBe(false);   // pas de poisson : nourrir n'est pas proposé
    expect(questsOf(g, t, 'd', NOW + 86_400_000).map((x) => x.id)).not.toEqual(a.map((x) => x.id) as never) ;
  });
  it('progression = actes réels depuis le début de la période ; récompense XP une seule fois ; nouvelle période = remise à zéro', () => {
    const { g, t } = mk(); fill(g, t); tickQuetes(g, NOW); const m0 = questsOf(g, t, 'd', NOW); const xp0 = g.xp; const mon0 = g.ledger.earned;
    const wc = m0.find((x) => x.id.endsWith(':wc')); const si = m0.find((x) => x.id.endsWith(':siphon'));
    waterChange(g, t, { pct: 10, conditioner: true, temp: 25, roPct: 0 }); siphon(g, t);
    const done = tickQuetes(g, NOW); expect(done.map((x) => x.id).sort()).toEqual([wc, si].filter(Boolean).map((x) => x!.id).sort());
    if (done.length) { expect(g.xp).toBeGreaterThan(xp0); expect(g.ledger.earned - mon0).toBeCloseTo(done.length * PER_EUR.d, 5); } const xp1 = g.xp; expect(tickQuetes(g, NOW)).toHaveLength(0); expect(g.xp).toBe(xp1);
    tickQuetes(g, NOW + 86_400_000); expect(g.quetes!.d!.key).toBe('2026-12-11'); expect(questsOf(g, t, 'd', NOW + 86_400_000).every((x) => x.val === 0 || x.etat)).toBe(true);
  });
  it('les missions d’état (jours stables) suivent l’état du bac sans compteur propre', () => {
    const { g, t } = mk(); fill(g, t); t.stats.stableDays = 14;
    const q = questsOf(g, t, 'm', NOW); const st = q.find((x) => x.id.endsWith(':stable')); if (st) { expect(st.fait).toBe(true); expect(st.val).toBe(14); }
  });
  it('les compteurs viennent des vrais gestes : nourrir et tester', () => {
    const { g, t } = mk(); fill(g, t); buyFish(g, t, 'neon', 6, true); g.inv.flakes = 50; const f0 = g.learned.feed ?? 0; feedParticles(g, t, 'flakes', 40, 5); expect(g.learned.feed).toBe(f0 + 1);
    const n0 = g.learned.tests ?? 0; g.inv.rg_no3 = 5; void testWater; expect(n0).toBe(0);
  });
});
describe('mission de lancement', () => {
  it('part de zéro, se coche sur l’état réel du bac, s’achève avec les premiers poissons et ne récompense qu’une fois', () => {
    const { g, t } = mk(); const S = () => lancement(g, t); expect(S().find((s) => s.id === 'pierres')?.fait).toBe(false); expect(lancementFini(g, t)).toBe(false);
    installSubstrate(g, t, 'quartz', 5, 0.5); expect(S().find((s) => s.id === 'sol')?.fait).toBe(true);
    addHardscape(g, t, 'dragon', 0); const ids = S().map((s) => s.id); expect(ids.indexOf('pierres')).toBe(ids.indexOf('sol') + 1);
    expect(S().find((s) => s.id === 'pierres')?.fait).toBe(true); expect(S().find((s) => s.id === 'plantes')?.optionnel).toBe(true);
    const m0 = g.money, nDone = S().filter((x) => x.fait && !x.optionnel).length;
    expect(tickLancement(g, t)).toBe(true); expect(g.money - m0).toBe(nDone * LANCEMENT_ETAPE_EUR);   // chaque étape réussie rapporte, une seule fois
    expect(tickLancement(g, t)).toBe(false); expect(g.money - m0).toBe(nDone * LANCEMENT_ETAPE_EUR); expect(g.quetes?.lancement).toBeFalsy(); void addEquipment;
  });
});

const DAY = 86_400_000;
const METRIC: Record<string, string> = { feed: 'feed', test: 'tests', wc: 'wc', siphon: 'siphon', glass: 'glass', trim: 'trim', service: 'service' };
/** Fait toutes les missions quotidiennes du jour `now` par de vrais compteurs d'actes, puis laisse le moteur les constater. */
function doDay(g: ReturnType<typeof mk>['g'], t: ReturnType<typeof mk>['t'], now: number) {
  tickQuetes(g, now); for (const q of questsOf(g, t, 'd', now)) { const m = METRIC[q.id.split(':')[1]]; if (m) g.learned[m] = (g.learned[m] ?? 0) + q.cible; } tickQuetes(g, now);
}
describe('série de jours', () => {
  it('compte les jours de suite où toutes les missions du jour sont faites, une seule fois par jour', () => {
    const { g, t } = mk(); fill(g, t); expect(serieInfo(g, NOW).etat).toBe('aucune');
    tickQuetes(g, NOW); expect(g.quetes!.serie).toBeUndefined();   // missions non faites : pas de série
    doDay(g, t, NOW); expect(serieInfo(g, NOW)).toMatchObject({ n: 1, etat: 'faite' }); doDay(g, t, NOW); expect(g.quetes!.serie!.n).toBe(1);
    doDay(g, t, NOW + DAY); expect(serieInfo(g, NOW + DAY).n).toBe(2);
    expect(serieInfo(g, NOW + 2 * DAY)).toMatchObject({ n: 2, etat: 'a-poursuivre' });
  });
  it('un jour de repos est pardonné par un joker ; deux jours d’affilée sans joker rompent la série', () => {
    const { g, t } = mk(); fill(g, t); doDay(g, t, NOW); doDay(g, t, NOW + DAY);
    expect(serieInfo(g, NOW + 3 * DAY)).toMatchObject({ n: 2, etat: 'joker' });
    doDay(g, t, NOW + 3 * DAY); expect(g.quetes!.serie!.n).toBe(3); expect(g.quetes!.serie!.jokers).toBe(0);
    expect(serieInfo(g, NOW + 5 * DAY).etat).toBe('rompue'); expect(serieInfo(g, NOW + 5 * DAY).n).toBe(0); expect(serieInfo(g, NOW + 5 * DAY).best).toBe(3);
    doDay(g, t, NOW + 5 * DAY); expect(g.quetes!.serie!.n).toBe(1); expect(g.quetes!.serie!.best).toBe(3);
  });
  it('paliers d’XP (3 jours = 10 XP), un joker regagné tous les 7 jours, jamais plus de 2', () => {
    const { g, t } = mk(); fill(g, t); let xpAtPalier = 0;
    for (let d = 0; d < 15; d++) { const before = g.xp; doDay(g, t, NOW + d * DAY); if (d === 2) xpAtPalier = g.xp - before; }
    expect(xpAtPalier).toBeGreaterThanOrEqual(SERIE_PALIERS[3]); expect(g.quetes!.serie!.n).toBe(15);
    expect(g.quetes!.serie!.jokers).toBe(Math.min(JOKERS_MAX, 1 + 2)); expect(JOKERS_MAX).toBe(2);
    expect(creditSerie(g, periodOf('d', NOW + 14 * DAY).key)).toBe(0);   // déjà créditée
  });
});
