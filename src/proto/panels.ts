// Boutique et missions — direction E (Rivière + Atelier), branchées sur la vraie simulation.
// Les achats appellent les mêmes fonctions que le jeu (buyFish, addPlant, addHardscape) :
// un poisson ou une plante achetés apparaissent aussitôt dans la scène 3D.
import type { Game, Tank } from '../core/types';
import { SPECIES, type SpeciesDef } from '../data/species';
import { HARDSCAPE, PLANTS } from '../data/materials';
import { addHardscape, addPlant, buyFish, hasUnlocked, level, levelOf, LEVELS } from '../sim/game';

const eur = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? 2 : 0 }) + ' €';
const f1 = (v: number) => v.toFixed(1).replace('.', ',');

export interface Panels { shop(show?: boolean): void; missions(show?: boolean): void; closeAll(): void; readonly open: 'shop' | 'missions' | null; tick(): void }

export function makePanels(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void): Panels {
  const st = document.createElement('style');
  st.textContent = `
.pe{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1180px,94vw);max-height:90vh;overflow:auto;display:none;padding:24px 30px 22px;border-radius:28px;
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
.pe .foot{margin-top:12px;font-size:12px;font-style:italic;color:#9a8f72}
#toast{position:absolute;left:50%;top:28px;transform:translateX(-50%);padding:11px 24px;border-radius:999px;font-family:Georgia,serif;font-style:italic;font-size:14px;color:#fff6df;background:rgba(36,30,20,.88);border:1px solid rgba(230,214,170,.4);backdrop-filter:blur(10px);opacity:0;transition:opacity .35s;pointer-events:none}
#toast.on{opacity:1}#toast.bad{border-color:#e58f6e}
@media(max-width:900px){.pe .grid{grid-template-columns:repeat(2,1fr)}.pe .mi{grid-template-columns:1fr}}`;
  document.head.append(st);
  const mk = (id: string) => { const d = document.createElement('div'); d.className = 'pe'; d.id = id; host.append(d); return d; };
  const shopEl = mk('shopp'), misEl = mk('misp');
  const toastEl = document.createElement('div'); toastEl.id = 'toast'; host.append(toastEl);
  let tt: ReturnType<typeof setTimeout> | undefined;
  const toast = (m: string, bad = false) => { toastEl.textContent = m; toastEl.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => { toastEl.className = ''; }, 3200); };
  let tab: 'fish' | 'plant' | 'hard' = 'fish'; let open: 'shop' | 'missions' | null = null;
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
  misEl.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-a="close"]')) api.missions(false); });

  interface M { t: string; d: string; v: number; goal: number; unit?: string }
  function renderMis() {
    const g = getG(), t = getTank(); const list = (() => {
      const alive = t.fish.filter((x) => x.state !== 'dead'); const neon = alive.filter((x) => x.sp === 'neon' && x.health > 80).length;
      const plants = t.items.filter((i) => i.kind === 'plant').length; const sp = new Set(alive.map((x) => x.sp)).size;
      return [
        { t: 'Premier cycle', d: 'Faire s’installer les bactéries nitrifiantes : ammonium et nitrites à zéro, nitrates présents.', v: t.stats.cycled ? 1 : 0, goal: 1 },
        { t: 'Banc harmonieux', d: 'Entretenir 12 néons en bonne santé (plus de 80 %).', v: neon, goal: 12 },
        { t: 'Eau stable', d: 'Garder une eau stable pendant 14 jours.', v: t.stats.stableDays, goal: 14, unit: ' j' },
        { t: 'Bac impeccable', d: 'Tenir le bac propre pendant 7 jours.', v: t.stats.cleanDays, goal: 7, unit: ' j' },
        { t: 'Première naissance', d: 'Voir naître un alevin dans le bac.', v: Math.min(1, t.stats.births), goal: 1 },
        { t: 'Communauté', d: 'Faire cohabiter 6 espèces différentes.', v: sp, goal: 6 },
        { t: 'Jardin dense', d: 'Planter 20 plantes.', v: plants, goal: 20 },
        { t: 'Aucune perte', d: 'Aucun poisson mort depuis la création du bac.', v: t.stats.deaths === 0 ? 1 : 0, goal: 1 },
        { t: 'Grande population', d: 'Atteindre 60 poissons simultanés.', v: t.stats.maxPop, goal: 60 },
        { t: 'Nitrates maîtrisés', d: 'Nitrates sous 10 mg/L en ce moment.', v: t.water.no3 < 10 ? 1 : 0, goal: 1 },
      ] as M[];
    })();
    const lv = level(g), lo = LEVELS[lv - 1] ?? 0, hi = LEVELS[lv] ?? lo; const pct = hi > lo ? Math.min(100, (g.xp - lo) / (hi - lo) * 100) : 100;
    const done = list.filter((m) => m.v >= m.goal).length;
    misEl.innerHTML = `<div class="head"><div><h2>Missions</h2><div class="sub">${done} accomplies sur ${list.length} · ${t.name}</div></div><button class="x" data-a="close">Fermer · M</button></div>
      <div class="xp"><span class="lv">Niv. ${lv}</span><div class="pb"><i style="width:${pct}%"></i></div><small>${hi > lo ? `${Math.round(g.xp)} / ${hi} XP` : `${Math.round(g.xp)} XP · niveau max`}</small></div>
      <div class="mi">${list.map((m) => { const ok = m.v >= m.goal; const p = Math.min(100, m.v / m.goal * 100); return `<div class="ms${ok ? ' done' : ''}"><div class="t"><span>${ok ? '<span class="ck">✓</span>' : ''}${m.t}</span><b>${m.goal === 1 ? (ok ? 'accomplie' : 'en cours') : `${Math.min(m.v, m.goal)} / ${m.goal}${m.unit ?? ''}`}</b></div><div class="d">${m.d}</div><div class="pb"><i style="width:${p}%"></i></div></div>`; }).join('')}</div>
      <div class="foot">Progression calculée depuis l’état réel du bac. Les récompenses (XP, argent) restent à définir avec toi.</div>`;
    void levelOf;
  }

  const api: Panels = {
    get open() { return open; },
    shop(show) { const on = show ?? open !== 'shop'; this.closeAll(); if (on) { onOpen(); open = 'shop'; shopEl.classList.add('on'); renderShop(); } },
    missions(show) { const on = show ?? open !== 'missions'; this.closeAll(); if (on) { onOpen(); open = 'missions'; misEl.classList.add('on'); renderMis(); } },
    closeAll() { open = null; shopEl.classList.remove('on'); misEl.classList.remove('on'); },
    tick() { if (open === 'missions') renderMis(); },
  };
  return api;
}
