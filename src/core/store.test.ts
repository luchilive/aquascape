import { describe, it, expect, beforeEach } from 'vitest';
import { writeSave, readSave, markLoaded, backups, readBackup, snapshotBeforeImport, validateGame, onConflict, BACKUP_EVERY_MS } from './store';
import { newGame } from '../sim/game';

class Mem { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } }
beforeEach(() => { (globalThis as unknown as { localStorage: Mem }).localStorage = new Mem(); onConflict(() => {}); });
const K = 'test.save';

describe('stockage protégé', () => {
  it('écrit et relit', () => { expect(writeSave(K, '{"a":1}')).toBe('ok'); expect(readSave(K)).toBe('{"a":1}'); });
  it('refuse d’écraser une révision plus récente écrite par une autre fenêtre', () => {
    let conflicts = 0; onConflict(() => { conflicts++; });
    writeSave(K, '{"v":1}'); markLoaded(K);
    // une autre fenêtre écrit : révision plus haute, autre identifiant
    localStorage.setItem(K + '.meta', JSON.stringify({ id: 'autre', rev: 99, t: Date.now() }));
    localStorage.setItem(K, '{"v":"autre fenetre"}');
    expect(writeSave(K, '{"v":"ancienne fenetre"}')).toBe('conflict');
    expect(localStorage.getItem(K)).toBe('{"v":"autre fenetre"}');
    expect(conflicts).toBe(1);
    markLoaded(K); // après rechargement, l'écriture redevient possible
    expect(writeSave(K, '{"v":"apres rechargement"}')).toBe('ok');
  });
  it('sauvegardes tournantes : au plus une par intervalle, deux emplacements', () => {
    const t0 = 1_000_000;
    writeSave(K, '{"n":1}', t0);
    writeSave(K, '{"n":2}', t0 + 1000);                       // trop tôt : pas de nouvelle copie
    expect(backups(K).length).toBe(1); expect(readBackup(K, 'bak1')).toBe('{"n":1}');
    writeSave(K, '{"n":3}', t0 + BACKUP_EVERY_MS + 5000);      // copie de {"n":2}
    writeSave(K, '{"n":4}', t0 + 2 * BACKUP_EVERY_MS + 9000);  // copie de {"n":3}, l'ancienne passe en bak2
    expect(readBackup(K, 'bak1')).toBe('{"n":3}'); expect(readBackup(K, 'bak2')).toBe('{"n":2}');
  });
  it('instantané avant import', () => { writeSave(K, '{"avant":1}'); snapshotBeforeImport(K); writeSave(K, '{"apres":1}'); expect(readBackup(K, 'preimport')).toBe('{"avant":1}'); });
});

describe('validation d’une partie', () => {
  it('accepte une partie neuve', () => { expect(validateGame(newGame('fresh', 'T'))).toBeNull(); });
  it('refuse les parties invalides ou piégées', () => {
    const g = () => JSON.parse(JSON.stringify(newGame('fresh', 'T')));
    expect(validateGame(null)).not.toBeNull();
    expect(validateGame({})).not.toBeNull();
    const a = g(); a.tanks = []; expect(validateGame(a)).not.toBeNull();
    const b = g(); b.money = 'beaucoup'; expect(validateGame(b)).not.toBeNull();
    const c = g(); c.tanks[0].water.no3 = null; expect(validateGame(c)).toMatch(/no3/);
    const d = g(); d.tanks[0].fish = new Array(6000).fill({}); expect(validateGame(d)).not.toBeNull();
    const e = g(); e.tanks[0].water.temp = Number.POSITIVE_INFINITY; expect(validateGame(JSON.parse(JSON.stringify(e)))).not.toBeNull();
  });
});
