import { describe, it, expect } from 'vitest';
import { buildShowTank } from './preset';
import { activeTank, exportFile, importFile, testWater } from './game';
import { logTo } from './step';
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
