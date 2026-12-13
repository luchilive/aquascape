// Panneau « Missions » à gauche : lancement (partir de zéro), puis quotidiennes, hebdomadaires et mensuelles. Replie/déplie ; tout vient de src/sim/quetes.ts.
import type { Game, Tank } from '../core/types';
import { barHtml, gaugeHtml } from '../core/gauge';
import { level, levelOf, LEVELS } from '../sim/game';
import { objectifs, reclamer } from './objectifs';
import { SERIE_EUR_PAR_XP, LANCEMENT_EUR, LANCEMENT_ETAPE_EUR, lancement, PER_LABEL, periodOf, questsOf, serieInfo, tickLancement, tickQuetes, type Per } from '../sim/quetes';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const CSS = `#quetes{left:18px;top:62px;width:290px;max-height:calc(100vh - 180px);overflow:auto;font-family:Georgia,"Iowan Old Style",serif;padding:8px 10px}
#quetes .qh{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;color:#e9e1c9;font-size:14px;font-style:italic;background:none;border:0;width:100%;padding:4px 2px;font-family:inherit}
#quetes .qh small{font-style:normal;font-size:11px;color:#9fc3c6;font-family:system-ui,sans-serif}#quetes .qh i{font-style:normal;color:#9fe3df;transition:transform .2s}#quetes.open .qh i{transform:rotate(90deg)}
#quetes .qb{display:none;margin-top:6px}#quetes.open .qb{display:block}
#quetes .qs{border-top:1px solid rgba(160,230,230,.12);padding:6px 0}#quetes .qs>button{display:flex;justify-content:space-between;width:100%;background:none;border:0;color:#9fb8bd;font:italic 13px Georgia,serif;cursor:pointer;padding:3px 0}
#quetes .qs>button small{font:11px system-ui,sans-serif;color:#9fc3c6;font-style:normal}
#quetes .qm{margin:6px 0 8px;font:12px system-ui,sans-serif;color:#cfe3e3}#quetes .qm.ok{opacity:.55}#quetes .qm b{font-weight:500}#quetes .qm .why{font-size:11px;color:#8fb3b3;margin-top:2px}
#quetes .qm button{margin-top:4px;font:11px system-ui,sans-serif;color:#10201f;background:#7fb7b0;border:0;border-radius:999px;padding:3px 10px;cursor:pointer}
#quetes .tg{margin:3px 0}#quetes .tgl{font-size:10.5px}`;

export function makeQuetes(getG: () => Game, getTank: () => Tank, host: HTMLElement, go: (where: string) => void, onChange: () => void) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.className = 'panel'; el.id = 'quetes'; host.append(el);
  let open = false; try { open = localStorage.getItem('aquascape.proto.quetes') === '1'; } catch { /* ignoré */ }
  const secOpen = new Set<string>(['lancement', 'd']); let last = '';
  const GO: Record<string, string> = { sol: 'atl', mat: 'atl', eau: 'atl', cons: 'net', boutique: 'shop', internet: 'net' };
  function render() {
    const g = getG(), t = getTank(), now = Date.now();
    const lan = g.settings.assist === false ? [] : lancement(g, t); const lanDone = lan.filter((s) => s.fait).length; const lanReq = lan.filter((s) => !s.optionnel).every((s) => s.fait);
    const pers = (['d', 'w', 'm'] as Per[]).map((p) => ({ p, qs: questsOf(g, t, p, now) }));
    const tot = pers[0].qs.length, fait = pers[0].qs.filter((q) => q.fait).length;
    const lv = level(g), lo = LEVELS[lv - 1] ?? 0, hi = LEVELS[lv] ?? lo; const pct = hi > lo ? Math.min(100, (g.xp - lo) / (hi - lo) * 100) : 100; void levelOf;
    const obj = objectifs(g, t); const objOk = obj.filter((m) => m.v >= m.goal).length;
    let h = `<button class="qh" data-q="tog"><span>Missions</span><small>${lan.length && !lanReq ? `lancement ${lanDone}/${lan.length}` : tot ? `aujourd’hui ${fait}/${tot}` : ''}</small><i>▸</i></button><div class="qb">${barHtml(`Niveau ${lv}`, pct / 100, hi > lo ? `${Math.round(g.xp)} / ${hi} XP` : `${Math.round(g.xp)} XP · max`, '')}`;
    { const si = serieInfo(g, now); if (si.n > 0 || si.best > 0) {
        const lib = si.etat === 'faite' ? 'aujourd’hui : fait ✓' : si.etat === 'a-poursuivre' ? 'à poursuivre aujourd’hui' : si.etat === 'joker' ? 'un joker couvrira les jours manqués' : si.etat === 'rompue' ? 'rompue — on recommence sans pression' : '';
        h += `<div class="qm"><b>Série : ${si.n} jour${si.n > 1 ? 's' : ''}</b> <small>${lib} · record ${si.best} · jokers ${'●'.repeat(si.jokers)}${'○'.repeat(Math.max(0, 2 - si.jokers))}</small>${si.prochain ? `<div class="why">Prochain palier dans ${si.prochain.jours} jour${si.prochain.jours > 1 ? 's' : ''} : +${si.prochain.xp} XP et +${si.prochain.xp * SERIE_EUR_PAR_XP} €. Un jour de repos est pardonné par un joker (+1 joker tous les 7 jours de série).</div>` : ''}</div>`;
      } }
    if (lan.length) {
      const o = secOpen.has('lancement'); h += `<div class="qs"><button data-q="lancement"><span>Lancement</span><small>${lanReq ? 'terminé ✓' : `${lanDone}/${lan.length}`}</small></button>`;
      if (o) h += `<div class="why">Chaque étape rapporte ${LANCEMENT_ETAPE_EUR} €, et la mission complète ${LANCEMENT_EUR} € de plus.</div>` + barHtml('Départ de zéro', lanDone / lan.length, `${lanDone} sur ${lan.length}`, lanReq ? 'done' : '') + lan.map((s) => `<div class="qm${s.fait ? ' ok' : ''}"><b>${s.fait ? '✓ ' : ''}${esc(s.titre)}${s.optionnel && !s.fait ? ' <small>(facultatif)</small>' : !s.optionnel ? ` <small>+${LANCEMENT_ETAPE_EUR} €</small>` : ''}</b>${s.fait ? '' : `<div class="why">${esc(s.pourquoi)}</div>${GO[s.ou] ? `<button data-go="${GO[s.ou]}">Ouvrir</button>` : ''}`}</div>`).join('');
      h += '</div>';
    }
    for (const { p, qs } of pers) {
      const o = secOpen.has(p); const f = qs.filter((q) => q.fait).length; const per = periodOf(p, now);
      h += `<div class="qs"><button data-q="${p}"><span>${PER_LABEL[p]}</span><small>${qs.length ? `${f}/${qs.length}` : '—'}</small></button>`;
      if (o) h += qs.length ? gaugeHtml(p === 'd' ? 'Fin de la journée' : p === 'w' ? 'Fin de la semaine' : 'Fin du mois', per.start, per.end) + qs.map((q) => `<div class="qm${q.fait ? ' ok' : ''}"><b>${q.fait ? '✓ ' : ''}${esc(q.titre)}</b> <small>+${q.xp} XP · +${q.eur} €</small>${barHtml('', q.val / q.cible, `${q.val} / ${q.cible}`, q.fait ? 'done' : '')}<div class="why">${esc(q.pourquoi)}</div></div>`).join('') : '<div class="qm"><div class="why">Remplissez le bac pour débloquer les missions.</div></div>';
      h += '</div>';
    }
    { const o = secOpen.has('obj'); h += `<div class="qs"><button data-q="obj"><span>Objectifs</span><small>${objOk}/${obj.length}</small></button>`;
      if (o) h += obj.map((m) => { const ok = m.v >= m.goal; const got = g.ach.includes('m:' + m.id); return `<div class="qm${got ? ' ok' : ''}"><b>${ok ? '✓ ' : ''}${m.t}</b> <small>${m.xp} XP · ${m.eur} €</small>${barHtml('', Math.min(1, m.v / m.goal), m.goal === 1 ? (ok ? 'accompli' : 'en cours') : `${Math.min(m.v, m.goal)} / ${m.goal}${m.unit ?? ''}`, ok ? 'done' : '')}<div class="why">${m.d}</div>${got ? '<div class="why">réclamé</div>' : ok ? `<button data-claim="${m.id}">Réclamer</button>` : ''}</div>`; }).join('');
      h += '</div>'; }
    h += '<div class="qm"><div class="why">Les missions se lisent dans vos gestes réels. Missions périodiques : de l’XP seulement ; objectifs : XP et petit bonus. Cibles et XP : paramètres de conception.</div></div></div>';
    if (h === last) return; last = h; el.classList.toggle('open', open); el.innerHTML = h;
    el.querySelectorAll<HTMLElement>('[data-q]').forEach((b) => b.onclick = () => { const k = b.dataset.q!; if (k === 'tog') { open = !open; try { localStorage.setItem('aquascape.proto.quetes', open ? '1' : '0'); } catch { /* ignoré */ } } else if (secOpen.has(k)) secOpen.delete(k); else secOpen.add(k); last = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-claim]').forEach((b) => b.onclick = () => { const m = objectifs(getG(), getTank()).find((x) => x.id === b.dataset.claim); if (m && reclamer(getG(), m)) { onChange(); last = ''; render(); } });
    el.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go!));
  }
  const toggle = (show?: boolean) => { open = show ?? !open; try { localStorage.setItem('aquascape.proto.quetes', open ? '1' : '0'); } catch { /* ignoré */ } last = ''; render(); };
  return { toggle, get open() { return open; }, update() { const g = getG(); const r = tickQuetes(g); const l = lancement(g, getTank()).length ? tickLancement(g, getTank()) : false; if (r.length || l) onChange(); render(); }, render };
}
