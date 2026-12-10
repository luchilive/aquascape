// Boutique et missions — direction E (Rivière + Atelier), branchées sur la vraie simulation.
// Les achats appellent les mêmes fonctions que le jeu (buyFish, addPlant, addHardscape) :
// un poisson ou une plante achetés apparaissent aussitôt dans la scène 3D.
import { lessons } from './lessons';
import type { Game, Tank } from '../core/types';
import { SPECIES, type SpeciesDef } from '../data/species';
import { HARDSCAPE, PLANTS } from '../data/materials';
import { addHardscape, addPlant, buyFish, hasUnlocked, level, levelOf, LEVELS, toggleEquip, awardXP, earn } from '../sim/game';
import { CATALOGUE, SPECIES_META } from '../data/knowledge';
import { CONSUMABLES, FOODS, eqById } from '../data/equipment';

const eur = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? 2 : 0 }) + ' €';
const f1 = (v: number) => v.toFixed(1).replace('.', ',');

export interface Panels { shop(show?: boolean): void; missions(show?: boolean): void; encyclo(show?: boolean): void; inventory(show?: boolean): void; closeAll(): void; readonly open: 'shop' | 'missions' | 'encyclo' | 'inventory' | null; tick(): void }

export function makePanels(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void): Panels {
  const st = document.createElement('style');
  st.textContent = `
.pe{position:absolute;left:50%;top:calc(50% - 44px);transform:translate(-50%,-50%);width:min(1180px,94vw);max-height:calc(100vh - 150px);overflow:auto;display:none;padding:24px 30px 22px;border-radius:28px;
 background:linear-gradient(160deg,rgba(40,34,24,.76),rgba(16,24,19,.7));backdrop-filter:blur(18px) saturate(1.2);border:1px solid rgba(230,214,170,.3);
 box-shadow:0 20px 70px rgba(0,0,0,.55),inset 0 0 0 5px rgba(255,248,225,.03);font-family:Georgia,"Iowan Old Style","Palatino Linotype",serif;color:#f3ecdd;pointer-events:auto}
.pe.on{display:block}.pe h2{font-weight:400;font-style:italic;font-size:32px;color:#fff6df;margin:0}
.pe .sub{font-style:italic;font-size:13.5px;color:#cdbf9b;margin:2px 0 14px}.pe .head{display:flex;justify-content:space-between;gap:20px;align-items:flex-start}
.pe .x{font:inherit;font-style:italic;color:#e8dcc0;background:transparent;border:1px solid rgba(230,214,170,.35);border-radius:999px;padding:7px 18px;cursor:pointer}.pe .x:hover{background:rgba(217,197,138,.18)}
.pe .tabs{display:flex;gap:8px;margin:0 0 16px}.pe .tab{font:inherit;font-style:italic;font-size:14px;color:#e8dcc0;background:transparent;border:1px solid rgba(230,214,170,.25);border-radius:999px;padding:8px 20px;cursor:pointer}
.pe .tab.on{background:rgba(217,197,138,.22);color:#fff6df;border-color:#d9c58a}
.pe .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.pe .it{padding:14px;border-radius:18px;background:rgba(20,18,12,.5);border:1px solid rgba(230,214,170,.24);display:flex;flex-direction:column;gap:8px}
.pe .it.lock{opacity:.5}
.pe .sw{height:74px;border-radius:12px;position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.pe .sw i{position:absolute;left:0;right:0;height:1px;background:rgba(255,255,255,.14)}
.pe .nm{font-size:18px;font-style:italic;color:#fff6df}.pe .lat{font-size:12px;font-style:italic;color:#b9ad8a;margin-top:-6px}
.pe .tags{display:flex;flex-wrap:wrap;gap:5px}.pe .tag{font-family:ui-monospace,Menlo,monospace;font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid rgba(230,214,170,.28);color:#e8dcc0}
.pe .tag.ok{border-color:#9fbf7a;color:#cfe6b4}.pe .tag.warn{border-color:#e6b95e;color:#f0d08a}.pe .tag.bad{border-color:#e58f6e;color:#f0ae96}
.pe .ds{font-size:12.5px;color:#cdbf9b;line-height:1.4;flex:1}
.pe .buy{display:flex;align-items:center;gap:8px;margin-top:4px}.pe .pr{font-family:ui-monospace,Menlo,monospace;font-size:15px;color:#fff;margin-right:auto}
.pe .btn{font:inherit;font-style:italic;font-size:13.5px;color:#2a2210;background:#d9c58a;border:0;border-radius:999px;padding:7px 18px;cursor:pointer}.pe .btn:hover{background:#ecd9a0}.pe .btn:disabled{opacity:.4;cursor:default}
.pe .st{font-family:ui-monospace,Menlo,monospace;color:#fff;background:transparent;border:1px solid rgba(230,214,170,.35);border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:14px}
.pe .qn{font-family:ui-monospace,Menlo,monospace;min-width:20px;text-align:center}
.pe .mi{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pe .ms{padding:15px 18px;border-radius:16px;background:rgba(20,18,12,.5);border:1px solid rgba(230,214,170,.24)}
.pe .ms.done{border-color:rgba(159,191,122,.6)}
.pe .ms .t{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:17px;font-style:italic;color:#fff6df}
.pe .ms .t b{font-family:ui-monospace,Menlo,monospace;font-style:normal;font-weight:400;font-size:13px;color:#e8dcc0}
.pe .ms .d{font-size:12.5px;color:#cdbf9b;font-style:italic;margin:3px 0 10px}
.pe .pb{height:7px;border-radius:7px;background:rgba(255,255,255,.1);overflow:hidden}.pe .pb i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#9fbf7a,#e3f1c0)}
.pe .ms.done .pb i{background:#9fbf7a}.pe .ms .ck{color:#9fbf7a;font-style:normal;margin-right:6px}
.pe .xp{margin-bottom:14px;padding:14px 18px;border-radius:16px;background:rgba(20,18,12,.45);border:1px solid rgba(230,214,170,.22);display:flex;gap:18px;align-items:center}
.pe .xp .lv{font-family:ui-monospace,Menlo,monospace;font-size:30px;color:#fff6df}.pe .xp .pb{flex:1}.pe .xp small{font-family:ui-monospace,Menlo,monospace;color:#cdbf9b;font-size:12px}
.pe .rw{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;font-style:italic;color:#b9ad8a}.pe .rw em{color:#9fbf7a}.pe .rw .btn{padding:4px 14px;font-size:12px}
.pe .foot{margin-top:12px;font-size:12px;font-style:italic;color:#9a8f72}

.pe .enc{display:grid;grid-template-columns:300px 1fr;gap:18px;min-height:520px}
.pe .el{display:flex;flex-direction:column;gap:6px;max-height:62vh;overflow:auto;padding-right:6px}
.pe .srch{font:inherit;font-style:italic;color:#fff6df;background:rgba(20,18,12,.55);border:1px solid rgba(230,214,170,.3);border-radius:999px;padding:8px 16px;width:100%;margin-bottom:10px;outline:none}
.pe .ei{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;cursor:pointer;border:1px solid transparent}.pe .ei:hover{background:rgba(255,248,225,.06)}
.pe .ei.on{background:rgba(217,197,138,.18);border-color:rgba(217,197,138,.5)}.pe .ei .sq{width:34px;height:22px;border-radius:6px;flex:none}
.pe .ei span{font-style:italic;font-size:14px;color:#f3ecdd;flex:1}.pe .ei small{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#9a8f72}
.pe .dt{padding:18px 22px;border-radius:18px;background:rgba(20,18,12,.45);border:1px solid rgba(230,214,170,.22);max-height:62vh;overflow:auto}
.pe .dt h3{margin:0;font-weight:400;font-style:italic;font-size:28px;color:#fff6df}.pe .dt .lat{font-style:italic;color:#b9ad8a;font-size:13px;margin:2px 0 10px}
.pe .dt h4{margin:16px 0 6px;font-weight:400;font-style:italic;font-size:13.5px;color:#9fbf7a}
.pe .rg{position:relative;height:8px;border-radius:8px;background:rgba(255,255,255,.1);margin:8px 0 4px}.pe .rg .z{position:absolute;top:0;bottom:0;background:rgba(159,191,122,.5);border-radius:8px}.pe .rg .i{position:absolute;top:-2px;width:2px;height:12px;background:#d9c58a}.pe .rg .m{position:absolute;top:-4px;width:3px;height:16px;background:#fff6df;border-radius:2px}
.pe .rgl{display:flex;justify-content:space-between;font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#cdbf9b;margin-bottom:8px}
.pe .kv{display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid rgba(230,214,170,.14)}.pe .kv span{font-style:italic;color:#cdbf9b}.pe .kv b{font-family:ui-monospace,Menlo,monospace;font-weight:400;color:#fff;text-align:right}
.pe .ev{font-size:12px;font-style:italic;color:#b9ad8a;margin:4px 0}.pe .tip{font-size:13px;color:#e8dcc0;margin:4px 0;line-height:1.45}
.pe .inv2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.pe .card{padding:16px 18px;border-radius:16px;background:rgba(20,18,12,.45);border:1px solid rgba(230,214,170,.22)}
.pe .card h3{margin:0 0 10px;font-weight:400;font-style:italic;font-size:15px;color:#9fbf7a}
.pe .row2{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(230,214,170,.14);font-size:13px}.pe .row2 span{font-style:italic;color:#e8dcc0}.pe .row2 b{font-family:ui-monospace,Menlo,monospace;font-weight:400;color:#fff}
.pe .eqr{padding:8px 0;border-bottom:1px solid rgba(230,214,170,.14)}.pe .eqr .t{display:flex;justify-content:space-between;align-items:center;font-size:13.5px;font-style:italic;color:#fff6df}
.pe .sw2{font:inherit;font-size:11px;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 12px;cursor:pointer;background:transparent}
.pe .sw2.on{color:#cfe6b4;border:1px solid #9fbf7a}.pe .sw2.off{color:#f0ae96;border:1px solid #e58f6e}
.pe .mini{height:4px;border-radius:4px;background:rgba(255,255,255,.1);margin-top:4px;overflow:hidden}.pe .mini i{display:block;height:100%}
.pe .stat{display:flex;gap:18px;flex-wrap:wrap}.pe .stat div{font-style:italic;font-size:12px;color:#cdbf9b}.pe .stat b{display:block;font-family:ui-monospace,Menlo,monospace;font-style:normal;font-weight:400;font-size:22px;color:#fff6df}
#toast{position:absolute;left:50%;top:28px;transform:translateX(-50%);padding:11px 24px;border-radius:999px;font-family:Georgia,serif;font-style:italic;font-size:14px;color:#fff6df;background:rgba(36,30,20,.88);border:1px solid rgba(230,214,170,.4);backdrop-filter:blur(10px);opacity:0;transition:opacity .35s;pointer-events:none}
#toast.on{opacity:1}#toast.bad{border-color:#e58f6e}
@media(max-width:900px){.pe .enc,.pe .inv2{grid-template-columns:1fr}.pe .grid{grid-template-columns:repeat(2,1fr)}.pe .mi{grid-template-columns:1fr}}`;
  document.head.append(st);
  const mk = (id: string) => { const d = document.createElement('div'); d.className = 'pe'; d.id = id; host.append(d); return d; };
  const shopEl = mk('shopp'), misEl = mk('misp'), encEl = mk('encp'), invEl = mk('invp');
  const toastEl = document.createElement('div'); toastEl.id = 'toast'; host.append(toastEl);
  let tt: ReturnType<typeof setTimeout> | undefined;
  const toast = (m: string, bad = false) => { toastEl.textContent = m; toastEl.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => { toastEl.className = ''; }, 3200); };
  let tab: 'fish' | 'plant' | 'hard' = 'fish'; let open: 'shop' | 'missions' | 'encyclo' | 'inventory' | null = null;
  const qty = new Map<string, number>();

  const swatch = (cols: string[]) => `<div class="sw" style="background:linear-gradient(135deg,${cols.join(',')})"><i style="top:30%"></i><i style="top:62%"></i></div>`;

  function fishCard(s: SpeciesDef, t: Tank, g: Game): string {
    const wrong = s.water !== t.waterType; const locked = !hasUnlocked(g, s.lvl); const w = t.water;
    const tOk = w.temp >= s.temp[0] && w.temp <= s.temp[2]; const pOk = !s.ph || (w.ph >= s.ph[0] - 0.2 && w.ph <= s.ph[1] + 0.2);
    const compat = wrong ? ['bad', s.water === 'salt' ? 'eau de mer' : 'eau douce'] : !tOk ? ['warn', 'température hors plage'] : !pOk ? ['warn', 'pH hors plage'] : ['ok', 'compatible avec ce bac'];
    const n = qty.get(s.id) ?? (s.school >= 6 ? 6 : 1);
    const c = s.look.cols;
    return `<div class="it${wrong || locked ? ' lock' : ''}">${swatch([c.top, c.mid, c.low])}<div class="nm">${s.fr}</div><div class="lat">${s.latin}</div>
      <div class="tags"><span class="tag">${f1(s.adult)} cm</span><span class="tag">${s.temp[0]}–${s.temp[2]} °C</span>${s.ph ? `<span class="tag">pH ${s.ph[0]}–${s.ph[1]}</span>` : ''}${s.school >= 4 ? `<span class="tag">banc ≥ ${s.school}</span>` : ''}${s.predator ? '<span class="tag bad">prédateur</span>' : ''}${locked ? `<span class="tag warn">niveau ${s.lvl}</span>` : ''}<span class="tag ${compat[0]}">${compat[1]}</span></div>
      <div class="ds">${s.desc}</div>
      <div class="buy"><span class="pr" data-p="${s.id}">${eur(s.price * n)}</span><button class="st" data-a="m" data-id="${s.id}">−</button><span class="qn">${n}</span><button class="st" data-a="p" data-id="${s.id}">+</button><button class="btn" data-a="fish" data-id="${s.id}" ${locked || wrong ? 'disabled' : ''}>Acheter</button></div></div>`;
  }

  function renderShop() {
    const g = getG(), t = getTank();
    let items = '';
    if (tab === 'fish') items = SPECIES.filter((s) => s.water === t.waterType).map((s) => fishCard(s, t, g)).join('');
    else if (tab === 'plant') items = PLANTS.filter((p) => p.water === t.waterType).map((p) => {
      const lk = !hasUnlocked(g, p.lvl);
      return `<div class="it${lk ? ' lock' : ''}">${swatch(p.c)}<div class="nm">${p.fr}</div><div class="lat">${p.latin}</div><div class="tags"><span class="tag">${p.maxH} cm max</span><span class="tag">lumière ${'●'.repeat(Math.ceil(p.light * 4))}${'○'.repeat(4 - Math.ceil(p.light * 4))}</span>${lk ? `<span class="tag warn">niveau ${p.lvl}</span>` : ''}</div><div class="ds">${p.desc}</div>
      <div class="buy"><span class="pr">${eur(p.price)}</span><button class="btn" data-a="plant" data-id="${p.id}" ${lk ? 'disabled' : ''}>Planter</button></div></div>`;
    }).join('');
    else items = HARDSCAPE.filter((d) => d.water === 'both' || d.water === t.waterType).map((d) => {
      const lk = !hasUnlocked(g, d.lvl);
      return `<div class="it${lk ? ' lock' : ''}">${swatch(d.pal)}<div class="nm">${d.fr}</div>${lk ? `<div class="tags"><span class="tag warn">niveau ${d.lvl}</span></div>` : ''}<div class="ds">${d.desc}</div>
      <div class="buy" style="flex-wrap:wrap">${d.sizes.map((z, i) => `<button class="btn" data-a="hard" data-id="${d.id}" data-i="${i}" ${lk ? 'disabled' : ''}>${z.label} · ${eur(z.price)}</button>`).join('')}</div></div>`;
    }).join('');
    shopEl.innerHTML = `<div class="head"><div><h2>Boutique</h2><div class="sub">Budget ${eur(g.money)} · niveau ${level(g)} · ${t.name} (eau ${t.waterType === 'salt' ? 'de mer' : 'douce'}, ${f1(t.water.temp)} °C, pH ${t.water.ph.toFixed(2).replace('.', ',')})</div></div><button class="x" data-a="close">Fermer · S</button></div>
      <div class="tabs"><button class="tab${tab === 'fish' ? ' on' : ''}" data-a="tab" data-id="fish">Poissons</button><button class="tab${tab === 'plant' ? ' on' : ''}" data-a="tab" data-id="plant">Plantes</button><button class="tab${tab === 'hard' ? ' on' : ''}" data-a="tab" data-id="hard">Roches &amp; bois</button></div>
      <div class="grid">${items}</div><div class="foot">Les achats modifient réellement le bac : un poisson acheté apparaît dans la scène.</div>`;
  }

  shopEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (!b) return;
    const a = b.dataset.a, id = b.dataset.id ?? ''; const g = getG(), t = getTank();
    const scroll = shopEl.scrollTop;
    if (a === 'close') api.shop(false);
    else if (a === 'tab') { tab = id as typeof tab; renderShop(); shopEl.scrollTop = 0; }
    else if (a === 'm' || a === 'p') { const s = SPECIES.find((x) => x.id === id)!; const n0 = qty.get(id) ?? (s.school >= 6 ? 6 : 1); qty.set(id, Math.max(1, Math.min(30, n0 + (a === 'p' ? 1 : -1)))); renderShop(); shopEl.scrollTop = scroll; }
    else {
      const r = a === 'fish' ? buyFish(g, t, id, qty.get(id) ?? (SPECIES.find((x) => x.id === id)!.school >= 6 ? 6 : 1), true) : a === 'plant' ? addPlant(g, t, id) : addHardscape(g, t, id, +(b.dataset.i ?? 0));
      toast(r.msg, !r.ok); renderShop(); shopEl.scrollTop = scroll;
    }
  });
  misEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (!b) return;
    if (b.dataset.a === 'close') { api.missions(false); return; }
    if (b.dataset.a === 'claim') { const g = getG(), id = 'm:' + b.dataset.id; if (g.ach.includes(id)) return; g.ach.push(id); awardXP(g, +b.dataset.xp!, 'mission accomplie'); earn(g, +b.dataset.eur!); toast(`Récompense reçue : ${b.dataset.xp} XP et ${b.dataset.eur} €`); const sc = misEl.scrollTop; renderMis(); misEl.scrollTop = sc; }
  });

  interface M { id: string; t: string; d: string; v: number; goal: number; unit?: string; xp: number; eur: number }
  // Récompenses PROPOSÉES (à ajuster) : l'XP fait monter de niveau, l'argent est un bonus modeste.
  const REW: Record<string, [number, number]> = { cycle: [60, 50], banc: [40, 30], stable: [80, 60], propre: [50, 40], naissance: [70, 50], commu: [40, 30], jardin: [30, 25], pertes: [60, 40], pop: [100, 80], nitrates: [20, 10] };
  function renderMis() {
    const g = getG(), t = getTank(); const lessonList = g.emptyStart ? lessons(g, t).map((l) => ({ ...l, t: l.t, d: `${l.d} <i>Vous apprendrez : ${l.apprend}</i>` })) : [];
    const list = [...lessonList, ...(() => {
      const alive = t.fish.filter((x) => x.state !== 'dead'); const neon = alive.filter((x) => x.sp === 'neon' && x.health > 80).length;
      const plants = t.items.filter((i) => i.kind === 'plant').length; const sp = new Set(alive.map((x) => x.sp)).size;
      return [
        { id: 'cycle', xp: REW.cycle[0], eur: REW.cycle[1], t: 'Premier cycle', d: 'Faire s’installer les bactéries nitrifiantes : ammonium et nitrites à zéro, nitrates présents.', v: t.stats.cycled ? 1 : 0, goal: 1 },
        { id: 'banc', xp: REW.banc[0], eur: REW.banc[1], t: 'Banc harmonieux', d: 'Entretenir 12 néons en bonne santé (plus de 80 %).', v: neon, goal: 12 },
        { id: 'stable', xp: REW.stable[0], eur: REW.stable[1], t: 'Eau stable', d: 'Garder une eau stable pendant 14 jours.', v: t.stats.stableDays, goal: 14, unit: ' j' },
        { id: 'propre', xp: REW.propre[0], eur: REW.propre[1], t: 'Bac impeccable', d: 'Tenir le bac propre pendant 7 jours.', v: t.stats.cleanDays, goal: 7, unit: ' j' },
        { id: 'naissance', xp: REW.naissance[0], eur: REW.naissance[1], t: 'Première naissance', d: 'Voir naître un alevin dans le bac.', v: Math.min(1, t.stats.births), goal: 1 },
        { id: 'commu', xp: REW.commu[0], eur: REW.commu[1], t: 'Communauté', d: 'Faire cohabiter 6 espèces différentes.', v: sp, goal: 6 },
        { id: 'jardin', xp: REW.jardin[0], eur: REW.jardin[1], t: 'Jardin dense', d: 'Planter 20 plantes.', v: plants, goal: 20 },
        { id: 'pertes', xp: REW.pertes[0], eur: REW.pertes[1], t: 'Aucune perte', d: 'Aucun poisson mort depuis la création du bac.', v: t.stats.deaths === 0 ? 1 : 0, goal: 1 },
        { id: 'pop', xp: REW.pop[0], eur: REW.pop[1], t: 'Grande population', d: 'Atteindre 60 poissons simultanés.', v: t.stats.maxPop, goal: 60 },
        { id: 'nitrates', xp: REW.nitrates[0], eur: REW.nitrates[1], t: 'Nitrates maîtrisés', d: 'Nitrates sous 10 mg/L en ce moment.', v: t.water.no3 < 10 ? 1 : 0, goal: 1 },
      ] as M[];
    })()];
    const lv = level(g), lo = LEVELS[lv - 1] ?? 0, hi = LEVELS[lv] ?? lo; const pct = hi > lo ? Math.min(100, (g.xp - lo) / (hi - lo) * 100) : 100;
    const done = list.filter((m) => m.v >= m.goal).length;
    misEl.innerHTML = `<div class="head"><div><h2>Missions</h2><div class="sub">${done} accomplies sur ${list.length} · ${t.name}</div></div><button class="x" data-a="close">Fermer · M</button></div>
      <div class="xp"><span class="lv">Niv. ${lv}</span><div class="pb"><i style="width:${pct}%"></i></div><small>${hi > lo ? `${Math.round(g.xp)} / ${hi} XP` : `${Math.round(g.xp)} XP · niveau max`}</small></div>
      <div class="mi">${list.map((m) => { const ok = m.v >= m.goal; const p = Math.min(100, m.v / m.goal * 100); return `<div class="ms${ok ? ' done' : ''}"><div class="t"><span>${ok ? '<span class="ck">✓</span>' : ''}${m.t}</span><b>${m.goal === 1 ? (ok ? 'accomplie' : 'en cours') : `${Math.min(m.v, m.goal)} / ${m.goal}${m.unit ?? ''}`}</b></div><div class="d">${m.d}</div><div class="pb"><i style="width:${p}%"></i></div><div class="rw"><span>Récompense : ${m.xp} XP · ${m.eur} €</span>${g.ach.includes('m:' + m.id) ? '<em>réclamée</em>' : `<button class="btn" data-a="claim" data-id="${m.id}" data-xp="${m.xp}" data-eur="${m.eur}" ${ok ? '' : 'disabled'}>Réclamer</button>`}</div></div>`; }).join('')}</div>
      <div class="foot">Progression calculée depuis l’état réel du bac. Les récompenses sont des propositions à ajuster.</div>`;
    void levelOf;
  }


  // ── Encyclopédie ──
  let eSel = 'neon', eFilter: 'all' | 'fish' | 'plant' | 'other' = 'all', eQ = '';
  const STAT: Record<string, [string, string]> = { verified: ['vérifiée', 'ok'], provisional: ['à vérifier', 'warn'], unknown: ['inconnue', 'bad'] };
  const rangeBar = (lo: number, id: number, hi: number, min: number, max: number, cur: number, unit: string, dec = 1) => {
    const P = (v: number) => Math.max(0, Math.min(100, (v - min) / (max - min) * 100));
    return `<div class="rg"><span class="z" style="left:${P(lo)}%;width:${P(hi) - P(lo)}%"></span><span class="i" style="left:${P(id)}%"></span><span class="m" style="left:calc(${P(cur)}% - 1px)"></span></div><div class="rgl"><span>${lo.toFixed(dec)}${unit}</span><span>idéal ${id.toFixed(dec)}${unit} · bac ${cur.toFixed(dec)}${unit}</span><span>${hi.toFixed(dec)}${unit}</span></div>`;
  };
  function encEntries() {
    const t = getTank();
    const fish = SPECIES.map((x) => ({ id: x.id, fr: x.fr, kind: 'fish', cols: [x.look.cols.top, x.look.cols.mid, x.look.cols.low], tag: x.water === 'salt' ? 'mer' : 'douce', play: true }));
    const plants = PLANTS.map((x) => ({ id: 'p:' + x.id, fr: x.fr, kind: 'plant', cols: x.c, tag: x.water === 'salt' ? 'mer' : 'douce', play: true }));
    const other = CATALOGUE.filter((c) => !SPECIES.some((x) => x.id === c.id) && !PLANTS.some((x) => x.id === c.id)).map((c) => ({ id: 'c:' + c.id, fr: c.fr, kind: 'other', cols: ['#3a4a52', '#5b7480'], tag: 'catalogue', play: false }));
    void t;
    return [...fish, ...plants, ...other].filter((e) => (eFilter === 'all' || e.kind === eFilter) && e.fr.toLowerCase().includes(eQ.toLowerCase()));
  }
  function detail(): string {
    const t = getTank(); const w = t.water; const alive = t.fish.filter((f) => f.state !== 'dead');
    if (eSel.startsWith('p:')) {
      const p = PLANTS.find((x) => x.id === eSel.slice(2)); if (!p) return '';
      const n = t.items.filter((i) => i.kind === 'plant' && i.def === p.id).length;
      return `<h3>${p.fr}</h3><div class="lat">${p.latin}</div><div class="tags"><span class="tag">${p.type}</span><span class="tag">${p.water === 'salt' ? 'eau de mer' : 'eau douce'}</span><span class="tag ${n ? 'ok' : ''}">${n} dans ce bac</span></div>
        <h4>Description</h4><div class="tip">${p.desc}</div><h4>Besoins</h4>
        <div class="kv"><span>Hauteur maximale</span><b>${p.maxH} cm</b></div><div class="kv"><span>Besoin en lumière</span><b>${(p.light * 100).toFixed(0)} %</b></div><div class="kv"><span>Dépendance au CO₂</span><b>${(p.co2 * 100).toFixed(0)} %</b></div><div class="kv"><span>Gourmandise en nutriments</span><b>${(p.feed * 100).toFixed(0)} %</b></div><div class="kv"><span>Prix</span><b>${eur(p.price)}</b></div>`;
    }
    if (eSel.startsWith('c:')) {
      const c = CATALOGUE.find((x) => x.id === eSel.slice(2)); if (!c) return '';
      return `<h3>${c.fr}</h3><div class="lat">${c.taxon}</div><div class="tags"><span class="tag warn">pas encore jouable</span><span class="tag">${c.kind}</span><span class="tag">${c.medium === 'salt' ? 'eau de mer' : c.medium === 'fresh' ? 'eau douce' : 'saumâtre'}</span></div>
        <h4>Note</h4><div class="tip">${c.note}</div>${c.adultCm ? `<div class="kv"><span>Taille adulte</span><b>${c.adultCm[0]}–${c.adultCm[1]} cm</b></div>` : ''}${c.tempC ? `<div class="kv"><span>Température</span><b>${c.tempC[0]}–${c.tempC[1]} °C</b></div>` : ''}
        <div class="ev">Fiche du catalogue de travail du référentiel : elle ne sera activée dans le jeu qu’une fois ses données validées.</div>`;
    }
    const s = SPECIES.find((x) => x.id === eSel) ?? SPECIES[0]; const meta = SPECIES_META.find((m) => m.id === s.id); const st = STAT[meta?.status ?? 'unknown'];
    const n = alive.filter((f) => f.sp === s.id).length; const c = s.look.cols;
    const EAT: Record<string, string> = { flakes: 'flocons', micro: 'micro-granulés', pellets: 'granulés', frozen: 'surgelé', live: 'proies vivantes', algae: 'algues', wafer: 'pastilles', veg: 'légumes' };
    return `<div class="sw" style="background:linear-gradient(135deg,${c.top},${c.mid},${c.low});height:60px;margin-bottom:12px"><i style="top:35%"></i><i style="top:68%"></i></div>
      <h3>${s.fr}</h3><div class="lat">${s.latin} · ${s.family} · ${s.origin}</div>
      <div class="tags"><span class="tag ${st[1]}">fiche ${st[0]}</span><span class="tag">${s.water === 'salt' ? 'eau de mer' : 'eau douce'}</span><span class="tag ${n ? 'ok' : ''}">${n} dans ce bac</span>${s.predator ? '<span class="tag bad">prédateur</span>' : ''}<span class="tag">niveau ${s.lvl}</span></div>
      <h4>Description</h4><div class="tip">${s.desc}</div>
      <h4>Température</h4>${rangeBar(s.temp[0], s.temp[1], s.temp[2], 14, 34, w.temp, ' °C')}
      ${s.sal ? `<h4>Salinité</h4>${rangeBar(s.sal[0], (s.sal[0] + s.sal[1]) / 2, s.sal[1], 0, 40, w.sal, ' ‰')}` : `<h4>pH</h4>${rangeBar(s.ph[0], (s.ph[0] + s.ph[1]) / 2, s.ph[1], 5, 9, w.ph, '', 2)}`}
      <h4>Mode de vie</h4>
      <div class="kv"><span>Taille adulte</span><b>${f1(s.adult)} cm</b></div><div class="kv"><span>Durée de vie</span><b>${s.life} ans</b></div><div class="kv"><span>Comportement</span><b>${s.school >= 4 ? `banc ≥ ${s.school}` : 'solitaire ou couple'} · agressivité ${(s.aggr * 100).toFixed(0)} %</b></div>
      <div class="kv"><span>Alimentation</span><b>${s.eats.map((e) => EAT[e] ?? e).join(', ')}</b></div><div class="kv"><span>Reproduction</span><b>${s.repro.type === 'none' ? 'non simulée' : s.repro.type}${s.repro.implemented ? '' : ' (non implémentée)'}</b></div><div class="kv"><span>Prix</span><b>${eur(s.price)}</b></div>
      ${s.tips.length ? `<h4>Conseils</h4>${s.tips.map((x) => `<div class="tip">· ${x}</div>`).join('')}` : ''}
      <h4>Sources</h4>${(meta?.evidence ?? []).map((e) => `<div class="ev">${e.source} — ${e.field} (confiance ${e.confidence === 'high' ? 'haute' : e.confidence === 'medium' ? 'moyenne' : 'faible'})</div>`).join('') || '<div class="ev">Aucune source enregistrée.</div>'}`;
  }
  function renderEnc(keepList = false) {
    const list = encEntries();
    const items = list.map((e) => `<div class="ei${e.id === eSel ? ' on' : ''}" data-a="sel" data-id="${e.id}"><div class="sq" style="background:linear-gradient(135deg,${e.cols.join(',')})"></div><span>${e.fr}</span><small>${e.tag}</small></div>`).join('');
    if (keepList) { encEl.querySelector('.el')!.innerHTML = items; encEl.querySelector('.dt')!.innerHTML = detail(); return; }
    const FILT: [string, string][] = [['all', 'Tout'], ['fish', 'Poissons'], ['plant', 'Plantes'], ['other', 'Catalogue']];
    encEl.innerHTML = `<div class="head"><div><h2>Encyclopédie</h2><div class="sub">${SPECIES.length} poissons et ${PLANTS.length} plantes jouables · ${CATALOGUE.filter((c) => !SPECIES.some((x) => x.id === c.id) && !PLANTS.some((x) => x.id === c.id)).length} fiches au catalogue · plages comparées à l’eau de votre bac</div></div><button class="x" data-a="close">Fermer · E</button></div>
      <div class="tabs">${FILT.map(([k, l]) => `<button class="tab${eFilter === k ? ' on' : ''}" data-a="filt" data-id="${k}">${l}</button>`).join('')}</div>
      <div class="enc"><div><input class="srch" placeholder="Rechercher…" value="${eQ}" data-a="q"/><div class="el">${items}</div></div><div class="dt">${detail()}</div></div>
      <div class="foot">Toutes les fiches sont « à vérifier » : aucune donnée n’est encore confirmée par une source originale.</div>`;
  }
  encEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (!b) return; const a = b.dataset.a;
    if (a === 'close') api.encyclo(false); else if (a === 'sel') { eSel = b.dataset.id!; renderEnc(true); } else if (a === 'filt') { eFilter = b.dataset.id as typeof eFilter; renderEnc(); }
  });
  encEl.addEventListener('input', (e) => { const el = e.target as HTMLInputElement; if (el.dataset.a === 'q') { eQ = el.value; renderEnc(true); } });

  // ── Inventaire ──
  function renderInv() {
    const g = getG(), t = getTank();
    const names = new Map<string, { fr: string; unit: string }>(); for (const c of CONSUMABLES) names.set(c.id, { fr: c.fr, unit: c.unit }); for (const f of FOODS) names.set(f.id, { fr: f.fr, unit: 'g' });
    const stock = Object.entries(g.inv).filter(([, v]) => v > 0).map(([k, v]) => ({ k, fr: names.get(k)?.fr ?? k, unit: names.get(k)?.unit ?? '', v })).sort((a, b) => a.fr.localeCompare(b.fr));
    const eq = t.items.filter((i) => i.kind === 'equip' && i.eq);
    const decor = new Map<string, number>(); for (const i of t.items) if (i.kind !== 'equip') { const nm = i.kind === 'plant' ? PLANTS.find((p) => p.id === i.def)?.fr : HARDSCAPE.find((h2) => h2.id === i.def)?.fr; const k = nm ?? i.def; decor.set(k, (decor.get(k) ?? 0) + 1); }
    const wc = (v: number) => (v < 0.5 ? '#9fbf7a' : v < 0.8 ? '#e6b95e' : '#e58f6e');
    const alive = t.fish.filter((f) => f.state !== 'dead').length;
    invEl.innerHTML = `<div class="head"><div><h2>Inventaire</h2><div class="sub">${t.name} · stock, matériel installé et décor</div></div><button class="x" data-a="close">Fermer · I</button></div>
      <div class="card" style="margin-bottom:14px"><div class="stat"><div><b>${eur(g.money)}</b>Budget</div><div><b>${eur(g.ledger.spent)}</b>Dépensé</div><div><b>${eur(g.ledger.earned)}</b>Gagné</div><div><b>${eur(g.ledger.power)}</b>Électricité</div><div><b>${alive}</b>Poissons</div><div><b>${eq.length}</b>Équipements</div><div><b>${t.items.length - eq.length}</b>Éléments de décor</div></div></div>
      <div class="inv2"><div class="card"><h3>Stock · consommables et nourriture</h3>${stock.length ? stock.map((x) => `<div class="row2"><span>${x.fr}</span><b>${x.v >= 100 ? Math.round(x.v) : f1(x.v)} ${x.unit}</b></div>`).join('') : '<div class="ev">Rien en stock.</div>'}</div>
      <div><div class="card" style="margin-bottom:14px"><h3>Équipement installé</h3>${eq.length ? eq.map((i) => { const e = i.eq!, d = eqById(i.def); const bad = e.broken; return `<div class="eqr"><div class="t"><span>${d.fr}</span><button class="sw2 ${e.on ? 'on' : 'off'}" data-a="eq" data-id="${i.uid}">${bad ? 'en panne' : e.on ? 'en marche' : 'arrêté'}</button></div><div class="ev">${Math.round(e.hours)} h · usure ${(e.wear * 100).toFixed(0)} %${e.clog > 0.02 ? ` · colmatage ${(e.clog * 100).toFixed(0)} %` : ''}${e.setpoint ? ` · consigne ${f1(e.setpoint)} °C` : ''}</div><div class="mini"><i style="width:${Math.min(100, e.wear * 100)}%;background:${wc(e.wear)}"></i></div></div>`; }).join('') : '<div class="ev">Aucun équipement.</div>'}</div>
      <div class="card"><h3>Décor et plantes</h3>${[...decor.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row2"><span>${k}</span><b>× ${v}</b></div>`).join('') || '<div class="ev">Aucun décor.</div>'}</div></div></div>
      <div class="foot">Le matériel s’use et se colmate : un filtre à plus de 80 % de colmatage doit être nettoyé.</div>`;
  }
  invEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (!b) return; const a = b.dataset.a;
    if (a === 'close') api.inventory(false); else if (a === 'eq') { const sc = invEl.scrollTop; toggleEquip(getTank(), b.dataset.id!); renderInv(); invEl.scrollTop = sc; }
  });

  const api: Panels = {
    get open() { return open; },
    shop(show) { const on = show ?? open !== 'shop'; this.closeAll(); if (on) { onOpen(); open = 'shop'; shopEl.classList.add('on'); renderShop(); } },
    missions(show) { const on = show ?? open !== 'missions'; this.closeAll(); if (on) { onOpen(); open = 'missions'; misEl.classList.add('on'); renderMis(); } },
    encyclo(show) { const on = show ?? open !== 'encyclo'; this.closeAll(); if (on) { onOpen(); open = 'encyclo'; encEl.classList.add('on'); renderEnc(); } },
    inventory(show) { const on = show ?? open !== 'inventory'; this.closeAll(); if (on) { onOpen(); open = 'inventory'; invEl.classList.add('on'); renderInv(); } },
    closeAll() { open = null; for (const el of [shopEl, misEl, encEl, invEl]) el.classList.remove('on'); },
    tick() { if (open === 'missions') renderMis(); else if (open === 'inventory') { const sc = invEl.scrollTop; renderInv(); invEl.scrollTop = sc; } },
  };
  return api;
}
