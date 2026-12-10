// Jauge de temps : une barre qui se remplit en temps réel entre un début et une fin (horloge murale, comme les livraisons, le SAV, le mélange d'eau de mer).
// Un seul minuteur global met à jour toutes les jauges présentes dans la page (aucun état propre : début et fin sont lus dans l'élément).
const CSS = `.tg{position:relative;height:9px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden;margin:4px 0;min-width:70px}
.tg>i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#3fb6b0,#7fe0c8);border-radius:5px;transition:width .9s linear}
.tg.done>i{background:#8fbf7a}.tg.wait>i{background:linear-gradient(90deg,#c99a4a,#f0c878)}
.tgl{font-size:11px;opacity:.8;display:flex;justify-content:space-between;gap:8px}`;
let started = false;
const fmtLeft = (ms: number) => ms <= 0 ? 'terminé' : ms < 60_000 ? `${Math.ceil(ms / 1000)} s` : ms < 3_600_000 ? `${Math.ceil(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(1)} h`;
export function tickGauges(root: ParentNode = document, now = Date.now()) {
  root.querySelectorAll<HTMLElement>('.tg[data-s]').forEach((el) => {
    const s = +el.dataset.s!, e = +el.dataset.e!, p = e > s ? Math.min(1, Math.max(0, (now - s) / (e - s))) : 1;
    (el.firstElementChild as HTMLElement).style.width = `${(p * 100).toFixed(1)}%`; el.classList.toggle('done', p >= 1);
    const l = el.nextElementSibling as HTMLElement | null; if (l?.classList.contains('tgl')) { const r = l.querySelector('.tgr'); if (r) r.textContent = p >= 1 ? 'terminé' : `reste ${fmtLeft(e - now)}`; }
  });
}
function start() {
  if (started || typeof document === 'undefined') return; started = true;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  setInterval(() => tickGauges(), 1000);
}
/** HTML d'une jauge (barre + légende « libellé … reste X »). `startMs`/`endMs` : horloge murale. */
export function gaugeHtml(label: string, startMs: number, endMs: number, cls = ''): string {
  start();
  const now = Date.now(), p = endMs > startMs ? Math.min(1, Math.max(0, (now - startMs) / (endMs - startMs))) : 1;
  return `<div class="tg ${cls}" data-s="${startMs}" data-e="${endMs}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"><i style="width:${(p * 100).toFixed(1)}%"></i></div><div class="tgl"><span>${label}</span><span class="tgr">${p >= 1 ? 'terminé' : `reste ${fmtLeft(endMs - now)}`}</span></div>`;
}
export function gaugeEl(label: string, startMs: number, endMs: number, cls = ''): HTMLElement {
  const w = document.createElement('div'); w.innerHTML = gaugeHtml(label, startMs, endMs, cls); return w;
}
/** Jauge statique pour une durée en temps de SIMULATION (pas d'horloge murale) : réaffichée par le panneau qui l'emploie. `p` de 0 à 1. */
export function barHtml(label: string, p: number, right: string, cls = ''): string {
  start(); p = Math.min(1, Math.max(0, p));
  return `<div class="tg ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"><i style="width:${(p * 100).toFixed(1)}%;transition:none"></i></div><div class="tgl"><span>${label}</span><span>${right}</span></div>`;
}
