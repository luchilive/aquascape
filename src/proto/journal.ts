// Journal annoté : frise des notes du joueur et des événements du bac, avec un graphique d'un paramètre sur lequel les repères sont posés.
// Lit l'état et appelle uniquement addNote/editNote/deleteNote (src/sim/journal.ts) ; n'agit jamais sur la simulation.
import type { Game, HistPoint, Tank } from '../core/types';
import { addNote, deleteNote, editNote, feed, journalText, TAGS, type Filter, type NoteTag } from '../sim/journal';

export interface Journal { toggle(show?: boolean): void; close(): void; readonly open: boolean; refresh(): void }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const CURVES: [keyof HistPoint, string][] = [['no3', 'Nitrates'], ['no2', 'Nitrites'], ['tan', 'Ammonium'], ['ph', 'pH'], ['temp', 'Température'], ['o2', 'Oxygène'], ['po4', 'Phosphates'], ['kh', 'KH']];
const when = (ms: number) => new Date(ms).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function makeJournal(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void): Journal {
  const el = document.createElement('div'); el.className = 'pe jrn'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.jrn textarea{width:100%;min-height:58px;background:rgba(0,0,0,.35);color:#d6e4e6;border:1px solid rgba(140,180,190,.25);border-radius:10px;padding:8px 10px;font:inherit;resize:vertical}
  .jrn .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}.jrn .ev{border-left:3px solid rgba(140,180,190,.3);padding:6px 12px;margin:6px 0;font-size:13px}
  .jrn .ev.note{border-color:#d9b25c;background:rgba(217,178,92,.08)}.jrn .ev.action{border-color:#7fb3c9}.jrn .ev.warn{border-color:#e0a14a}.jrn .ev.bad{border-color:#d9604a}.jrn .ev.good{border-color:#8fbf6c}
  .jrn .ev small{opacity:.65;display:block}.jrn .ev .ctx{font-style:italic;opacity:.6}.jrn .ev button{font-size:11px;margin-left:8px}.jrn svg{width:100%;height:150px;background:rgba(0,0,0,.25);border-radius:10px}`;
  document.head.append(st);
  let filter: Filter = 'tout'; let search = ''; let curve: keyof HistPoint = 'no3'; let tag: NoteTag = 'observation'; let draft = ''; let msg = ''; let editing = '';

  function chart(t: Tank, items: ReturnType<typeof feed>): string {
    const h = t.history; if (h.length < 2) return '<div class="sub">Pas encore assez de mesures enregistrées pour tracer une courbe.</div>';
    const t0 = h[0].t, t1 = Math.max(h[h.length - 1].t, Date.now()), vs = h.map((p) => p[curve]); const lo = Math.min(...vs), hi = Math.max(...vs); const span = hi - lo || 1;
    const X = (ms: number) => 8 + ((ms - t0) / (t1 - t0 || 1)) * 784, Y = (v: number) => 120 - ((v - lo) / span) * 95;
    const line = [...h, { ...h[h.length - 1], t: t1 }].map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p[curve]).toFixed(1)}`).join(' ');
    const marks = items.filter((i) => i.t >= t0 && i.t <= t1 && (i.kind === 'note' || i.kind === 'action' || i.lvl === 'warn' || i.lvl === 'bad' || i.lvl === 'good')).map((i) => {
      const c = i.kind === 'note' ? '#d9b25c' : i.kind === 'action' ? '#7fb3c9' : i.lvl === 'bad' ? '#d9604a' : i.lvl === 'warn' ? '#e0a14a' : '#8fbf6c';
      return `<g><title>${esc(when(i.t))} — ${esc(i.text)}</title><line x1="${X(i.t)}" x2="${X(i.t)}" y1="14" y2="130" stroke="${c}" stroke-opacity=".5" stroke-dasharray="3 3"/><circle cx="${X(i.t)}" cy="12" r="5" fill="${c}"/></g>`;
    }).join('');
    return `<svg viewBox="0 0 800 150" role="img" aria-label="Courbe annotée"><path d="${line}" fill="none" stroke="#9fd0e0" stroke-width="2"/>${marks}<text x="8" y="146" fill="#d6e4e6" fill-opacity=".6" font-size="11">${esc(when(t0))}</text><text x="792" y="146" text-anchor="end" fill="#d6e4e6" fill-opacity=".6" font-size="11">${esc(when(t1))}</text><text x="8" y="136" fill="#d6e4e6" fill-opacity=".6" font-size="11">min ${lo.toFixed(2)} · max ${hi.toFixed(2)}</text></svg>`;
  }

  function render() {
    const g = getG(), t = getTank(); const items = feed(g, t, filter, search); const all = feed(g, t);
    const fl: [Filter, string][] = [['tout', 'Tout'], ['notes', 'Mes notes'], ['actions', 'Mes actions'], ['evenements', 'Événements'], ['alertes', 'Alertes']];
    el.innerHTML = `<div class="head"><div><h2>Journal</h2><div class="sub">${esc(t.name)} · ${(t.notes ?? []).length} note(s) · ${all.length - (t.notes ?? []).length} événement(s)</div></div><button class="x" id="jx">Fermer</button></div>
      <textarea id="jt" maxlength="600" placeholder="Ce que vous avez observé, fait ou voulez vérifier…">${esc(draft)}</textarea>
      <div class="row"><select id="jg">${(Object.keys(TAGS) as NoteTag[]).map((k) => `<option value="${k}"${k === tag ? ' selected' : ''}>${TAGS[k]}</option>`).join('')}</select><button class="btn" id="ja">Ajouter la note</button><span class="sub" id="jm" style="color:#e58f6e">${esc(msg)}</span></div>
      <div class="row"><label>Courbe : <select id="jc">${CURVES.map(([k, l]) => `<option value="${k}"${k === curve ? ' selected' : ''}>${l}</option>`).join('')}</select></label>${fl.map(([k, l]) => `<button class="tab${k === filter ? ' on' : ''}" data-f="${k}">${l}</button>`).join('')}<input id="js" placeholder="Rechercher" value="${esc(search)}" style="background:rgba(0,0,0,.35);color:#d6e4e6;border:1px solid rgba(140,180,190,.25);border-radius:8px;padding:4px 8px"><button class="btn" id="je">Exporter (.txt)</button></div>
      ${chart(t, all)}
      <div class="sub" style="margin:6px 0">Les repères de la courbe : ● doré = vos notes, bleu = vos actions, orange et rouge = attention et alertes, vert = réussites. Survolez-les pour lire le message.</div>
      ${items.length ? items.map((i) => {
        const ctx = i.ctx ? `<span class="ctx">vu alors : ${i.ctx.fish} poissons · ${i.ctx.wcH == null ? 'aucun changement d’eau noté' : `changement d’eau il y a ${Math.round(i.ctx.wcH)} h`}${Object.keys(i.ctx.tests).length ? ` · ${Object.keys(i.ctx.tests).length} test(s) faits` : ''}</span>` : '';
        const body = editing && editing === i.id ? `<textarea id="jed">${esc(i.text)}</textarea><button class="btn" data-sv="${i.id}">Enregistrer</button> <button class="btn" data-ce="1">Annuler</button>` : esc(i.text);
        return `<div class="ev ${i.kind === 'note' ? 'note' : i.kind === 'action' ? 'action' : i.lvl}"><small>${esc(when(i.t))} · ${i.kind === 'note' ? `Note (${TAGS[i.tag ?? 'observation']})${i.edited ? ' · modifiée' : ''}` : i.kind === 'action' ? 'Votre action' : i.lvl === 'bad' ? 'Alerte' : i.lvl === 'warn' ? 'Attention' : i.lvl === 'good' ? 'Réussite' : 'Événement'}</small>${body}${i.id && editing !== i.id ? `<button data-ed="${i.id}">modifier</button><button data-dl="${i.id}">supprimer</button>` : ''}${ctx ? `<br>${ctx}` : ''}</div>`;
      }).join('') : '<div class="sub">Rien à afficher avec ce filtre.</div>'}`;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T | null;
    q('#jx')!.onclick = () => toggle(false);
    const ta = q<HTMLTextAreaElement>('#jt')!; ta.oninput = () => { draft = ta.value; };
    q<HTMLSelectElement>('#jg')!.onchange = (e) => { tag = (e.target as HTMLSelectElement).value as NoteTag; };
    q('#ja')!.onclick = () => { const r = addNote(t, draft, tag); if (!r.ok) { msg = r.msg; render(); return; } draft = ''; msg = ''; onChange(); render(); };
    q<HTMLSelectElement>('#jc')!.onchange = (e) => { curve = (e.target as HTMLSelectElement).value as keyof HistPoint; render(); };
    q<HTMLInputElement>('#js')!.onchange = (e) => { search = (e.target as HTMLInputElement).value; render(); };
    el.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => b.onclick = () => { filter = b.dataset.f as Filter; render(); });
    q('#je')!.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([journalText(g, t)], { type: 'text/plain;charset=utf-8' })); a.download = `journal-${t.name.replace(/\W+/g, '-')}-${new Date().toISOString().slice(0, 10)}.txt`; document.body.append(a); a.click(); a.remove(); };
    el.querySelectorAll<HTMLElement>('[data-dl]').forEach((b) => b.onclick = () => { if (confirm('Supprimer cette note ?')) { deleteNote(t, b.dataset.dl!); onChange(); render(); } });
    el.querySelectorAll<HTMLElement>('[data-ed]').forEach((b) => b.onclick = () => { editing = b.dataset.ed!; render(); });
    el.querySelectorAll<HTMLElement>('[data-ce]').forEach((b) => b.onclick = () => { editing = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-sv]').forEach((b) => b.onclick = () => { if (editNote(t, b.dataset.sv!, q<HTMLTextAreaElement>('#jed')!.value)) { editing = ''; onChange(); render(); } else { msg = 'La note ne peut pas être vide.'; render(); } });
  }
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); }, refresh: () => { if (el.classList.contains('on') && !editing && document.activeElement?.tagName !== 'TEXTAREA') render(); } };
}
