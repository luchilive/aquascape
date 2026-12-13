import { describe, it, expect, beforeEach } from 'vitest';
import { writeSave, markLoaded } from './store';

// Mémoire locale factice (hors navigateur)
const mem = new Map<string, string>();
beforeEach(() => { mem.clear(); (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); }, key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; }, clear: () => mem.clear() } as Storage; });

describe('nouvelle partie après un rechargement', () => {
  it('la première sauvegarde est refusée (conflit) tant qu’on n’a pas repris la révision stockée, puis acceptée', () => {
    // une partie existante écrite par une autre fenêtre (identifiant différent, révision 5)
    mem.set('k', '{"a":1}'); mem.set('k.meta', JSON.stringify({ id: 'autre', rev: 5, t: 1 }));
    expect(writeSave('k', '{"a":2}')).toBe('conflict');
    markLoaded('k');   // ce que fait boot() quand le joueur confirme le remplacement
    expect(writeSave('k', '{"a":2}')).toBe('ok');
  });
});
