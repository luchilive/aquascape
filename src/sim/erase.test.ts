import { describe, it, expect, beforeEach } from 'vitest';
import { newGame, save, load, eraseSave, useSaveKey } from './game';

const store = new Map<string, string>();
beforeEach(() => { store.clear(); (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear() } as Storage;
  Object.defineProperty(globalThis.localStorage, 'length', { get: () => store.size }); });
describe('effacer la partie', () => {
  it('supprime la sauvegarde, ses copies et métadonnées ; plus aucune écriture ensuite ; load() ne retrouve rien', () => {
    useSaveKey('aquascape.test.erase'); const g = newGame('salt', 'x'); expect(save(g)).toBe(true);
    store.set('aquascape.test.erase.bak1', 'a'); store.set('aquascape.test.erase.preimport', 'b'); store.set('aquascape.test.erase.corrupt', 'c'); store.set('aquascape.autre', 'garde');
    expect(eraseSave()).toBeGreaterThanOrEqual(4); expect(save(g)).toBe(false);   // la sauvegarde de fermeture de page ne recrée rien
    expect([...store.keys()].filter((k) => k.startsWith('aquascape.test.erase'))).toEqual([]); expect(store.get('aquascape.autre')).toBe('garde'); expect(load()).toBeNull();
  });
});
