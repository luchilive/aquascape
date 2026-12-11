// Atelier : construire et préparer le bac, pas à pas, avec les mêmes fonctions que le moteur (aucune règle propre à l'interface).
// Sol, matériel, eau, consommables. Rien n'est bloqué par l'interface : un refus vient du moteur (budget, bac plein d'eau, etc.) et son message est affiché tel quel.
import { gaugeHtml, barHtml } from '../core/gauge';
import type { Game, Tank } from '../core/types';
import { removeCoral, addEquipment, repairEquip, serviceEquip, drainTank, fillTank, installSubstrate, topUp, prepareSaltwater, saltReady, toggleEquip, testWater, waterChange, buyStock, removeItem, PARAMS } from '../sim/game';
import { infoHtml, INFO_CSS } from './info';
import { CONSUMABLES, EQUIPMENT, FOODS, eqById } from '../data/equipment';
import { SUBSTRATES, substrateById } from '../data/materials';
import { substrateLiters } from '../sim/tank';
import { guideSteps } from './guide';
import { installFromDepot } from '../sim/commerce';
import { CORAL_FLAGS, coralById } from '../data/corals';
import { coralIssues, coralLevels } from '../sim/corals';
import { coralEnvFor } from '../sim/step';
import { hardById } from '../data/materials';
import { diagnostic, repairOptions, sendToSav, warrantyOf } from '../sim/service';

const profile = (t: Tank, depth: number, slope: number) => { const df = depth * (1 - 0.45 * slope), db = depth * (1 + 0.9 * slope); const H = Math.max(20, t.dims.h * 0.5); const y = (v: number) => 54 - Math.min(52, v / H * 52 * 2.2); return `<svg viewBox="0 0 260 60" width="260" height="60" style="border:1px solid rgba(160,230,230,.2);border-radius:8px;background:rgba(80,140,160,.12)"><polygon points="0,${y(db).toFixed(1)} 260,${y(df).toFixed(1)} 260,60 0,60" fill="#7fb7b0" opacity=".85"/><text x="6" y="12" font-size="9" fill="#8fb3b3">fond</text><text x="226" y="12" font-size="9" fill="#8fb3b3">devant</text></svg><div class="ds" data-prof>devant ${fr1(df)} cm · fond ${fr1(db)} cm</div>`; };
const fr1 = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
function subPreview(t: Tank, id: string, depth: number, slope = 0.5, stock = 0): string { const L = substrateLiters(t.dims, depth, slope); const st = Math.min(stock, L); return `${depth} cm, pente ${Math.round(slope * 100)} % : ${Math.round(L)} L · ${eur((L - st) * substrateById(id).price)}${st > 0 ? ` (dont ${Math.round(st)} L déjà livrés)` : ''}`; }
const eur = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? 2 : 0 }) + ' €';
type Tab = 'guide' | 'colis' | 'coraux' | 'sol' | 'mat' | 'sav' | 'eau' | 'cons';
export interface Atelier { toggle(show?: boolean): void; close(): void; readonly open: boolean }

export function makeAtelier(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void, onRebuild: () => void): Atelier {
  const el = document.createElement('div'); el.className = 'pe'; host.append(el); const infoOpen = new Set<string>();
  if (!document.getElementById('info-css')) { const s = document.createElement('style'); s.id = 'info-css'; s.textContent = INFO_CSS; document.head.append(s); }
  let tab: Tab = getG().settings.assist ? 'guide' : 'sol'; let msg = ''; let good = true; let depth = 5; let slope = 0.5; let cond = true; let temp = 25; let wcPct = 25; let saltWant = 0; let saltSal = 35; let saltTimer = 0;
  const say = (r: { ok: boolean; msg: string }) => { msg = r.msg; good = r.ok; onChange(); render(); };

  function render() {
    const g = getG(), t = getTank(); const w = t.water;
    const nColis = (g.depot ?? []).reduce((n, d) => n + d.qty, 0);
    const nCor = t.corals?.length ?? 0; const showCor = t.waterType === 'salt' && (CORAL_FLAGS.shop || nCor > 0 || (g.depot ?? []).some((d) => d.kind === 'coral'));
    const tabs: [Tab, string][] = [['guide', 'Guide'], ['colis', `Colis${nColis ? ` (${nColis})` : ''}`], ...(showCor ? [['coraux', `Coraux${nCor ? ` (${nCor})` : ''}`] as [Tab, string]] : []), ['sol', 'Sol'], ['mat', 'Matériel'], ['sav', 'Appareils & SAV'], ['eau', 'Eau'], ['cons', 'Consommables']];
    let body = '';
    if (tab === 'guide') {
      const on = !!g.settings.assist; const steps = on ? guideSteps(g, t) : [];
      const lab = { fait: '✓ fait', a_faire: 'à faire', conseil: 'conseillé' } as const; const where: Record<string, string> = { sol: 'Sol', mat: 'Matériel', eau: 'Eau', cons: 'Consommables', boutique: 'Boutique', internet: 'Internet › FishLand', aucun: '' };
      body = `<div class="buy"><label><input type="checkbox" id="as"${on ? ' checked' : ''}> Afficher l'assistance</label></div>
        ${on ? `<div class="sub">Le guide ne connaît que ce que vous avez fait ou mesuré. Il ne bloque jamais : vous pouvez sauter n'importe quelle étape et en vivre les conséquences.</div>
        <div class="grid">${steps.map((s) => `<div class="it" style="${s.etat === 'fait' ? 'opacity:.62' : ''}"><div class="nm">${s.titre}</div><div class="tags"><span class="tag ${s.etat === 'fait' ? 'ok' : s.etat === 'a_faire' ? 'warn' : ''}">${lab[s.etat]}</span>${where[s.ou] ? `<span class="tag">${where[s.ou]}</span>` : ''}</div><div class="ds">${s.pourquoi}</div></div>`).join('')}</div>` : '<div class="sub">Assistance désactivée : aucun conseil ne s\'affichera. Vous pouvez la réactiver à tout moment.</div>'}`;
    } else if (tab === 'colis') {
      const d = g.depot ?? [];
      body = `<div class="sub">Colis reçus (commandés sur Internet, déjà payés). Installez-les dans « ${t.name} » : le jeu applique les règles habituelles (type d'eau, substrat pour planter, un seul exemplaire de certains appareils). Un refus laisse le colis intact.</div>
      ${d.length ? `<div class="grid">${d.map((x, i) => `<div class="it"><div class="nm">${x.name}</div><div class="tags"><span class="tag">${x.kind === 'equip' ? 'matériel' : x.kind === 'plant' ? 'plante' : x.kind === 'part' ? 'pièce de rechange' : x.kind === 'coral' ? 'corail (bouture)' : 'décor'}</span><span class="tag">× ${x.qty}</span></div><div class="buy"><button class="btn" data-dp="${i}">${x.kind === 'part' ? 'Poser sur un appareil en panne' : 'Installer ici'}</button></div></div>`).join('')}</div>` : '<div class="tip">Aucun colis en attente. Commandez sur FishLand (Internet › Matériel, Plantes, Décor).</div>'}`;
    } else if (tab === 'coraux') {
      body = coralBody(g, t);
    } else if (tab === 'sol') {
      const cur = t.substrate ? SUBSTRATES.find((s) => s.id === t.substrate!.def) : null;
      body = `<div class="sub">${cur ? `Sol actuel : ${cur.fr}, ${t.substrate!.depth} cm (${Math.round(t.substrate!.liters)} L).` : 'Aucun sol installé.'} ${t.filled ? (cur ? 'Videz le bac (onglet Eau) avant de changer de sol.' : 'Le bac est rempli : videz-le (onglet Eau) pour poser un sol, puis rechargez l’eau.') : ''}</div>
      <div class="buy" style="margin-bottom:10px;flex-wrap:wrap;gap:14px"><label style="display:flex;align-items:center;gap:8px">Épaisseur de la couche : <input type="range" id="dpr" min="1" max="15" step="0.5" value="${depth}" style="width:200px"> <input type="number" id="dp" min="1" max="15" step="0.5" value="${depth}" style="width:64px"> cm</label><label style="display:flex;align-items:center;gap:8px">Pente : <input type="range" id="slr" min="0" max="1" step="0.05" value="${slope}" style="width:160px"> <b id="slv">${Math.round(slope * 100)} %</b></label><span id="prof">${profile(t, depth, slope)}</span><span class="ds" style="flex:1 1 100%">Votre budget : <b>${isFinite(g.money) ? eur(g.money) : 'illimité'}</b>. Le volume et le prix de chaque sol sont calculés pour l’épaisseur choisie ; si vous remplacez un sol, 40 % de l’ancien est remboursé.</span></div>
      <div class="grid">${SUBSTRATES.filter((s) => s.water === 'both' || s.water === t.waterType).map((s) => `<div class="it"><div class="nm">${s.fr}</div><div class="ds">${s.desc}</div><div class="buy"><span class="pr">${s.price.toLocaleString('fr-FR')} €/L</span>${(g.inv['sub:' + s.id] ?? 0) > 0 ? `<span class="tag ok">${Math.round(g.inv['sub:' + s.id])} L en stock</span>` : ''}<span class="ds" data-pv="${s.id}">${subPreview(t, s.id, depth, slope, g.inv['sub:' + s.id] ?? 0)}</span><button class="btn" data-sub="${s.id}">Installer</button></div></div>`).join('')}</div>`;
    } else if (tab === 'sav') {
      const eqs = t.items.filter((i) => i.kind === 'equip' && i.eq); const now = Date.now();
      body = `<div class="sub">Garantie : ${365} jours de bac à partir de l'installation (paramètre de conception). Les appareils d'une ancienne partie n'ont pas de date : garantie inconnue. Un appareil en panne peut être réparé soi-même tout de suite, remis en état avec une pièce commandée (Internet › Pièces), ou renvoyé au fournisseur (gratuit sous garantie, payant sinon, 6 h réelles).</div>
      ${eqs.length ? eqs.map((i) => { const d = eqById(i.def), st = i.eq!, w = warrantyOf(t, st), o = repairOptions(g, t, i); const tk = (g.tickets ?? []).find((x) => x.id === st.sav);
        const wl = w.state === 'sous' ? `sous garantie (${w.daysLeft} j de bac restants)` : w.state === 'hors' ? 'hors garantie' : 'garantie inconnue';
        return `<div class="it" style="margin-bottom:10px"><div class="nm">${d.fr} <small>${st.ref ?? 'sans référence'}</small></div><div class="tags"><span class="tag">usure ${Math.round(st.wear * 100)} %</span><span class="tag">${Math.round(st.hours)} h de service</span><span class="tag">${wl}</span></div>
        ${barHtml('Usure', st.wear, `${Math.round(st.wear * 100)} %`, st.wear > 0.8 ? 'wait' : '')}${w.state === 'inconnue' ? '' : barHtml('Garantie restante', w.state === 'sous' ? w.daysLeft / 365 : 0, w.state === 'sous' ? `${w.daysLeft} j de bac` : 'expirée', w.state === 'sous' ? '' : 'wait')}<div class="ds">${diagnostic(st)}${tk ? ` Retour prévu dans ${Math.max(1, Math.round((tk.eta - now) / 60000))} min (temps réel).` : ''}</div>${tk ? gaugeHtml('Retour du fournisseur', tk.placed, tk.eta, 'wait') : ''}
        <div class="buy" style="flex-wrap:wrap;gap:8px">${st.sav ? '' : st.broken ? `<button class="btn" data-fx="${i.uid}">Réparer soi-même (${eur(o.selfRepair)})</button>${o.partsInDepot ? `<button class="btn" data-pt="${i.def}">Poser la pièce du dépôt</button>` : `<span class="ds">Pièce : ${eur(o.part)} (Internet › Pièces)</span>`}<button class="btn" data-sv="${i.uid}">Renvoyer au SAV (${o.sav ? eur(o.sav) : 'gratuit'})</button>` : `<button class="btn" data-mt="${i.uid}">Entretenir</button>`}</div></div>`; }).join('') : '<div class="tip">Aucun appareil installé.</div>'}`;
    } else if (tab === 'mat') {
      const mine = t.items.filter((i) => i.kind === 'equip');
      body = `<div class="sub">Installé : ${mine.length ? mine.map((i) => `${eqById(i.def).fr} <button class="st" data-tg="${i.uid}" title="Marche/arrêt">${i.eq?.on ? '●' : '○'}</button> <button class="st" data-rm="${i.uid}" title="Retirer">×</button>`).join(' · ') : 'rien pour le moment.'}</div>
      ${mine.filter((i) => i.eq && eqById(i.def).kind === 'light').map((i) => { const d = eqById(i.def), st = i.eq!; const hh = (v: number) => `${Math.floor(v)} h ${v % 1 ? '30' : '00'}`;
        const sl = (k: string, lab: string, min: number, max: number, step: number, v: number, out: string) => `<label class="ls" style="display:flex;flex-direction:column;gap:3px;min-width:170px;font-size:12px">${lab} <input type="range" data-lp="${i.uid}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" style="width:100%"> <output style="color:#9fe3df">${out}</output></label>`;
        return `<div class="it" style="margin:10px 0"><div class="nm">Réglage : ${d.fr} ${d.smart ? '<span class="tag">haut de gamme</span>' : '<span class="tag">classique</span>'}</div><div class="buy" style="flex-wrap:wrap;gap:14px">
        ${sl('on_h', 'Allumage', 0, 23.5, 0.5, st.on_h ?? 8, hh(st.on_h ?? 8))}${sl('off_h', 'Extinction', 0, 23.5, 0.5, st.off_h ?? 20, hh(st.off_h ?? 20))}${sl('power', 'Intensité', 0.2, 1, 0.05, st.power ?? 1, `${Math.round((st.power ?? 1) * 100)} %`)}
        ${d.smart ? `${sl('ramp', 'Aube et crépuscule', 0.25, 3, 0.25, st.ramp ?? 1.5, `${(st.ramp ?? 1.5).toLocaleString('fr-FR')} h`)}${sl('tone', 'Teinte', -1, 1, 0.1, st.tone ?? 0, (st.tone ?? 0) < -0.05 ? 'plus chaude' : (st.tone ?? 0) > 0.05 ? 'plus froide' : 'neutre')}` : '<span class="ds">Lumière blanche fixe. Une rampe haut de gamme permet de régler aube, crépuscule et teinte.</span>'}</div>
        <div class="ds">Plus l'éclairage est long ou intense, plus les plantes et les algues en profitent. Ces réglages changent la simulation.</div></div>`; }).join('')}
      <div class="grid">${EQUIPMENT.filter((e) => e.water === 'both' || e.water === t.waterType).map((e) => `<div class="it"><div class="nm">${e.fr}<button class="ib${infoOpen.has(e.id) ? ' on' : ''}" data-info="${e.id}" title="Informations sur ce produit" aria-label="Informations">i</button></div>${infoOpen.has(e.id) ? infoHtml('equip', e.id) : ''}<div class="tags"><span class="tag">${e.watts} W</span><span class="tag">${e.kind}</span></div><div class="buy"><span class="pr">${eur(e.price)}</span><button class="btn" data-eq="${e.id}">Installer</button></div></div>`).join('')}</div>`;
    } else if (tab === 'eau') {
      const tests = Object.entries(PARAMS).filter(([, p]) => !p.water || p.water === t.waterType);
      body = `<div class="sub">${t.filled ? `Bac rempli : ${w.L.toFixed(0)} L, ${w.temp.toFixed(1)} °C.` : 'Bac vide.'}</div>
      ${t.waterType === 'salt' ? saltCard(g, w.L) : ''}
      <div class="buy" style="flex-wrap:wrap;gap:14px"><label><input type="checkbox" id="cd"${cond ? ' checked' : ''}> Conditionneur (stock : ${Math.floor(g.inv.conditioner ?? 0)})</label>
        <label>Température : <input type="number" id="tp" min="5" max="35" step="0.5" value="${temp}" style="width:70px"> °C</label>
        <button class="btn" id="fill">Remplir</button><button class="btn" id="drain">Vider</button></div>
      <div class="buy" style="margin-top:12px;flex-wrap:wrap;gap:14px"><label>Changement : <select id="wc">${[10, 25, 40, 50].map((p) => `<option${p === wcPct ? ' selected' : ''}>${p}</option>`).join('')}</select> %</label><button class="btn" id="wcb">Changer l'eau</button><button class="btn" id="top">Appoint (évaporation)</button></div>
      <div class="sub" style="margin-top:16px">Tests (réactifs consommés) — chaque kit a son incertitude.</div>
      <div class="tags">${tests.map(([k, p]) => `<button class="btn" data-ts="${k}">${p.fr}</button>`).join(' ')}</div>
      <div class="foot">${Object.entries(t.tests).map(([k, v]) => `${PARAMS[k]?.fr ?? k} : ${(v as { v: number }).v.toFixed(PARAMS[k]?.dec ?? 1)} ${PARAMS[k]?.unit ?? ''}`).join(' · ') || 'Aucun test effectué.'}</div>`;
    } else {
      const f = FOODS.map((x) => ({ id: x.id, fr: x.fr, price: x.price, qty: `${x.pkg} g`, desc: x.desc ?? '' }));
      const c = CONSUMABLES.filter((x) => !x.water || x.water === t.waterType).map((x) => ({ id: x.id, fr: x.fr, price: x.price, qty: `${x.qty} ${x.unit}`, desc: x.desc }));
      body = `<div class="grid">${[...f, ...c].map((x) => `<div class="it"><div class="nm">${x.fr}</div><div class="ds">${x.desc}</div><div class="tags"><span class="tag">${x.qty}</span><span class="tag">stock ${Math.floor((g.inv[x.id] ?? 0) * 10) / 10}</span></div><div class="buy"><span class="pr">${eur(x.price)}</span><button class="btn" data-bs="${x.id}">Acheter</button></div></div>`).join('')}</div>`;
    }
    el.innerHTML = `<div class="head"><div><h2>Atelier</h2><div class="sub">${t.name} · ${eur(g.money)} disponibles</div></div><button class="x" id="atx">Fermer</button></div>
      <div class="tabs">${tabs.map(([id, lab]) => `<button class="tab${id === tab ? ' on' : ''}" data-tab="${id}">${lab}</button>`).join('')}</div>${body}
      <div class="foot" style="color:${good ? '#9fbf7a' : '#e58f6e'};min-height:18px">${msg}</div>`;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T | null;
    (q('#atx') as HTMLElement).onclick = () => toggle(false);
    el.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.onclick = () => { tab = b.dataset.tab as Tab; msg = ''; render(); });
    const as = q<HTMLInputElement>('#as'); if (as) as.onchange = () => { g.settings.assist = as.checked; onChange(); render(); };
    const dp = q<HTMLInputElement>('#dp'), dpr = q<HTMLInputElement>('#dpr');
    const setDepth = (v: number) => { depth = Math.min(15, Math.max(1, Math.round(v * 2) / 2 || 5)); if (dp && document.activeElement !== dp) dp.value = String(depth); if (dpr) dpr.value = String(depth); el.querySelectorAll<HTMLElement>('[data-pv]').forEach((x) => { x.textContent = subPreview(t, x.dataset.pv!, depth, slope, getG().inv['sub:' + x.dataset.pv!] ?? 0); }); const pr = q('#prof'); if (pr) pr.innerHTML = profile(t, depth, slope); const sv = q('#slv'); if (sv) sv.textContent = `${Math.round(slope * 100)} %`; };
    const slr = q<HTMLInputElement>('#slr'); if (slr) slr.oninput = () => { slope = Math.min(1, Math.max(0, +slr.value)); setDepth(depth); };
    if (dp) dp.oninput = () => setDepth(+dp.value); if (dpr) dpr.oninput = () => setDepth(+dpr.value);
    el.querySelectorAll<HTMLElement>('[data-sub]').forEach((b) => b.onclick = () => { const r = installSubstrate(g, t, b.dataset.sub!, depth, slope); say(r); if (r.ok) onRebuild(); });   // le sol est modelé une fois : on reconstruit la scène 3D
    el.querySelectorAll<HTMLElement>('[data-fx]').forEach((b) => b.onclick = () => say(repairEquip(g, t, b.dataset.fx!)));
    el.querySelectorAll<HTMLElement>('[data-mt]').forEach((b) => b.onclick = () => say(serviceEquip(g, t, b.dataset.mt!)));
    el.querySelectorAll<HTMLElement>('[data-sv]').forEach((b) => b.onclick = () => say(sendToSav(g, t, b.dataset.sv!)));
    el.querySelectorAll<HTMLElement>('[data-pt]').forEach((b) => b.onclick = () => { const k = (g.depot ?? []).findIndex((x) => x.kind === 'part' && x.defId === b.dataset.pt); say(installFromDepot(g, t, k)); });
    el.querySelectorAll<HTMLElement>('[data-dp]').forEach((b) => b.onclick = () => say(installFromDepot(g, t, +b.dataset.dp!)));
    el.querySelectorAll<HTMLElement>('[data-cf]').forEach((b) => b.onclick = () => { const sel = q<HTMLSelectElement>('#cfr'); say(installFromDepot(g, t, +b.dataset.cf!, { rock: sel?.value || undefined })); });
    el.querySelectorAll<HTMLElement>('[data-cx]').forEach((b) => b.onclick = () => { const c = (t.corals ?? []).find((x) => x.uid === b.dataset.cx); if (c && confirm(`Retirer ce corail (${coralById(c.def).fr}) ? Aucun remboursement : une bouture déjà fixée ne se revend pas.`)) say(removeCoral(g, t, c.uid)); });
    el.querySelectorAll<HTMLElement>('[data-eq]').forEach((b) => b.onclick = () => say(addEquipment(g, t, b.dataset.eq!)));
    el.querySelectorAll<HTMLInputElement>('[data-lp]').forEach((r) => { const upd = () => { const it = t.items.find((x) => x.uid === r.dataset.lp); if (!it?.eq) return; const k = r.dataset.k as 'on_h' | 'off_h' | 'power' | 'ramp' | 'tone'; it.eq[k] = +r.value; const o = r.parentElement?.querySelector('output'); if (o) o.textContent = k === 'power' ? `${Math.round(+r.value * 100)} %` : k === 'ramp' ? `${(+r.value).toLocaleString('fr-FR')} h` : k === 'tone' ? (+r.value < -0.05 ? 'plus chaude' : +r.value > 0.05 ? 'plus froide' : 'neutre') : `${Math.floor(+r.value)} h ${+r.value % 1 ? '30' : '00'}`; }; r.oninput = upd; r.onchange = () => { upd(); onChange(); }; });
    el.querySelectorAll<HTMLElement>('[data-info]').forEach((b) => b.onclick = () => { const k = b.dataset.info!; if (infoOpen.has(k)) infoOpen.delete(k); else infoOpen.add(k); const sc = el.scrollTop; render(); el.scrollTop = sc; });
    el.querySelectorAll<HTMLElement>('[data-tg]').forEach((b) => b.onclick = () => { toggleEquip(t, b.dataset.tg!); onChange(); render(); });
    el.querySelectorAll<HTMLElement>('[data-rm]').forEach((b) => b.onclick = () => say(removeItem(g, t, b.dataset.rm!)));
    el.querySelectorAll<HTMLElement>('[data-bs]').forEach((b) => b.onclick = () => say(buyStock(g, b.dataset.bs!)));
    el.querySelectorAll<HTMLElement>('[data-ts]').forEach((b) => b.onclick = () => { const r = testWater(g, t, b.dataset.ts!); say({ ok: r.ok, msg: r.ok ? `${PARAMS[b.dataset.ts!].fr} : ${r.v!.toFixed(PARAMS[b.dataset.ts!].dec)} ${PARAMS[b.dataset.ts!].unit}` : r.msg }); });
    const cd = q<HTMLInputElement>('#cd'); if (cd) cd.onchange = () => { cond = cd.checked; };
    const tp = q<HTMLInputElement>('#tp'); if (tp) tp.onchange = () => { temp = Math.min(35, Math.max(5, +tp.value || 25)); };
    const wc = q<HTMLSelectElement>('#wc'); if (wc) wc.onchange = () => { wcPct = +wc.value; };
    const bt = (id: string, f: () => { ok: boolean; msg: string }) => { const b = q(id); if (b) b.onclick = () => say(f()); };
    bt('#fill', () => fillTank(g, t, { conditioner: cond, temp, roPct: 0 })); bt('#drain', () => drainTank(g, t));
    const slq = q<HTMLInputElement>('#slq'), sls = q<HTMLInputElement>('#sls');
    const slUpd = () => { const kg = saltWant * saltSal * 0.00095; (q('#slqv') as HTMLElement).textContent = saltWant + ' L'; (q('#slsv') as HTMLElement).textContent = saltSal + ' ‰'; (q('#slk') as HTMLElement).textContent = `Il faut ≈ ${kg.toFixed(1)} kg de sel${kg > (g.inv.salt ?? 0) ? ' — il en manque (Internet › Produits)' : ''}.`; };
    if (slq) slq.oninput = () => { saltWant = +slq.value; slUpd(); };
    if (sls) sls.oninput = () => { saltSal = +sls.value; slUpd(); };
    bt('#saltprep', () => prepareSaltwater(g, saltWant, saltSal));
    clearTimeout(saltTimer);
    if (tab === 'eau' && t.waterType === 'salt' && g.stock.saltL > 0 && !saltReady(g)) saltTimer = window.setTimeout(() => { if (el.classList.contains('on') && tab === 'eau') render(); }, 1000);
    bt('#wcb', () => waterChange(g, t, { pct: wcPct, conditioner: cond, temp: w.temp, roPct: 0 })); bt('#top', () => topUp(g, t));
  }
  /** Onglet Coraux : boutures en attente (choix de la roche) et suivi de chaque corail. Les causes affichées sont des catégories vérifiables par le joueur, jamais une valeur interne non mesurée. */
  function coralBody(g: Game, t: Tank): string {
    const d = g.depot ?? []; const pend = d.map((x, i) => ({ x, i })).filter((o) => o.x.kind === 'coral');
    const rocks = t.items.filter((i) => i.kind === 'rock'); const list = t.corals ?? [];
    const rockOpts = rocks.map((r, k) => { const n = list.filter((c) => c.rock === r.uid).length; return `<option value="${r.uid}">${hardById(r.def).fr} n° ${k + 1} (x ${Math.round(r.x)} cm, ${n}/4)</option>`; }).join('');
    const env = { ...coralEnvFor(t, new Date().getHours() + new Date().getMinutes() / 60), hb: 0 };
    const pct = (v: number) => `${Math.round(v * 100)} %`;
    const pendHtml = pend.length ? `<div class="grid">${pend.map(({ x, i }) => `<div class="it"><div class="nm">${x.name}</div><div class="tags"><span class="tag">bouture × ${x.qty}</span></div><div class="buy">${rocks.length ? `<select id="cfr">${rockOpts}</select><button class="btn" data-cf="${i}">Fixer sur cette roche</button>` : '<span class="ds">Posez d’abord une roche (onglet Matériel ou Décor).</span>'}</div></div>`).join('')}</div>` : '<div class="tip">Aucune bouture en attente.</div>';
    const cards = list.map((c) => {
      const def = coralById(c.def); const issues = c.dead ? [] : coralIssues(c, def, env);
      const state = c.dead ? ['squelette nu', 'bad'] : c.bleach > 0.5 ? ['blanchi', 'bad'] : c.health < 0.6 ? ['dépérit', 'bad'] : c.bleach > 0.15 || c.stress > 0.45 ? ['en souffrance', 'warn'] : issues.length ? ['à surveiller', 'warn'] : ['sain', 'ok'];
      return `<div class="it"><div class="nm">${def.fr}</div><div class="tags"><span class="tag ${state[1]}">${state[0]}</span><span class="tag">${def.latin}</span></div>
        <div class="ds">Taille : ${pct(c.size)} de la colonie adulte · tissu vivant : ${pct(c.health)}${def.photo > 0 ? ` · blanchiment : ${pct(c.bleach)}` : ''} · polypes ouverts : ${pct(c.open)}</div>
        ${c.dead ? '' : (() => { const lv = coralLevels(c, def, env); const cls = (v: string) => v === 'correct' ? 'ok' : 'warn'; return `<div class="tags">${lv.light ? `<span class="tag ${cls(lv.light)}">lumière : ${lv.light}</span>` : '<span class="tag">lumière : sans objet</span>'}<span class="tag ${cls(lv.flow)}">courant : ${lv.flow}</span></div>`; })()}
        ${issues.length ? `<div class="ds">Pistes : ${issues.slice(0, 3).join(' ')}</div>` : c.dead ? '<div class="ds">Le tissu est perdu : un squelette ne repart pas. Retirez-le pour éviter qu’il ne pollue.</div>' : ''}
        <div class="buy"><button class="btn" data-cx="${c.uid}">Retirer</button></div></div>`;
    }).join('');
    return `<div class="sub">Coraux de « ${t.name} ». Chaque bouture se fixe sur une roche (4 au plus par roche). Ce que vous voyez ici vient de l’observation du corail ; pour la chimie (salinité, KH, calcium, magnésium, nitrates), il faut tester l’eau.</div>
      <h4 style="margin:10px 0 6px">Boutures en attente</h4>${pendHtml}
      <h4 style="margin:14px 0 6px">Dans le bac</h4>${list.length ? `<div class="grid">${cards}</div>` : '<div class="tip">Aucun corail dans ce bac.</div>'}`;
  }
  function saltCard(g: Game, L: number): string {
    const have = g.stock.saltL; const ready = saltReady(g);
    if (!saltWant) saltWant = Math.max(50, Math.round(L / 50) * 50);
    const kg = saltWant * saltSal * 0.00095; const stock = g.inv.salt ?? 0;
    const mixing = have > 0 && !ready;
    return `<div class="buy" style="flex-direction:column;align-items:stretch;gap:8px;margin:10px 0"><b>Eau de mer artificielle</b>
      <div class="sub">Préparée : ${Math.round(have)} L ${have > 0 ? (ready ? '(prête)' : '(en mélange…)') : ''} · sel en stock : ${stock.toFixed(1)} kg</div>
      ${mixing ? gaugeHtml('Mélange et brassage', g.stock.saltReady - (25_000 + have * 70), g.stock.saltReady, 'wait') : ''}
      <label>Quantité : <input type="range" id="slq" min="50" max="1200" step="50" value="${saltWant}"> <b id="slqv">${saltWant} L</b></label>
      <label>Salinité : <input type="range" id="sls" min="30" max="38" step="0.5" value="${saltSal}"> <b id="slsv">${saltSal} ‰</b></label>
      <div class="sub" id="slk">Il faut ≈ ${kg.toFixed(1)} kg de sel${kg > stock ? ' — il en manque (Internet › Produits)' : ''}.</div>
      <div><button class="btn" id="saltprep">Préparer</button></div></div>`;
  }
  // Appareils & SAV ouvert avec un dossier en cours : le décompte et le retour de l'appareil s'affichent sans changer d'onglet (cet onglet n'a aucun champ de saisie)
  let savWas = false;   // un dernier rafraîchissement est fait quand le dernier dossier vient de se terminer (affichage du retour de l'appareil)
  setInterval(() => { const pend = (getG().tickets ?? []).some((k) => k.status === 'en_cours'); const need = pend || savWas; savWas = pend; if (!need || !el.classList.contains('on') || tab !== 'sav') return; const sc = el.scrollTop; render(); el.scrollTop = sc; }, 3000);
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); } };
}
