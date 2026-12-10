// Journal annoté du bac : notes du joueur + événements du moteur sur une même frise.
// Principe (décision 18) : une note ne mémorise que ce que le joueur pouvait observer — population visible, dernier changement d'eau, tests QU'IL a faits.
// Jamais de valeur interne non mesurée. Aucune règle de jeu ici : le journal n'agit pas sur la simulation.
import type { Game, JournalNote, LogEntry, Tank } from '../core/types';
import { uid } from '../core/util';

export const NOTE_MAX_CHARS = 600;
export const NOTES_MAX = 500;
export const TAGS = { observation: 'Observation', action: 'Action', question: 'Question', idee: 'Idée' } as const;
export type NoteTag = keyof typeof TAGS;

/** Ce que le joueur voit : poissons vivants, ancienneté du dernier changement d'eau, résultats de ses propres tests. */
export function observable(t: Tank, now: number): NonNullable<JournalNote['ctx']> {
  const tests: Record<string, { v: number; ageH: number }> = {};
  for (const [k, v] of Object.entries(t.tests ?? {})) tests[k] = { v: v.v, ageH: Math.max(0, (now - v.t) / 3_600_000) };
  return { fish: t.fish.filter((f) => f.state !== 'dead').length, wcH: t.lastWC ? Math.max(0, (now - t.lastWC) / 3_600_000) : null, filled: !!t.filled, tests };
}

export function addNote(t: Tank, text: string, tag: NoteTag = 'observation', now = Date.now()): { ok: true; note: JournalNote } | { ok: false; msg: string } {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return { ok: false, msg: 'La note est vide.' };
  if (!(tag in TAGS)) return { ok: false, msg: 'Type de note inconnu.' };
  t.notes = t.notes ?? [];
  if (t.notes.length >= NOTES_MAX) return { ok: false, msg: `Journal plein (${NOTES_MAX} notes) : supprimez-en ou exportez-le.` };
  const note: JournalNote = { id: uid('n'), t: now, text: clean.slice(0, NOTE_MAX_CHARS), tag, ctx: observable(t, now) };
  t.notes.push(note); return { ok: true, note };
}
export function editNote(t: Tank, id: string, text: string): boolean {
  const n = t.notes?.find((x) => x.id === id); const clean = text.replace(/\s+/g, ' ').trim(); if (!n || !clean) return false;
  n.text = clean.slice(0, NOTE_MAX_CHARS); n.edited = true; return true;
}
export function deleteNote(t: Tank, id: string): boolean { const i = t.notes?.findIndex((x) => x.id === id) ?? -1; if (i < 0) return false; t.notes!.splice(i, 1); return true; }

export interface FeedItem { t: number; kind: 'note' | 'event' | 'action'; lvl: LogEntry['lvl'] | 'note'; text: string; tag?: NoteTag; id?: string; ctx?: JournalNote['ctx']; edited?: boolean }
export type Filter = 'tout' | 'notes' | 'actions' | 'evenements' | 'alertes';

/** Frise du bac, la plus récente d'abord. Événements de ce bac et événements généraux (sans bac). */
export function feed(g: Game, t: Tank, filter: Filter = 'tout', search = ''): FeedItem[] {
  const items: FeedItem[] = [];
  for (const n of t.notes ?? []) items.push({ t: n.t, kind: 'note', lvl: 'note', text: n.text, tag: n.tag, id: n.id, ctx: n.ctx, edited: n.edited });
  for (const e of g.log) if (!e.tank || e.tank === t.id) items.push({ t: e.t, kind: e.act ? 'action' : 'event', lvl: e.lvl, text: e.msg });
  const q = search.trim().toLowerCase();
  return items.filter((i) => (filter === 'tout' || (filter === 'notes' && i.kind === 'note') || (filter === 'actions' && i.kind === 'action') || (filter === 'evenements' && i.kind === 'event') || (filter === 'alertes' && i.kind === 'event' && (i.lvl === 'warn' || i.lvl === 'bad'))) && (!q || i.text.toLowerCase().includes(q))).sort((a, b) => b.t - a.t);
}

const fmtDate = (ms: number) => new Date(ms).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
/** Export texte du journal (lisible, à archiver ou partager). */
export function journalText(g: Game, t: Tank, now = Date.now()): string {
  const lines = [`Journal du bac « ${t.name} » — exporté le ${fmtDate(now)}`, ''];
  for (const i of [...feed(g, t)].reverse()) {
    const head = `${fmtDate(i.t)} · ${i.kind === 'note' ? `Note (${TAGS[i.tag ?? 'observation']})` : i.kind === 'action' ? 'Action' : i.lvl === 'bad' ? 'Alerte' : i.lvl === 'warn' ? 'Attention' : i.lvl === 'good' ? 'Réussite' : 'Événement'}`;
    lines.push(`${head}${i.edited ? ' · modifiée' : ''}`, `  ${i.text}`);
    if (i.ctx) lines.push(`  (vu à ce moment : ${i.ctx.fish} poissons, ${i.ctx.wcH == null ? 'aucun changement d’eau noté' : `dernier changement d’eau il y a ${Math.round(i.ctx.wcH)} h`}${Object.keys(i.ctx.tests).length ? `, ${Object.keys(i.ctx.tests).length} test(s) faits` : ''})`);
  }
  return lines.join('\n');
}
