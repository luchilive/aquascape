import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, exportFile, importFile, testWater } from './game';
import { logTo, logAct } from './step';
import { addNote, deleteNote, editNote, feed, journalText, NOTE_MAX_CHARS, NOTES_MAX } from './journal';

describe('journal annoté', () => {
  it('une note mémorise seulement ce que le joueur voit : poissons, changement d’eau, ses propres tests', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); const now = Date.now();
    t.tests = {}; let r = addNote(t, 'Les néons se tiennent près du filtre', 'observation', now);
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.note.ctx!.tests).toEqual({}); expect(r.note.ctx!.fish).toBe(t.fish.filter((f) => f.state !== 'dead').length);
    testWater(g, t, 'no3'); r = addNote(t, 'Nitrates mesurés', 'action', now + 3_600_000);
    if (r.ok) expect(Object.keys(r.note.ctx!.tests)).toEqual(['no3']);
    expect(JSON.stringify(r)).not.toMatch(/"(tan|bact|aob|nob|stress)"/);   // aucune valeur interne non mesurée
  });
  it('refuse note vide, tronque, plafonne, modifie, supprime', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g);
    expect(addNote(t, '   ').ok).toBe(false);
    const r = addNote(t, 'x'.repeat(NOTE_MAX_CHARS + 50)); expect(r.ok && r.note.text.length).toBe(NOTE_MAX_CHARS);
    if (!r.ok) return;
    expect(editNote(t, r.note.id, '  corrigé  ')).toBe(true); expect(t.notes![0].text).toBe('corrigé'); expect(t.notes![0].edited).toBe(true);
    expect(editNote(t, r.note.id, '')).toBe(false); expect(deleteNote(t, r.note.id)).toBe(true); expect(deleteNote(t, r.note.id)).toBe(false);
    t.notes = Array.from({ length: NOTES_MAX }, (_, i) => ({ id: 'n' + i, t: i, text: 'a', tag: 'observation' as const }));
    expect(addNote(t, 'une de trop')).toMatchObject({ ok: false });
  });
  it('la frise mêle notes et événements du bac, triés, avec filtres et recherche', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); g.log = []; t.notes = [];
    logTo(g, 'warn', 'Nitrites en hausse', t, 2000); logTo(g, 'info', 'Autre bac', { id: 'ailleurs' } as never, 2500); logTo(g, 'good', 'Cycle établi', t, 3000);
    addNote(t, 'J’ai changé 25 % de l’eau', 'action', 2500); addNote(t, 'Algues sur la vitre', 'observation', 4000);
    expect(feed(g, t).map((i) => i.text)).toEqual(['Algues sur la vitre', 'Cycle établi', 'J’ai changé 25 % de l’eau', 'Nitrites en hausse']);
    expect(feed(g, t, 'notes')).toHaveLength(2); expect(feed(g, t, 'evenements')).toHaveLength(2); expect(feed(g, t, 'alertes').map((i) => i.text)).toEqual(['Nitrites en hausse']);
    expect(feed(g, t, 'tout', 'ALGUES')).toHaveLength(1);
  });
  it('l’export texte est chronologique et lisible', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); g.log = []; t.notes = [];
    addNote(t, 'Première note', 'idee', 1_000_000); logTo(g, 'bad', 'Alerte test', t, 2_000_000);
    const s = journalText(g, t, 3_000_000); expect(s).toContain('Journal du bac'); expect(s.indexOf('Première note')).toBeLessThan(s.indexOf('Alerte test')); expect(s).toContain('Note (Idée)'); expect(s).toContain('Alerte');
  });
  it('les notes survivent à un export/import de la partie', () => {
    const g = buildShowTank('fresh'); const t = activeTank(g); addNote(t, 'à garder', 'question');
    const r = importFile(exportFile(g)); expect(r.ok && activeTank(r.game).notes?.map((n) => n.text)).toEqual(['à garder']);
  });
});

import { PARAMS, newGameEmpty, buyTank, buyStock, installSubstrate, addEquipment, addPlant, fillTank, waterChange, buyFish, sellFish, feedParticles } from './game';
describe('journal automatique des actions du joueur', () => {
  const build = () => { const g = newGameEmpty(); buyTank(g, { model: 'std250', name: 'Bac', waterType: 'fresh' }); return { g, t: activeTank(g) }; };
  it('chaque action réussie est inscrite, une action refusée ne l’est pas', () => {
    const { g, t } = build(); const act = () => g.log.filter((e) => e.act && e.tank === t.id).map((e) => e.msg);
    expect(waterChange(g, t, { pct: 25, conditioner: true, temp: 25, roPct: 0 }).ok).toBe(false);   // bac vide : refusé
    expect(act()).toHaveLength(0);
    installSubstrate(g, t, 'quartz', 5, 0.5); addEquipment(g, t, 'canister2000'); buyStock(g, 'conditioner');
    fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
    const m = act().join(' | '); expect(m).toMatch(/quartz/i); expect(m).toMatch(/filtre|canister/i); expect(act().length).toBeGreaterThanOrEqual(3);
  });
  it('un test d’eau, un achat et une vente de poisson sont inscrits ; les valeurs affichées sont celles que le joueur a lues', () => {
    const { g, t } = build(); installSubstrate(g, t, 'quartz', 5, 0.5); buyStock(g, 'conditioner'); buyStock(g, 'flakes'); fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
    g.inv[PARAMS.no3.reagent] = 5; const r = testWater(g, t, 'no3'); expect(r.ok).toBe(true);
    const b = buyFish(g, t, 'neon', 2, true); expect(b.ok).toBe(true);
    const txt = g.log.filter((e) => e.act).map((e) => e.msg).join(' | ');
    expect(txt).toMatch(/Test nitrates/i); expect(txt).toContain(r.v!.toFixed(0)); expect(txt).toMatch(/néon/i);
    const id = t.fish[0].id; expect(sellFish(g, t, id).ok).toBe(false); t.fish[0].bred = true; expect(sellFish(g, t, id).ok).toBe(true); expect(g.log.some((e) => e.act && /revendu/.test(e.msg))).toBe(true);
    expect(feedParticles(g, t, 'flakes', 50, 3)).toBeGreaterThan(0); expect(g.log.some((e) => e.act && /Nourrissage/.test(e.msg))).toBe(true);
  });
  it('une même action répétée en moins de 5 min est regroupée (×n) ; au-delà, nouvelle ligne', () => {
    const { g, t } = build(); installSubstrate(g, t, 'quartz', 5, 0.5);
    for (let i = 0; i < 3; i++) addPlant(g, t, 'vallisneria');
    const pl = g.log.filter((e) => e.act && /vallisneria|vallisnérie/i.test(e.msg)); expect(pl).toHaveLength(1); expect(pl[0].n).toBe(3); expect(pl[0].msg).toMatch(/×3/);
    const before = g.log.length; logAct(g, pl[0].act!, t, pl[0].t + 10 * 60_000); expect(g.log.length).toBe(before + 1);
  });
  it('les actions apparaissent dans la frise, avec leur filtre, mais pas dans les alertes', () => {
    const { g, t } = build(); installSubstrate(g, t, 'quartz', 5, 0.5);
    expect(feed(g, t, 'actions').length).toBeGreaterThan(0); expect(feed(g, t, 'actions').every((i) => i.kind === 'action')).toBe(true);
    expect(feed(g, t, 'evenements').some((i) => i.kind === 'action')).toBe(false); expect(feed(g, t, 'alertes').some((i) => i.kind === 'action')).toBe(false);
  });
});
