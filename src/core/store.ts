// Stockage de la partie : écriture protégée contre les fenêtres concurrentes, sauvegardes tournantes, validation.
// localStorage n'est PAS une sauvegarde externe : exporter régulièrement reste nécessaire.
export interface Meta { id: string; rev: number; t: number }
export const BACKUP_EVERY_MS = 10 * 60_000;
const winId = Math.random().toString(36).slice(2, 10);
const rev = new Map<string, number>();       // dernière révision lue ou écrite par cette fenêtre, par clé
let conflictHandler: ((key: string) => void) | null = null;
export const onConflict = (f: (key: string) => void) => { conflictHandler = f; };

function readMeta(key: string): Meta | null { try { return JSON.parse(localStorage.getItem(key + '.meta') ?? 'null'); } catch { return null; } }

/** À appeler après une lecture : cette fenêtre repart de la révision actuellement stockée. */
export function markLoaded(key: string) { rev.set(key, readMeta(key)?.rev ?? 0); }

/** Écrit la partie, sauf si une autre fenêtre a écrit une révision plus récente depuis notre dernière lecture/écriture. */
export function writeSave(key: string, json: string, now = Date.now()): 'ok' | 'conflict' | 'error' {
  try {
    const meta = readMeta(key); const mine = rev.get(key) ?? 0;
    if (meta && meta.id !== winId && meta.rev > mine) { conflictHandler?.(key); return 'conflict'; }
    const cur = localStorage.getItem(key);
    if (cur && cur !== json && now - (Number(localStorage.getItem(key + '.bakT')) || 0) > BACKUP_EVERY_MS) {
      const b1 = localStorage.getItem(key + '.bak1'); if (b1) localStorage.setItem(key + '.bak2', b1);
      localStorage.setItem(key + '.bak1', cur); localStorage.setItem(key + '.bakT', String(now));
    }
    localStorage.setItem(key, json);
    const next = Math.max(meta?.rev ?? 0, mine) + 1; rev.set(key, next);
    localStorage.setItem(key + '.meta', JSON.stringify({ id: winId, rev: next, t: now } satisfies Meta));
    return 'ok';
  } catch { return 'error'; }
}
export const readSave = (key: string) => { const r = localStorage.getItem(key); markLoaded(key); return r; };
export const backups = (key: string): { slot: 'bak1' | 'bak2' | 'preimport'; bytes: number }[] =>
  (['bak1', 'bak2', 'preimport'] as const).flatMap((s) => { const v = localStorage.getItem(`${key}.${s}`); return v ? [{ slot: s, bytes: v.length }] : []; });
export const readBackup = (key: string, slot: 'bak1' | 'bak2' | 'preimport') => localStorage.getItem(`${key}.${slot}`);
/** Copie la partie actuelle avant un import, pour pouvoir revenir en arrière. */
export function snapshotBeforeImport(key: string) { const cur = localStorage.getItem(key); if (cur) localStorage.setItem(key + '.preimport', cur); }

const finite = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
/** Contrôle structurel d'une partie avant tout remplacement. Retourne un message d'erreur, ou null si valide. */
export function validateGame(g: unknown): string | null {
  const o = g as Record<string, unknown>;
  if (!o || typeof o !== 'object') return 'pas un objet';
  if (!Array.isArray(o.tanks) || o.tanks.length > 64) return 'aquariums absents ou trop nombreux';
  // Sans aquarium : valide seulement pour une partie « de zéro » qui n'a encore rien dépensé (sinon les bacs ont disparu : sauvegarde corrompue).
  if (o.tanks.length === 0 && (o.emptyStart !== true || (o.ledger as { spent?: number } | undefined)?.spent !== 0 || !o.ledger || typeof o.ledger !== 'object' || !Array.isArray(o.log) || !o.inv || typeof o.inv !== 'object' || !o.settings)) return 'aquariums absents';
  if (!finite(o.money) || !finite(o.lastSeen) || !finite(o.created)) return 'argent ou dates invalides';
  for (const t of o.tanks as Record<string, unknown>[]) {
    const w = t?.water as Record<string, unknown> | undefined;
    if (!w) return 'eau manquante';
    for (const k of ['temp', 'alk', 'ca', 'mg', 'sal', 'o2', 'co2', 'tan', 'no2', 'no3', 'po4', 'L']) if (!finite(w[k])) return `valeur d’eau invalide : ${k}`;
    if (!Array.isArray(t.fish) || t.fish.length > 5000 || !Array.isArray(t.items) || t.items.length > 5000 || (t.corals !== undefined && (!Array.isArray(t.corals) || t.corals.length > 2000))) return 'listes invalides';
  }
  return null;
}
