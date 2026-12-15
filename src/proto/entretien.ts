// Entretien courant du bac (direction E, même gabarit que les autres panneaux) : siphon, vitres, dépouilles, tailles, appoint, changement d'eau, retrait des Aiptasia.
// Aucune nouvelle règle : chaque bouton appelle la même fonction du moteur que l'interface classique (src/ui/care.ts).
import type { Game, Tank } from '../core/types';
import { CONSUMABLES } from '../data/equipment';
import { cleanGlass, dose, removeAiptasia, removeFlatworms, removeSnails, repairLeak, removeDead, siphon, topUp, trimPlants, waterChange } from '../sim/game';
import { fmt } from '../core/util';
import { speciesById } from '../data/species';
import { OUTILS, OUTIL_GESTE } from '../data/outils';
import type { Thumbs } from './thumbs';

export interface Entretien { toggle(show?: boolean): void; close(): void; readonly open: boolean }
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));

export function makeEntretien(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void, thumbs?: Thumbs): Entretien {
  const el = document.createElement('div'); el.className = 'pe ent'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.ent .ac{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:6px 0 14px}.ent .a{text-align:left;font:inherit;color:#d6e4e6;background:rgba(11,26,32,.5);border:1px solid rgba(140,180,190,.24);border-radius:16px;padding:12px 16px;cursor:pointer}
.ent .a:hover:not(:disabled){background:rgba(127,183,176,.14);border-color:rgba(127,183,176,.5)}.ent .a:disabled{opacity:.45;cursor:default}.ent .a b{display:block;font-style:italic;font-weight:400;font-size:16px;color:#e6f0f1}.ent .a small{font-size:12px;color:#9fb8bd}
.ent .wc{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:6px 0}.ent .to .th{width:84px;height:auto;float:right;margin:-4px -6px 0 8px;opacity:.95}.ent .vt{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin:10px 0}.ent .vi{display:flex;flex-direction:column;align-items:center;text-align:center;font-size:12px}.ent .vi b{font-weight:400;font-style:italic;color:#e6f0f1}.ent .vi small{color:#7f9ca2}.ent .vi .th{width:100%;max-width:120px;height:auto}.ent select{font:inherit;color:#e6f0f1;background:rgba(11,26,32,.55);border:1px solid rgba(140,180,190,.3);border-radius:999px;padding:6px 14px}.ent .dz{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(140,180,190,.12);font-size:13.5px}.ent .dz span{flex:1}.ent .dz small{color:#7f9ca2;font-family:ui-monospace,Menlo,monospace}.ent .dz .btn{padding:3px 14px}.ent summary{cursor:pointer;font-style:italic;font-size:17px;color:#e6f0f1;margin:14px 0 4px}.ent summary small{font-family:ui-monospace,Menlo,monospace;font-style:normal;font-size:11.5px;color:#7f9ca2}.ent h3{font-weight:400;font-style:italic;color:#e6f0f1;margin:14px 0 4px}`;
  document.head.append(st);
  let msg = ''; let pct = 25; let cond = true; let dzOpen = false;   // la section des dosages est repliée par défaut (le panneau reste court)
  function render() {
    const g = getG(), t = getTank(); const dead = t.fish.filter((f) => f.state === 'dead').length; const algae = Math.max(t.bio.algaeG, t.bio.diatom ?? 0);
    const snl = (t.bio.snails ?? 0) >= 0.05, flt = (t.bio.flat ?? 0) >= 0.05;
    const aip = (t.bio.aiptasia ?? 0) >= 0.05;   // visible seulement une fois découvertes (même seuil que le message du journal)
    const L = t.water.L * pct / 100;
    const dosable = CONSUMABLES.filter((c) => ['conditioner', 'khup', 'ghup', 'phdown', 'caup', 'fert', 'nh4', 'bact', 'med_ich', 'med_bact'].includes(c.id) && (!c.water || c.water === 'both' || c.water === t.waterType));
    const hasInv = t.fish.some((f) => f.state !== 'dead' && speciesById(f.sp).invert);
    const A = (id: string, label: string, sub: string, dis = false) => `<button class="a" id="${id}"${dis ? ' disabled' : ''}>${thumbs && OUTIL_GESTE[id] ? `<span class="to">${thumbs.html('tool', OUTIL_GESTE[id])}</span>` : ''}<b>${label}</b><small>${esc(sub)}</small></button>`;
    el.innerHTML = `<div class="head"><div><h2>Entretien</h2><div class="sub">${esc(t.name)} · gestes courants</div></div><button class="x" id="ex">Fermer</button></div>
      <div class="ac">${A('esi', 'Siphonner le fond', `${fmt(t.bio.detS / 1000, 1)} g de détritus`, !t.filled)}${A('egl', 'Nettoyer les vitres', algae > 0.2 ? 'Dépôts visibles' : 'Plutôt propres', !t.filled)}
        ${A('ede', 'Retirer les dépouilles', dead ? `${dead} à retirer` : 'Aucune', !dead)}${A('etr', 'Tailler les plantes', 'Boutures revendues', !t.items.some((i) => i.kind === 'plant'))}
        ${A('eto', 'Compléter le niveau', 'Eau osmosée (évaporation)', !t.filled)}${t.leak ? A('ele', 'Réparer la fuite du joint', (g.inv.silicone ?? 0) > 0 ? `Silicone en stock : ${g.inv.silicone}` : 'Il faut du silicone aquarium', (g.inv.silicone ?? 0) < 1) : ''}${snl ? A('esn', 'Retirer des escargots', 'À la main : retire environ 70 %') : ''}${flt ? A('efl', 'Aspirer les vers plats', 'À la pipette : retire environ 60 %') : ''}${aip ? A('eai', 'Retirer les petites anémones indésirables', 'Une à une : retire environ 70 %') : ''}</div>
      <h3>Changement d’eau</h3>
      <div class="wc"><label>Volume renouvelé : <select id="ep">${[10, 25, 40, 50].map((p) => `<option value="${p}"${p === pct ? ' selected' : ''}>${p} %</option>`).join('')}</select></label>
        ${t.waterType === 'fresh' ? `<label><input type="checkbox" id="ec"${cond ? ' checked' : ''}> conditionneur</label>` : ''}
        <button class="btn" id="ew"${t.filled ? '' : ' disabled'}>Effectuer (${fmt(L, 0)} L)</button></div>
      <div class="sub">L’eau neuve est amenée à la température du bac. ${t.waterType === 'salt' ? `Eau de mer préparée en stock : ${fmt(g.stock.saltL, 0)} L.` : 'Pensez au conditionneur pour l’eau du robinet.'}</div>
      <details id="edz"${dzOpen ? ' open' : ''}><summary>Dosages et traitements <small>(${dosable.filter((c) => (g.inv[c.id] ?? 0) > 0).length} en stock)</small></summary>
      ${dosable.map((c) => `<div class="dz"><span><b>${esc(c.fr)}</b> <small>stock ${g.inv[c.id] ?? 0}</small></span>${[1, 3].map((n) => `<button class="btn" data-dz="${c.id}" data-n="${n}"${!t.filled || (g.inv[c.id] ?? 0) < n ? ' disabled' : ''}>+${n}</button>`).join('')}</div>`).join('')}
      ${hasInv && dosable.some((c) => c.id.startsWith('med_')) ? '<div class="sub">Les traitements sont dangereux pour les invertébrés (crevettes, escargots, bernards-l’ermite) : un bac de soin est préférable.</div>' : ''}</details>
      ${thumbs ? `<details id="eto2"><summary>Matériel d’entretien <small>(${OUTILS.length} outils)</small></summary><div class="vt">${OUTILS.map((o) => `<div class="vi">${thumbs.html('tool', o.id)}<b>${o.fr}</b><small>${o.sub}</small></div>`).join('')}</div></details>` : ''}
      <div class="sub" style="color:#d6e4e6">${esc(msg)}</div>`;
    const dtl = el.querySelector('#edz') as HTMLDetailsElement | null; if (dtl) dtl.ontoggle = () => { dzOpen = dtl.open; };
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T | null;
    const say = (r: { ok: boolean; msg: string }) => { msg = r.msg; if (r.ok) onChange(); render(); };
    q('#ex')!.onclick = () => toggle(false);
    const bind = (id: string, fn: () => { ok: boolean; msg: string }) => { const b = q(id); if (b) b.onclick = () => say(fn()); };
    bind('#esi', () => siphon(g, t)); bind('#egl', () => cleanGlass(g, t)); bind('#ede', () => removeDead(g, t)); bind('#etr', () => trimPlants(g, t)); bind('#eto', () => topUp(g, t)); bind('#eai', () => removeAiptasia(g, t)); bind('#ele', () => repairLeak(g, t)); bind('#esn', () => removeSnails(g, t)); bind('#efl', () => removeFlatworms(g, t));
    for (const b of Array.from(el.querySelectorAll('button[data-dz]')) as HTMLButtonElement[]) b.onclick = () => say(dose(g, t, b.dataset.dz!, +b.dataset.n!));
    (q('#ep') as HTMLSelectElement).onchange = (e) => { pct = +(e.target as HTMLSelectElement).value; render(); };
    const c = q('#ec') as HTMLInputElement | null; if (c) c.onchange = () => { cond = c.checked; };
    bind('#ew', () => waterChange(g, t, { pct, conditioner: cond && t.waterType === 'fresh', temp: Math.round(t.water.temp * 2) / 2, roPct: 0 }));
  }
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); } };
}
