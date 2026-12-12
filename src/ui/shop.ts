import { eur, fmt } from '../core/util';
import { CONSUMABLES, EQUIPMENT, FOODS, type EqDef } from '../data/equipment';
import { HARDSCAPE, PLANTS, SUBSTRATES, kgLabel } from '../data/materials';
import { SPECIES, type SpeciesDef } from '../data/species';
import { drawFishSprite, spriteFor } from '../render/fishsprite';
import { addEquipment, addHardscape, addPlant, buyFish, buyStock, hasUnlocked, installSubstrate, level } from '../sim/game';
import { app, say } from './ctx';
import { h, openSheet, toast } from './dom';

const waterOk = (w: string, t: string) => w === 'both' || w === t;
const lockTag = (lvl: number) => (hasUnlocked(app.g, lvl) ? null : h('span', { class: 'tag lock' }, `Niv. ${lvl}`));

function swatch(cols: string[]) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 64, 48); cols.forEach((col, i) => gr.addColorStop(i / Math.max(1, cols.length - 1), col));
  x.fillStyle = gr; x.beginPath(); x.roundRect(4, 6, 56, 36, 10); x.fill();
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.12)`; x.fillRect(6 + Math.random() * 50, 8 + Math.random() * 30, 2, 2); }
  return c;
}
export function fishThumb(sp: SpeciesDef, px = 56, hue = 0.5) {
  const s = spriteFor(sp, hue, 'm', px * 2);
  const c = document.createElement('canvas'); c.width = px * 2; c.height = Math.max(40, Math.round(px * 1.2));
  const x = c.getContext('2d')!; try { drawFishSprite(x, s, c.width / 2, c.height / 2, Math.min(1, (c.width - 8) / s.w), false, 0, 0, 0, 1); } catch { /* sprite */ }
  c.style.width = px + 'px'; c.style.height = c.height / 2 + 'px'; return c;
}

export function openShop(tab = 'fish') {
  const tabs = [['fish', 'Poissons'], ['plant', 'Plantes'], ['sub', 'Substrats'], ['hard', 'Roches & bois'], ['eq', 'Équipement'], ['cons', 'Produits'], ['food', 'Nourriture']];
  const tabBar = h('div', { class: 'tabs' });
  let cur = tab;
  openSheet('Boutique', (body) => {
    const render = () => {
      body.replaceChildren(); tabBar.replaceChildren(...tabs.map(([k, l]) => h('button', { class: 'tab' + (k === cur ? ' on' : ''), onClick: () => { cur = k; render(); body.scrollTop = 0; } }, l)));
      const t = app.tank(); const g = app.g;
      body.append(h('div', { class: 'hint' }, `Budget : ${eur(g.money)} · Niveau ${level(g)} · ${t.name} (eau ${t.waterType === 'salt' ? 'de mer' : 'douce'})`));
      if (cur === 'sub') {
        for (const s of SUBSTRATES) {
          const okw = waterOk(s.water, t.waterType);
          body.append(h('div', { class: 'card item' + (okw ? '' : ' lock') }, h('div', { class: 'thumb' }, swatch(s.grain)),
            h('div', { class: 'meta' }, h('b', null, s.fr), h('div', { class: 'hint' }, s.desc), h('div', { class: 'row wrap', style: { marginTop: '6px' } },
              h('span', { class: 'price' }, `${s.price.toFixed(2).replace('.', ',')} €/L`), lockTag(s.lvl), !okw && h('span', { class: 'tag bad' }, s.water === 'salt' ? 'eau de mer' : 'eau douce'),
              h('button', { class: 'btn sm', disabled: !okw, onClick: () => subDialog(s.id) }, 'Installer')))));
        }
      } else if (cur === 'hard') {
        for (const d of HARDSCAPE) {
          const okw = waterOk(d.water, t.waterType);
          body.append(h('div', { class: 'card item' + (okw ? '' : ' lock') }, h('div', { class: 'thumb' }, swatch(d.pal)),
            h('div', { class: 'meta' }, h('b', null, d.fr), h('div', { class: 'hint' }, d.desc), h('div', { class: 'row wrap', style: { marginTop: '6px' } }, lockTag(d.lvl),
              ...d.sizes.map((sz, i) => h('button', { class: 'btn sm sec', disabled: !okw, onClick: () => { say(addHardscape(g, t, d.id, i)); render(); } }, `${sz.label} · ${kgLabel(sz.mass)} · ${eur(sz.price)}`))))));
        }
      } else if (cur === 'plant') {
        for (const p of PLANTS) {
          const okw = p.water === t.waterType;
          body.append(h('div', { class: 'card item' + (okw ? '' : ' lock') }, h('div', { class: 'thumb' }, swatch(p.c)),
            h('div', { class: 'meta' }, h('b', null, p.fr), h('div', { class: 'hint' }, `${p.latin} — ${p.desc}`), h('div', { class: 'hint' }, `Lumière ${'●'.repeat(Math.ceil(p.light * 4))}${'○'.repeat(4 - Math.ceil(p.light * 4))} · CO₂ ${p.co2 > 0.5 ? 'conseillé' : p.co2 > 0.2 ? 'utile' : 'non requis'} · ${p.temp[0]}–${p.temp[1]} °C`),
              h('div', { class: 'row wrap', style: { marginTop: '6px' } }, h('span', { class: 'price' }, eur(p.price)), lockTag(p.lvl), !okw && h('span', { class: 'tag bad' }, p.water === 'salt' ? 'eau de mer' : 'eau douce'),
                h('button', { class: 'btn sm', disabled: !okw, onClick: () => { say(addPlant(g, t, p.id)); render(); } }, 'Planter')))));
        }
      } else if (cur === 'eq') {
        const order = ['filter', 'heater', 'chiller', 'pump', 'light', 'skimmer', 'ato', 'feeder', 'co2', 'uv', 'probe', 'ro', 'lid'];
        const names: Record<string, string> = { filter: 'Filtration', heater: 'Chauffage', chiller: 'Refroidissement', pump: 'Brassage', light: 'Éclairage', skimmer: 'Écumage', ato: 'Osmolateur', feeder: 'Distributeur', co2: 'CO₂', uv: 'Stérilisation UV', probe: 'Sondes', ro: 'Osmose inverse' };
        for (const k of order) {
          const list = EQUIPMENT.filter((e) => e.kind === k); if (!list.length) continue;
          body.append(h('h3', { style: { margin: '6px 0 0' } }, names[k]));
          for (const e of list) body.append(eqCard(e, t.waterType, () => { say(addEquipment(g, t, e.id)); render(); }));
        }
      } else if (cur === 'cons') {
        for (const grp of ['eau', 'bio', 'soin', 'engrais', 'test'] as const) {
          const list = CONSUMABLES.filter((c) => c.group === grp && (!c.water || c.water === 'both' || c.water === t.waterType)); if (!list.length) continue;
          body.append(h('h3', { style: { margin: '6px 0 0' } }, { eau: 'Eau & minéraux', bio: 'Bactéries & cycle', soin: 'Soins', engrais: 'Plantes', test: 'Tests & réactifs' }[grp]));
          for (const c of list) body.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, c.fr), h('div', { class: 'hint' }, c.desc)), h('div', { style: { textAlign: 'right' } }, h('div', { class: 'price' }, eur(c.price)), h('div', { class: 'hint' }, `${c.qty} ${c.unit}`), h('div', { class: 'hint' }, `en stock : ${fmt(g.inv[c.id] ?? 0, c.id === 'salt' ? 1 : 0)}`))), h('button', { class: 'btn sm', style: { marginTop: '8px' }, disabled: !hasUnlocked(g, c.lvl), onClick: () => { say(buyStock(g, c.id)); render(); } }, hasUnlocked(g, c.lvl) ? 'Acheter' : `Niveau ${c.lvl}`)));
        }
      } else if (cur === 'food') {
        for (const f of FOODS) body.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, f.fr), h('div', { class: 'hint' }, f.desc)), h('div', { style: { textAlign: 'right' } }, h('div', { class: 'price' }, eur(f.price)), h('div', { class: 'hint' }, `${f.pkg} g`), h('div', { class: 'hint' }, `stock : ${fmt(g.inv[f.id] ?? 0, 0)} g`))), h('button', { class: 'btn sm', style: { marginTop: '8px' }, onClick: () => { say(buyStock(g, f.id)); render(); } }, 'Acheter')));
      } else {
        const list = SPECIES.filter((s) => s.water === t.waterType).concat(SPECIES.filter((s) => s.water !== t.waterType));
        for (const s of list) body.append(fishCard(s, t.waterType, render));
      }
    };
    render();
  }, { tall: true, tabs: tabBar });
}

function eqCard(e: EqDef, water: string, onBuy: () => void) {
  const okw = waterOk(e.water, water); const g = app.g;
  const specs = [e.flow ? `${fmt(e.flow, 0)} L/h` : '', e.heat ? `${e.heat} W` : '', e.par ? `PAR ${e.par}` : '', `${e.watts} W`, `bac ${e.vmin}–${e.vmax} L`].filter(Boolean).join(' · ');
  return h('div', { class: 'card' + (okw ? '' : ' lock') }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, e.fr), h('div', { class: 'hint' }, e.desc), h('div', { class: 'hint' }, specs)), h('div', { class: 'price' }, eur(e.price))),
    h('div', { class: 'row', style: { marginTop: '8px' } }, lockTag(e.lvl), !okw && h('span', { class: 'tag bad' }, e.water === 'salt' ? 'eau de mer' : 'eau douce'), h('span', { class: 'grow' }), h('button', { class: 'btn sm', disabled: !okw || !hasUnlocked(g, e.lvl), onClick: onBuy }, 'Installer')));
}

function fishCard(s: SpeciesDef, water: string, rerender: () => void) {
  const g = app.g; const t = app.tank(); let n = s.school >= 6 ? 6 : 1; let acc = true;
  const wrongWater = s.water !== water;
  const qty = h('b', null, String(n));
  const priceEl = h('span', { class: 'price' }, eur(s.price * n));
  const upd = () => { qty.textContent = String(n); priceEl.textContent = eur(s.price * n); };
  const info = [`${fmt(s.adult, 1)} cm adulte`, `${s.temp[0]}–${s.temp[2]} °C`, s.sal ? `${s.sal[0]}–${s.sal[1]} ‰` : `pH ${s.ph[0]}–${s.ph[1]}`, s.school >= 4 ? `banc ≥ ${s.school}` : 'solitaire/couple', `bac ≥ ${s.minL} L`];
  return h('div', { class: 'card' + (wrongWater ? ' lock' : '') }, h('div', { class: 'item' }, h('div', { class: 'thumb' }, fishThumb(s)),
    h('div', { class: 'meta' }, h('b', null, s.fr), h('div', { class: 'hint', style: { fontStyle: 'italic' } }, s.latin), h('div', { class: 'hint' }, s.desc))),
    h('div', { class: 'row wrap', style: { margin: '6px 0' } }, ...info.map((x) => h('span', { class: 'tag' }, x)), s.predator && h('span', { class: 'tag bad' }, 'prédateur'), s.aggr > 0.6 && h('span', { class: 'tag bad' }, 'agressif'), lockTag(s.lvl), wrongWater && h('span', { class: 'tag bad' }, s.water === 'salt' ? 'eau de mer' : 'eau douce')),
    h('div', { class: 'hint' }, s.tips.join(' · ')),
    h('div', { class: 'row', style: { marginTop: '8px' } },
      h('button', { class: 'btn sm sec', onClick: () => { n = Math.max(1, n - 1); upd(); } }, '−'), qty, h('button', { class: 'btn sm sec', onClick: () => { n = Math.min(30, n + 1); upd(); } }, '+'), priceEl,
      h('label', { class: 'sw2 grow', style: { justifyContent: 'flex-end', fontSize: '12.5px' } }, h('input', { type: 'checkbox', checked: true, onChange: (e: Event) => { acc = (e.target as HTMLInputElement).checked; } }), 'Acclimater'),
      h('button', { class: 'btn sm', disabled: !hasUnlocked(g, s.lvl), onClick: () => {
        const r = buyFish(g, t, s.id, n, acc);
        if (!r.ok) { toast(r.msg, 'bad'); return; }
        say(r); rerender();
      } }, 'Acheter')));
}

function subDialog(id: string) {
  const s = SUBSTRATES.find((x) => x.id === id)!; const t = app.tank();
  let depth = t.substrate?.depth ?? 6, slope = t.substrate?.slope ?? 0.4;
  openSheet(`Installer : ${s.fr}`, (b, sh) => {
    const info = h('div', { class: 'hint' });
    const upd = () => { const L = (t.dims.l * t.dims.d * (depth * (1 - slope * 0.35)) / 1000) * 0.9; info.textContent = `≈ ${fmt(L, 0)} L · ${eur(L * s.price)}`; };
    const d = h('input', { type: 'range', min: 2, max: 14, step: 1, value: depth, onInput: (e: Event) => { depth = +(e.target as HTMLInputElement).value; dl.textContent = depth + ' cm'; upd(); } });
    const sl = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: slope, onInput: (e: Event) => { slope = +(e.target as HTMLInputElement).value; upd(); } });
    const dl = h('b', null, depth + ' cm');
    b.append(h('p', { class: 'hint' }, s.desc), h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Épaisseur moyenne'), dl), d, h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Pente (fond plus épais à l’arrière)')), sl, info,
      t.filled ? h('p', { class: 'hint' }, 'Videz l’aquarium pour changer le substrat.') : '',
      h('button', { class: 'btn', disabled: t.filled, onClick: () => { const r = installSubstrate(app.g, t, id, depth, slope); say(r); if (r.ok) sh.close(); } }, 'Installer'));
    upd();
  });
}
