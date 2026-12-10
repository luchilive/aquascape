import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { exportFile, importFile, migrate, newGameEmpty, SAVE_REV, activeTank } from './game';
import type { Game } from '../core/types';

const legacy = (): Record<string, unknown> => {   // partie telle qu'écrite avant les révisions 2 et 3 : pas de rev, pas de meds, champs récents absents
  const g = JSON.parse(JSON.stringify(buildShowTank('fresh'))) as Record<string, unknown> & { tanks: { bio: Record<string, unknown>; fish: { sp: string; len: number; lenMax: number }[] }[] };
  delete g.rev; delete g.stock; delete g.learned; delete g.seen; delete g.ach; delete g.settings;
  const b = g.tanks[0].bio; delete b.meds; b.med = 0.6; b.medKind = 'med_ich';
  return g;
};

describe('fichier d’export et migrations', () => {
  it('aller-retour : une partie exportée puis importée est identique', () => {
    const g = buildShowTank('fresh'); const r = importFile(exportFile(g));
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.migrated).toBe(false);
    expect(JSON.parse(JSON.stringify(r.game.tanks[0].water))).toEqual(JSON.parse(JSON.stringify(g.tanks[0].water)));
    expect(r.game.tanks[0].fish.length).toBe(g.tanks[0].fish.length); expect(r.game.money).toBe(g.money);
  });
  it('une partie sans aquarium (départ de zéro) s’exporte et se réimporte', () => {
    const r = importFile(exportFile(newGameEmpty())); expect(r.ok).toBe(true);
  });
  it('une ancienne partie (sans rev) est migrée : concentration unique → substances, champs par défaut, discus recalé', () => {
    const r = importFile(JSON.stringify(legacy())); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.fromRev).toBe(1); expect(r.migrated).toBe(true); expect(r.game.rev).toBe(SAVE_REV);
    const b = activeTank(r.game).bio; expect(b.meds).toEqual({ med_ich: 0.6 }); expect(b.med).toBeCloseTo(0.6, 6); expect(b.medKind).toBe('med_ich');
    expect(r.game.stock).toBeDefined(); expect(r.game.settings.volume).toBe(0.5); expect(Array.isArray(r.game.log)).toBe(true);
  });
  it('la migration est idempotente', () => {
    const g = migrate(JSON.parse(JSON.stringify(legacy())) as Game); const a = JSON.stringify(g); migrate(g); expect(JSON.stringify(g)).toBe(a);
  });
  it('refuse un fichier tronqué, étranger, modifié ou trop récent — avec un message clair', () => {
    const f = exportFile(buildShowTank('fresh'));
    expect(importFile(f.slice(0, f.length - 40))).toMatchObject({ ok: false, error: expect.stringContaining('JSON') });
    expect(importFile('{"app":"autre","game":{}}')).toMatchObject({ ok: false, error: expect.stringContaining('ne vient pas') });
    const o = JSON.parse(f); o.game.money = 9_999_999; expect(importFile(JSON.stringify(o))).toMatchObject({ ok: false, error: expect.stringContaining('contrôle') });
    const fut = JSON.parse(f); fut.game.rev = SAVE_REV + 1; fut.checksum = ''; const futRaw = importFile(JSON.stringify({ ...fut.game }));
    expect(futRaw).toMatchObject({ ok: false, error: expect.stringContaining('plus récente') });
    expect(importFile('[]')).toMatchObject({ ok: false });
    expect(importFile('{"tanks":"x"}')).toMatchObject({ ok: false, error: expect.stringContaining('invalide') });
  });
  it('un refus ne touche à rien : importFile ne modifie pas son entrée', () => {
    const raw = JSON.stringify(legacy()); const before = raw; importFile(raw); expect(raw).toBe(before);
  });
});
