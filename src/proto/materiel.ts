// Panneau « Matériel » (dock à gauche) : tout l'équipement du bac avec usure et efficacité réelles, état du brassage (suffisant ou non, que rajouter),
// et déplacement / orientation / puissance des pompes (le moteur ne dessine pas encore le matériel en 3D : on le règle ici). Aucune règle nouvelle : tout vient de sim/materiel.ts et sim/game.ts.
import type { Game, Tank } from '../core/types';
import { barHtml } from '../core/gauge';
import { moveItem, rotateItem, toggleEquip, serviceEquip, repairEquip, removeItem } from '../sim/game';
import { PLANTS, hardById } from '../data/materials';
import { markDirty, derive } from '../sim/tank';
import { brassageDe, lignesMateriel, type LigneMateriel } from '../sim/materiel';
import { couvertureBrassage } from '../sim/carte';
import { optimiserBrassage, type Placement } from '../sim/placement';
import { fmt } from '../core/util';
import type { Carte3D } from './carte3d';
import type { CarteMode } from '../sim/carte';

export interface Materiel { toggle(show?: boolean): void; close(): void; readonly open: boolean; refresh(): void; select(uid: string | null): void }
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
const ETAT: Record<string, string> = { marche: 'en marche', arret: 'arrêté', panne: 'EN PANNE', coupure: 'sans courant' };

export function makeMateriel(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void, carte?: Carte3D, onInset?: (right: number, bottom: number) => void, onSelect?: (uid: string | null) => void): Materiel {
  const el = document.createElement('div'); el.className = 'pe mat'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.mat .br{border:1px solid #3d5862;padding:10px 12px;margin:6px 0 14px}.mat .br.ok{border-color:#5f9e74}.mat .br.bad{border-color:#c0603c}.mat .br.warn{border-color:#c9a23c}
.mat .br h3{margin:0 0 4px}.mat .kv{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:#9db6ba;margin:4px 0}.mat .kv b{color:#e6f0f1}
.mat .eq{border:1px solid #3d5862;padding:9px 11px;margin:8px 0}.mat .eq .t{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.mat .eq .t b{font-size:13px;color:#e6f0f1}
.mat .eq .s{font-size:11px;color:#9db6ba}.mat .eq .s.panne{color:#e07a5a}.mat .eq .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}
.mat .eq label{font-size:11px;color:#9db6ba;display:flex;gap:6px;align-items:center}.mat input[type=range]{width:120px}.mat .btn{font:inherit;font-size:11px;padding:4px 9px;background:transparent;color:#d6e4e6;border:1px solid #3d5862;cursor:pointer}.mat .btn:hover{background:#26404a}.mat .btn:disabled{opacity:.4;cursor:default}
.mat .hint{font-size:11px;color:#7f9ca2;margin-top:4px}
.mat .cm{border:1px solid #3d5862;padding:10px 12px;margin:6px 0 14px}.mat .cm .modes{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.mat .cm .btn.on{background:#2a4a52;border-color:#7fb7bd;color:#fff}
.mat .cm .lg{display:flex;gap:8px;align-items:center;font-size:12px;color:#d6e4e6;margin:3px 0}.mat .cm .lg i{width:14px;height:14px;border-radius:3px;flex:none}.mat .cm .lg i.vert{background:#4caf6a}.mat .cm .lg i.jaune{background:#e8be3c}.mat .cm .lg i.rouge{background:#d64e46}
html body .pe.mat{width:min(400px,40vw);min-width:330px;padding:12px 14px}
html body .pe.mat h2{font-size:17px}html body .pe.mat .head{gap:10px}
.mat .covz{position:sticky;top:-12px;z-index:3;margin:8px 0 10px;padding:8px 10px;border:1px solid #4f7e86;background:rgba(18,32,38,.96)}
.mat .covt{font-size:13px;color:#d6e4e6}.mat .covt b{font-size:20px;color:#e6f0f1}.mat .covbar{height:8px;border-radius:4px;background:#2b3f46;margin:6px 0;overflow:hidden}.mat .covbar i{display:block;height:100%;background:linear-gradient(90deg,#d64e46,#e8be3c,#4caf6a)}
.mat .eq.sel{border-color:#7fe0d0;box-shadow:0 0 0 1px #7fe0d0}.mat .drag{font-size:12px;color:#9fd8cf;margin:2px 0 6px}
html body .pe.mat.min{top:0;bottom:auto;max-height:none;overflow:visible}html body .pe.mat.min .body,html body .pe.mat.min .tabs,html body .pe.mat.min .sub{display:none}
@media (max-width:759px){html body .pe.mat{left:0;right:0;top:auto;bottom:0;width:auto;min-width:0;max-height:46vh}html body .pe.mat.min{top:auto;bottom:0}}`;
  document.head.append(st);
  let msg = ''; let tab: 'mat' | 'decor' = 'mat'; let compact = false; let sel: string | null = null; let undo: Placement | null = null;

  function ligneHtml(l: LigneMateriel, D: ReturnType<typeof derive>): string {
    const u = l.item.uid; const bad = l.etat === 'panne' || l.efficacite < 50 || l.usure > 80; const warn = l.efficacite < 80 || l.usure > 60;
    const cls = bad ? 'bad' : warn ? 'wait' : '';
    let ctl = `<button class="btn" data-onoff="${u}">${l.st.on ? 'Arrêter' : 'Mettre en marche'}</button>`;
    if (l.etat === 'panne') ctl += `<button class="btn" data-fix="${u}">Réparer</button>`; else ctl += `<button class="btn" data-svc="${u}">Entretenir</button>`;
    if (l.def.kind === 'pump') ctl += `<label>Puissance <input type="range" min="20" max="100" step="5" value="${Math.round((l.st.power ?? 1) * 100)}" data-pw="${u}"><span data-pwv="${u}">${Math.round((l.st.power ?? 1) * 100)} %</span></label>`;
    let place = '';
    if (l.deplacable) {
      const wall = l.def.place === 'wall';
      place = `<div class="row"><label>Position <input type="range" min="0" max="${Math.round(D.innerL)}" step="1" value="${Math.round(l.item.x)}" data-mx="${u}"><span>${Math.round(l.item.x)} cm</span></label>`
        + (wall ? `<label>Hauteur <input type="range" min="5" max="${Math.round(D.innerH - 4)}" step="1" value="${Math.round(l.item.y)}" data-my="${u}"><span>${Math.round(l.item.y)} cm</span></label>` : '')
        + `<label>Orientation <button class="btn" data-rot="${u}" data-d="-15">⟲</button><span>${Math.round(l.item.rot)}°</span><button class="btn" data-rot="${u}" data-d="15">⟳</button></label></div>`;
    }
    return `<div class="eq${sel === u ? ' sel' : ''}" data-uid="${u}"><div class="t"><b>${esc(l.def.fr)}</b><span class="s${l.etat === 'panne' ? ' panne' : ''}">${ETAT[l.etat]} · ${Math.round(l.st.hours)} h</span></div>
      ${barHtml('Usure', l.usure / 100, `${l.usure} %`, l.usure > 80 ? 'wait' : '')}${barHtml('Efficacité', l.efficacite / 100, `${l.efficacite} %`, cls)}
      <div class="s">${esc(l.detail)}${l.debit !== undefined ? ` · débit réel ${fmt(l.debit, 0)} L/h sur ${l.def.flow} neuf` : ''}</div>
      <div class="row">${ctl}</div>${place}</div>`;
  }

  function decorHtml(t: Tank, D: ReturnType<typeof derive>): string {
    const items = t.items.filter((i) => i.kind !== 'equip');
    if (!items.length) return '<div class="sub">Aucune roche, racine ni plante dans le bac. Ajoutez-en depuis l’Atelier ou la Boutique.</div>';
    const nom = (i: Tank['items'][0]) => i.kind === 'plant' ? (PLANTS.find((p) => p.id === i.def)?.fr ?? i.def) : (hardById(i.def)?.fr ?? i.def) + (i.kind === 'wood' ? ' (racine)' : '');
    return `<div class="sub">Faites glisser un élément directement dans le bac (souris ou doigt), ou réglez-le ici : le bac se met à jour tout de suite. Les coraux suivent leur roche. Un décor déplacé attire d’abord les poissons curieux.</div>`
      + items.map((i) => `<div class="eq${sel === i.uid ? ' sel' : ''}" data-uid="${i.uid}"><div class="t"><b>${esc(nom(i))}</b><span class="s">${i.kind === 'rock' ? 'roche' : i.kind === 'wood' ? 'racine' : 'plante'}</span></div>
        <div class="row"><label>Gauche ↔ droite <input type="range" min="0" max="${Math.round(D.innerL)}" step="1" value="${Math.round(i.x)}" data-dx="${i.uid}"><span>${Math.round(i.x)} cm</span></label>
        <label>Fond ↔ vitre <input type="range" min="0" max="100" step="2" value="${Math.round(i.z * 100)}" data-dz="${i.uid}"><span>${Math.round(i.z * 100)} %</span></label></div>
        <div class="row"><button class="btn" data-flip="${i.uid}">Retourner</button><button class="btn" data-del="${i.uid}">Retirer du bac</button></div></div>`).join('');
  }

  function carteHtml(): string {
    if (!carte) return '';
    const m = carte.mode; const L = carte.legende();
    const bt = (id: CarteMode | null, nom: string) => `<button class="btn${m === id ? ' on' : ''}" data-carte="${id ?? ''}">${nom}</button>`;
    return `<div class="cm"><h3 style="margin:0 0 2px">Carte du bac</h3><div class="sub">Colorie le bac en vert, jaune ou rouge pour voir d’un coup d’œil où ça va et où ça ne va pas.</div>
      <div class="modes">${bt(null, 'Aucune')}${bt('brassage', 'Brassage')}${bt('lumiere', 'Lumière')}${bt('temperature', 'Température')}</div>
      ${L ? `${L.bandes.map((b) => `<div class="lg"><i class="${b.couleur}"></i>${esc(b.texte)}</div>`).join('')}<div class="s" style="font-size:12px;color:#d6e4e6;margin-top:6px">${esc(L.resume)}</div><div class="hint">${esc(L.note)}</div>` : ''}</div>`;
  }

  const label = (x: HTMLInputElement, unit: string) => { const sp = x.parentElement?.querySelector('span'); if (sp) sp.textContent = x.value + unit; };
  function covZone(t: Tank): string {
    return `<div class="covz"><div id="covn">${covNum(t)}</div><div class="row" style="margin-top:4px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="auto">Placer au mieux</button><button class="btn" id="undo"${undo ? '' : ' disabled'}>Annuler</button></div>${msg ? `<div class="s" style="font-size:12px;color:#d6e4e6;margin-top:5px" id="covmsg">${esc(msg)}</div>` : ''}</div>`;
  }
  function covNum(t: Tank): string {
    const c = couvertureBrassage(t); const p = Math.round(c.vert * 100);
    return `<div class="covt"><b>${p} %</b> du bac bien brassé (vert) · ${Math.round(c.calme * 100)} % calme${c.fort > 0.005 ? ` · ${Math.round(c.fort * 100)} % trop fort` : ''}</div><div class="covbar"><i style="width:${p}%"></i></div>`;
  }
  /** Met à jour le chiffre de vert pendant qu'on déplace un curseur ou un appareil, sans reconstruire le panneau. */
  function updCov() { const n = el.querySelector('#covn'); if (n) n.innerHTML = covNum(getTank()); const m = el.querySelector('#covmsg'); if (m) m.textContent = msg; }
  /** Dit au rendu 3D quelle partie de l'écran le panneau occupe, pour que le bac reste entièrement visible à côté. */
  function layout() {
    if (!onInset) return; if (!el.classList.contains('on')) { onInset(0, 0); return; }
    const r = el.getBoundingClientRect(); const large = innerWidth >= 760;
    onInset(large ? Math.max(0, innerWidth - r.left) : 0, large ? 0 : Math.max(0, innerHeight - r.top));
  }
  addEventListener('resize', layout);
  function render() {
    const keep = el.scrollTop;
    const t = getTank(); const D = derive(t); const lignes = lignesMateriel(t); const b = brassageDe(t);
    const cls = b.verdict === 'suffisant' && b.zonesCalmes <= 0.35 && !b.coraux?.faibles ? 'ok' : b.verdict === 'insuffisant' || b.verdict === 'aucun' ? 'bad' : 'warn';
    const titre = b.verdict === 'suffisant' ? 'Brassage suffisant' : b.verdict === 'insuffisant' ? 'Brassage insuffisant' : b.verdict === 'excessif' ? 'Courant très fort' : 'Aucun brassage';
    const tabs = `<div class="tabs"><button class="tab${tab === 'mat' ? ' on' : ''}" data-tab="mat">Matériel</button><button class="tab${tab === 'decor' ? ' on' : ''}" data-tab="decor">Décor</button></div>`;
    const corps = tab === 'decor' ? decorHtml(t, D) : `${carteHtml()}<div class="br ${cls}"><h3>${titre}</h3>
        <div class="kv"><span>Débit total <b>${fmt(b.debitL, 0)} L/h</b></span><span>Renouvellement <b>${fmt(b.renouvellement, 1)} × / h</b></span><span>Visé <b>${b.cible.min}–${b.cible.max} ×</b></span><span>Zones calmes <b>${Math.round(b.zonesCalmes * 100)} %</b></span><span>Agitation de surface <b>${Math.round(Math.min(1, b.agitation) * 100)} %</b></span></div>
        ${barHtml('Brassage atteint', Math.min(1, b.renouvellement / Math.max(1, b.cible.min)), `${fmt(b.renouvellement, 1)} / ${b.cible.min} ×`, b.verdict === 'suffisant' ? '' : 'wait')}
        <div class="s" style="font-size:12px;color:#d6e4e6;margin-top:6px">${esc(b.conseil)}</div>
        <div class="hint">Cibles = repères de conception (non sourcés) : ${b.cible.why}. Pour un corail précis, le courant local compte autant que le débit total.</div></div>
      ${lignes.length ? lignes.map((l) => ligneHtml(l, D)).join('') : '<div class="sub">Aucun appareil installé. Ouvrez l’Atelier ou la Boutique pour en ajouter.</div>'}`;
    el.innerHTML = `<div class="head"><div><h2>Matériel et décor</h2><div class="sub">${esc(t.name)} · ${lignes.length} appareil${lignes.length > 1 ? 's' : ''} · ${t.items.filter((i) => i.kind !== 'equip').length} élément${t.items.filter((i) => i.kind !== 'equip').length > 1 ? 's' : ''} de décor</div></div><div style="display:flex;gap:6px"><button class="x" id="mmin">${compact ? 'Agrandir' : 'Réduire'}</button><button class="x" id="mx">Fermer</button></div></div>${covZone(t)}<div class="body">${tabs}${corps}<div class="sub" style="color:#d6e4e6">${esc(msg)}</div></div>`;
    el.classList.toggle('min', compact);
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T | null;
    q('#mx')!.onclick = () => toggle(false);
    q('#mmin')!.onclick = () => { compact = !compact; render(); };
    q('#auto')!.onclick = () => {
      msg = 'Calcul en cours…'; render(); const t1 = getTank();
      setTimeout(() => { const r = optimiserBrassage(t1); if (!r) { msg = 'Aucune pompe ni sortie de filtre en marche à placer.'; } else { undo = r; msg = r.deplace ? `Placement automatique : ${Math.round(r.avant * 100)} % → ${Math.round(r.apres * 100)} % de vert (${r.deplace} appareil${r.deplace > 1 ? 's' : ''} réglé${r.deplace > 1 ? 's' : ''}).` : 'Vos appareils sont déjà au meilleur endroit : pour aller plus loin il faut plus de débit.'; onChange(); } render(); }, 30);
    };
    q('#undo')!.onclick = () => { if (undo) { undo.annuler(); undo = null; msg = 'Réglage précédent rétabli.'; onChange(); render(); } };
    el.scrollTop = keep;
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-carte]'))) x.onclick = () => { carte?.set((x.dataset.carte || null) as CarteMode | null); render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-tab]'))) x.onclick = () => { tab = x.dataset.tab as typeof tab; render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLInputElement>('[data-dx],[data-dz]'))) {
      x.oninput = () => { const u = x.dataset.dx ?? x.dataset.dz!; const it = t.items.find((i) => i.uid === u); if (!it) return; moveItem(t, u, x.dataset.dx ? +x.value : it.x, it.y, x.dataset.dz ? +x.value / 100 : it.z); sel = u; label(x, x.dataset.dx ? ' cm' : ' %'); onChange(); updCov(); };
      x.onchange = () => render();
    }
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-flip]'))) x.onclick = () => { rotateItem(t, x.dataset.flip!, 0); onChange(); render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-del]'))) x.onclick = () => { const r = removeItem(getG(), t, x.dataset.del!); msg = r.msg; onChange(); render(); };
    const g = getG(); const say = (r: { ok: boolean; msg: string }) => { msg = r.msg; if (r.ok) onChange(); render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-onoff]'))) x.onclick = () => { toggleEquip(t, x.dataset.onoff!); onChange(); render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-fix]'))) x.onclick = () => say(repairEquip(g, t, x.dataset.fix!));
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-svc]'))) x.onclick = () => say(serviceEquip(g, t, x.dataset.svc!));
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('[data-rot]'))) x.onclick = () => { rotateItem(t, x.dataset.rot!, +x.dataset.d!); onChange(); render(); };
    for (const x of Array.from(el.querySelectorAll<HTMLInputElement>('[data-pw]'))) {
      x.oninput = () => { const s = el.querySelector(`[data-pwv="${x.dataset.pw}"]`); if (s) s.textContent = x.value + ' %'; const it = t.items.find((i) => i.uid === x.dataset.pw); if (it?.eq) { it.eq.power = +x.value / 100; markDirty(t); sel = it.uid; onChange(); updCov(); } };
      x.onchange = () => render();
    }
    for (const x of Array.from(el.querySelectorAll<HTMLInputElement>('[data-mx],[data-my]'))) {
      x.oninput = () => { const u = x.dataset.mx ?? x.dataset.my!; const it = t.items.find((i) => i.uid === u); if (!it) return; moveItem(t, u, x.dataset.mx ? +x.value : it.x, x.dataset.my ? +x.value : it.y, it.z); sel = u; label(x, ' cm'); onChange(); updCov(); };
      x.onchange = () => render();
    }
    // pose directe : une carte cliquée devient l'appareil sélectionné (entouré dans le bac)
    for (const x of Array.from(el.querySelectorAll<HTMLElement>('.eq[data-uid]'))) x.addEventListener('pointerdown', () => { if (sel !== x.dataset.uid) { sel = x.dataset.uid!; for (const y of Array.from(el.querySelectorAll('.eq.sel'))) y.classList.remove('sel'); x.classList.add('sel'); onSelect?.(sel); } });
    requestAnimationFrame(layout);
  }
  function toggle(show?: boolean) {
    const on = show ?? !el.classList.contains('on');
    if (on) { onOpen(); msg = ''; if (carte && !carte.mode) carte.set('brassage'); render(); }   // la carte de brassage s'affiche d'emblée : on voit tout de suite le vert et le rouge
    el.classList.toggle('on', on); if (!on) { carte?.set(null); sel = null; onSelect?.(null); } layout();
  }
  function select(uid: string | null) {
    sel = uid; if (!uid) { for (const y of Array.from(el.querySelectorAll('.eq.sel'))) y.classList.remove('sel'); return; }
    if (!el.classList.contains('on')) return; const it = getTank().items.find((i) => i.uid === uid); if (!it) return;
    const want = it.kind === 'equip' ? 'mat' : 'decor'; if (tab !== want) { tab = want; render(); }
    for (const y of Array.from(el.querySelectorAll<HTMLElement>('.eq[data-uid]'))) { const on = y.dataset.uid === uid; y.classList.toggle('sel', on); if (on) y.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  // rafraîchit les chiffres pendant que le panneau est ouvert, sauf si un curseur est en cours de réglage
  // (pas de reconstruction pendant que la souris ou le doigt est sur le panneau : un bouton qui change sous le curseur avale le clic)
  setInterval(() => { if (!el.classList.contains('on')) return; carte?.refresh(); updCov(); if (!el.matches(':hover') && !el.contains(document.activeElement)) render(); }, 2500);
  return { toggle, close: () => { el.classList.remove('on'); carte?.set(null); sel = null; layout(); }, select, get open() { return el.classList.contains('on'); }, refresh: () => { if (el.classList.contains('on')) render(); } };
}
