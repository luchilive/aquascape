import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { newGameEmpty, CAPITAL_STANDARD, activeTank, activeTankOpt, buyTank, buyStock, installSubstrate, addEquipment, addPlant, addHardscape, fillTank, buyFish, simulate, exportSave, importSave, feedAbstract, dose, waterChange } from './game';
import { setTimeScale } from '../core/types';
import { validateGame } from '../core/store';
import type { Game } from '../core/types';

const DAY = 86400;
const realRandom = Math.random;
beforeEach(() => { let x = 20261210; Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; setTimeScale('real'); });
afterEach(() => { Math.random = realRandom; setTimeScale('fast'); });

describe('nouvelle partie de zéro', () => {
  it('capital standard 4 000 €, configurable et borné ; ni bac, ni matériel, ni stock', () => {
    const g = newGameEmpty();
    expect(g.money).toBe(CAPITAL_STANDARD); expect(CAPITAL_STANDARD).toBe(4000);
    expect(g.tanks).toHaveLength(0); expect(Object.keys(g.inv)).toHaveLength(0);
    expect(newGameEmpty({ capital: 2500 }).money).toBe(2500);
    expect(newGameEmpty({ capital: -5 }).money).toBe(0);
    expect(newGameEmpty({ capital: 1e12 }).money).toBe(1_000_000);
    expect(newGameEmpty({ capital: NaN }).money).toBe(4000);
    expect(activeTankOpt(g)).toBeUndefined(); expect(() => activeTank(g)).toThrow(/Aucun aquarium/);
  });
  it('sans aquarium : le temps passe sans erreur, sans revenu passif, la sauvegarde reste valide et relisible', () => {
    const g = newGameEmpty(); const r = simulate(g, 30 * DAY, Date.now(), false);
    expect(r.income).toBe(0); expect(g.money).toBe(4000);
    expect(validateGame(JSON.parse(exportSave(g)))).toBeNull();
    const back = importSave(exportSave(g)); expect(back).not.toBeNull(); expect(back!.money).toBe(4000); expect(back!.tanks).toHaveLength(0);
  });
  it('partie de zéro : aucun revenu passif, même avec un bac actif ; une ancienne partie garde le sien', () => {
    const g = newGameEmpty(); buyTank(g, { model: 'std120', name: 'B', waterType: 'fresh' }); const m0 = g.money; const r = simulate(g, 10 * DAY, Date.now(), false);
    expect(r.income).toBe(0); expect(g.money).toBeLessThanOrEqual(m0);   // seule l'électricité coûte
    const old = newGameEmpty(); old.settings.passiveIncome = undefined; buyTank(old, { model: 'std120', name: 'B', waterType: 'fresh' }); expect(simulate(old, 10 * DAY, Date.now(), false).income).toBeGreaterThan(0);
  });
  it('une sauvegarde sans bac et sans structure reste rejetée (protection contre la corruption)', () => {
    expect(validateGame({ tanks: [], money: 1, lastSeen: 1, created: 1 })).not.toBeNull();
    const played = JSON.parse(exportSave(newGameEmpty())); played.ledger.spent = 190; expect(validateGame(played)).not.toBeNull();   // a acheté un bac puis tous ont disparu
    const noFlag = JSON.parse(exportSave(newGameEmpty())); delete noFlag.emptyStart; expect(validateGame(noFlag)).not.toBeNull();
    expect(validateGame({ money: 1, lastSeen: 1, created: 1 })).not.toBeNull();
  });
  it('partie libre : tout le catalogue est accessible, seul le budget limite ; refus clair si trop cher', () => {
    const g = newGameEmpty({ capital: 1000 });
    const r = buyTank(g, { model: 'std1000', name: 'Trop grand', waterType: 'fresh' }); expect(r.ok).toBe(false); expect(r.msg).toMatch(/Il manque/);
    expect(g.tanks).toHaveLength(0); expect(g.money).toBe(1000);
    const g2 = newGameEmpty({ unlockAll: false }); expect(buyTank(g2, { model: 'std250', name: 'x', waterType: 'fresh' }).ok).toBe(false);
  });
  it('construction pas à pas dans les 4 000 € : bac, sol, matériel, décor, eau, cyclage, poissons', () => {
    const g = newGameEmpty(); const log: string[] = [];
    const step = (label: string, r: { ok: boolean; msg: string }) => { log.push(`${label}: ${r.ok ? 'ok' : 'REFUS ' + r.msg}`); expect(r.ok, label + ' ' + r.msg).toBe(true); };
    step('bac 250 L', buyTank(g, { model: 'std250', name: 'Mon bac', waterType: 'fresh' })); const t = activeTank(g);
    step('sable', installSubstrate(g, t, 'quartz', 5, 0.5));
    for (const e of ['canister2000', 'heater300', 'led_fresh100']) step(e, addEquipment(g, t, e));
    step('roche', addHardscape(g, t, 'dragon', 1)); for (let i = 0; i < 4; i++) step('plante', addPlant(g, t, 'vallisneria'));
    for (const c of ['conditioner', 'bact', 'nh4', 'rg_nh', 'rg_no2', 'rg_no3', 'rg_ph', 'rg_kh']) step(c, buyStock(g, c)); step('flocons', buyStock(g, 'flakes'));
    step('remplissage', fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }));
    expect(g.money).toBeGreaterThan(0); expect(g.money).toBeLessThan(4000);
    console.log('budget restant après installation :', g.money.toFixed(0), '€\n' + log.join('\n'));
  });
});

describe('conséquences réelles, sans autopilote ni protection artificielle (temps réel 1:1)', () => {
  function build(): Game {
    const g = newGameEmpty(); buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); const t = activeTank(g);
    installSubstrate(g, t, 'quartz', 5, 0.5); for (const e of ['canister2000', 'heater300', 'led_fresh100']) addEquipment(g, t, e);
    for (let i = 0; i < 3; i++) addPlant(g, t, 'vallisneria'); buyStock(g, 'conditioner'); buyStock(g, 'flakes'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 }); return g;
  }
  /** Joueur scripté : nourrit chaque jour, ne change jamais l'eau ; le moteur fait le reste. */
  /** `feed` = nombre de poissons nourris : ~10 mg de flocons chacun, donnés par le joueur présent (le temps ensuite s'écoule hors ligne). */
  const day = (g: Game, t0: number, feed: number) => { const t = activeTank(g); if (feed) feedAbstract(t, 'flakes', feed * 10); return simulate(g, DAY, t0, false); };
  const causes = (g: Game) => { const c: Record<string, number> = {}; for (const e of g.log) { const m = /mort.* : (.+?)\.?$/.exec(e.msg); if (m) c[m[1]] = (c[m[1]] ?? 0) + 1; } return c; };

  it('poissons introduits dans un bac NON cyclé, nourris chaque jour, jamais de changement d’eau', () => {
    const g = build(); const t = activeTank(g); buyFish(g, t, 'neon', 12, true);
    const rows: string[] = []; let t0 = Date.now();
    for (let d = 1; d <= 28; d++) { day(g, t0, 12); t0 += DAY * 1000; if (d % 4 === 0) rows.push(`j${d}: TAN ${t.water.tan.toFixed(2)} NO2 ${t.water.no2.toFixed(2)} NO3 ${t.water.no3.toFixed(1)} vivants ${t.fish.filter((f) => f.state !== 'dead').length}/${t.fish.length}`); }
    console.log('NON CYCLÉ (12 néons, 1:1)\n' + rows.join('\n') + '\nCauses :', JSON.stringify(causes(g)));
    // Caractérisation (pas de seuil inventé) : l'eau du robinet (pH ~7,9) est hors de la plage du néon (5,5-7,5) : stress chronique mesurable.
    expect(Object.keys(causes(g)).length).toBeGreaterThan(0);
    expect(Number.isFinite(t.water.tan) && Number.isFinite(t.water.no2)).toBe(true);
  });
  it('bac cyclé et peuplé, puis 15 jours d’absence totale (pas de distributeur, aucun soin)', () => {
    const g = build(); const t = activeTank(g); let t0 = Date.now();
    // cyclage sans poisson : source d’ammoniaque + bactéries, suivi quotidien
    buyStock(g, 'bact'); buyStock(g, 'nh4'); dose(g, t, 'bact', 2); dose(g, t, 'nh4', 3);
    const cyc: string[] = [];
    for (let d = 1; d <= 42 && !t.stats.cycled; d++) { if (d % 3 === 1 && (g.inv.nh4 ?? 0) > 0) dose(g, t, 'nh4', 1); day(g, t0, 0); t0 += DAY * 1000; if (d % 6 === 0) cyc.push(`j${d}: TAN ${t.water.tan.toFixed(2)} NO2 ${t.water.no2.toFixed(2)} NO3 ${t.water.no3.toFixed(1)}`); }
    console.log('CYCLAGE sans poisson (1:1)\n' + cyc.join('\n') + '\ncyclé :', t.stats.cycled);
    buyFish(g, t, 'neon', 8, true); for (let d = 1; d <= 14; d++) { day(g, t0, 8); t0 += DAY * 1000; if (d % 7 === 0) waterChange(g, t, { pct: 25, conditioner: true, temp: t.water.temp, roPct: 0 }); }
    const vivBefore = t.fish.filter((f) => f.state !== 'dead').length; const w0 = { ...t.water };
    simulate(g, 15 * DAY, t0, false);
    const vivAfter = t.fish.filter((f) => f.state !== 'dead').length;
    console.log(`AVANT absence : ${vivBefore} vivants, NO3 ${w0.no3.toFixed(1)}, algues vitres ${t.bio.algaeG.toFixed(2)}\nAPRÈS 15 j sans soin : ${vivAfter} vivants (sur ${t.fish.length}), TAN ${t.water.tan.toFixed(2)} NO2 ${t.water.no2.toFixed(2)} NO3 ${t.water.no3.toFixed(1)} O2 ${t.water.o2.toFixed(1)} T ${t.water.temp.toFixed(1)} niveau ${t.water.L.toFixed(0)} L, algues ${t.bio.algaeG.toFixed(2)}, eau verte ${t.bio.algaeW.toFixed(2)}\nCauses :`, JSON.stringify(causes(g)));
    // Aucun distributeur ni soin : sans nourriture, les poissons ne peuvent pas survivre 15 j + leur réserve ; la cause doit être nommée, pas inventée.
    expect(vivAfter).toBeLessThan(vivBefore); expect(Object.keys(causes(g)).length).toBeGreaterThan(0);
    expect(Number.isFinite(t.water.no3)).toBe(true);
  }, 120_000);
});

describe('cause de mort', () => {
  it('attribue la mort à la source qui a infligé le plus de dégâts, pas à un épisode isolé', async () => {
    const { buildShowTank } = await import('./preset');
    const { simulate } = await import('./game');
    const g = buildShowTank('fresh'); const t = g.tanks[0];
    // Un poisson cumule beaucoup de stress chronique puis subit un bref manque d'oxygène : la cause doit rester le stress.
    const f = t.fish.find((x) => x.state !== 'dead')!;
    f.dmgBy = { 'stress chronique (pH)': 40, asphyxie: 1 };
    f.stress = 95; f.health = 0.5; t.water.o2 = 1.0;
    simulate(g, 600, Date.now(), false);
    const dead = t.fish.filter((x) => x.state === 'dead' && x.cause);
    for (const d of dead) if (d.id === f.id) expect(d.cause).toMatch(/^stress chronique/);
  }, 30_000);
});
