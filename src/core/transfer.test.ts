import { describe, it, expect } from 'vitest';
import { encodeTransfer, decodeTransfer } from './transfer';

describe('code de transfert', () => {
  it('aller-retour exact, accents compris', async () => {
    const j = JSON.stringify({ v: 1, name: 'Bac été — Zoé', tanks: [{ fish: Array.from({ length: 500 }, (_, i) => ({ id: i, sp: 'néon', x: i * 1.5 })) }] });
    const c = await encodeTransfer(j);
    expect(c.startsWith('AQS1:')).toBe(true);
    expect(c.length).toBeLessThan(j.length);
    expect(await decodeTransfer(c)).toBe(j);
  });
  it('tolère les retours à la ligne ajoutés par un copier-coller', async () => {
    const c = await encodeTransfer('{"tanks":[1]}');
    expect(await decodeTransfer(c.replace(/(.{20})/g, '$1\n '))).toBe('{"tanks":[1]}');
  });
  it('refuse un code tronqué, altéré ou étranger', async () => {
    const c = await encodeTransfer(JSON.stringify({ tanks: [1], pad: 'x'.repeat(2000) }));
    expect(await decodeTransfer(c.slice(0, -8))).toBeNull();
    expect(await decodeTransfer(c.replace(':', ':A'))).toBeNull();
    expect(await decodeTransfer('bonjour')).toBeNull();
    expect(await decodeTransfer('')).toBeNull();
  });
});
