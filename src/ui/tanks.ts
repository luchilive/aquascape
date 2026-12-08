import { eur, fmt } from '../core/util';
import { TANK_MODELS } from '../data/equipment';
import { speciesById } from '../data/species';
import type { WaterType } from '../core/types';
import { buyTank, customTankStats, hasUnlocked, moveFish, tankVolumes } from '../sim/game';
import { app, say } from './ctx';
import { h, openSheet, toast } from './dom';

export function openTanks() {
  openSheet('Mes aquariums', (body, sh) => {
    const g = app.g;
    for (const t of g.tanks) {
      const alive = t.fish.filter((f) => f.state !== 'dead').length; const v = tankVolumes(t);
      body.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, t.name + (t.id === g.active ? '  ●' : '')), h('div', { class: 'hint' }, `${fmt(v.gross, 0)} L · ${t.waterType === 'salt' ? 'eau de mer' : 'eau douce'}${t.quarantine ? ' · quarantaine' : ''} · ${t.filled ? `${alive} poisson${alive > 1 ? 's' : ''} · ${fmt(t.water.temp, 1)} °C` : 'à sec'}`)),
        t.id !== g.active ? h('button', { class: 'btn sm', onClick: () => { g.active = t.id; app.view.reset(app.tank()); app.refresh(); app.persist(); sh.close(); } }, 'Afficher') : null),
        t.id === g.active && g.tanks.length > 1 && alive > 0 ? h('button', { class: 'btn sm sec', style: { marginTop: '8px' }, onClick: () => transferDialog() }, 'Transférer des poissons…') : '',
        h('button', { class: 'btn sm sec', style: { marginTop: '8px', marginLeft: t.id === g.active && g.tanks.length > 1 && alive > 0 ? '6px' : '0' }, onClick: () => renameDialog(t.id) }, 'Renommer')));
    }
    body.append(h('button', { class: 'btn', onClick: () => newTankDialog() }, '＋ Nouvel aquarium'));
  });
}
function renameDialog(id: string) {
  const t = app.g.tanks.find((x) => x.id === id)!;
  openSheet('Renommer', (b, sh) => { const inp = h('input', { type: 'text', value: t.name, maxlength: 28 }); b.append(inp, h('button', { class: 'btn', onClick: () => { t.name = inp.value.trim() || t.name; app.refresh(); app.persist(); sh.close(); } }, 'Valider')); });
}
function transferDialog() {
  const g = app.g; const from = app.tank(); const sel = new Set<number>(); let to = g.tanks.find((t) => t.id !== from.id)!;
  openSheet('Transférer des poissons', (b, sh) => {
    const sw = h('select', { onChange: (e: Event) => { to = g.tanks.find((t) => t.id === (e.target as HTMLSelectElement).value)!; } }, ...g.tanks.filter((t) => t.id !== from.id).map((t) => h('option', { value: t.id }, `${t.name} (${t.filled ? 'en eau' : 'à sec'})`)));
    b.append(h('div', { class: 'hint' }, 'Destination'), sw, h('div', { class: 'hint' }, 'Un transfert stresse les poissons selon l’écart de température, pH et salinité.'));
    for (const f of from.fish.filter((x) => x.state !== 'dead')) {
      const sp = speciesById(f.sp);
      b.append(h('label', { class: 'card sw2' }, h('input', { type: 'checkbox', onChange: (e: Event) => { if ((e.target as HTMLInputElement).checked) sel.add(f.id); else sel.delete(f.id); } }), `${f.name ?? sp.fr} · ${fmt(f.len, 1)} cm · santé ${Math.round(f.health)} %`));
    }
    b.append(h('button', { class: 'btn', onClick: () => { if (!sel.size) { toast('Sélectionnez au moins un poisson.', 'warn'); return; } const r = moveFish(g, from, to, [...sel]); say(r); if (r.ok) sh.close(); } }, 'Transférer'));
  }, { tall: true });
}
function newTankDialog() {
  const g = app.g; let model = 'std120'; let water: WaterType = app.tank().waterType; let name = 'Nouvel aquarium'; let quarantine = false;
  let cl = 100, ch = 50, cd = 45;
  openSheet('Nouvel aquarium', (b, sh) => {
    const out = h('div');
    const render = () => {
      out.replaceChildren();
      for (const m of TANK_MODELS) out.append(h('button', { class: 'card item' + (hasUnlocked(g, m.lvl) ? '' : ' lock'), style: { width: '100%', textAlign: 'left', outline: model === m.id ? '2px solid var(--aqua)' : 'none' }, onClick: () => { model = m.id; render(); } },
        h('div', { class: 'meta' }, h('b', null, m.fr), h('div', { class: 'hint' }, `${m.l}×${m.d}×${m.h} cm · verre ${m.glass} mm — ${m.desc}`), h('div', { class: 'row' }, h('span', { class: 'price' }, eur(m.price)), hasUnlocked(g, m.lvl) ? '' : h('span', { class: 'tag lock' }, `Niv. ${m.lvl}`)))));
      const s = customTankStats(cl, ch, cd);
      out.append(h('button', { class: 'card', style: { width: '100%', textAlign: 'left', outline: model === 'custom' ? '2px solid var(--aqua)' : 'none' }, onClick: () => { model = 'custom'; render(); } }, h('b', null, 'Sur mesure'), h('div', { class: 'hint' }, `${cl}×${cd}×${ch} cm · verre ${s.glass} mm · ${fmt(s.gross, 0)} L · ${fmt(s.weight, 0)} kg en eau · ${s.support} — ${eur(s.price + s.stand)} (meuble inclus)`)));
      if (model === 'custom') {
        const sl = (lab: string, min: number, max: number, val: number, set: (v: number) => void) => { const l = h('b', null, val + ' cm'); out.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, lab), l), h('input', { type: 'range', min, max, step: 5, value: val, onInput: (e: Event) => { const v = +(e.target as HTMLInputElement).value; set(v); l.textContent = v + ' cm'; const st = customTankStats(cl, ch, cd); (out.querySelector('.cs') as HTMLElement).textContent = `${fmt(st.gross, 0)} L · verre ${st.glass} mm · ${eur(st.price + st.stand)}`; } })); };
        sl('Longueur', 40, 250, cl, (v) => { cl = v; }); sl('Hauteur', 25, 100, ch, (v) => { ch = v; }); sl('Profondeur', 25, 90, cd, (v) => { cd = v; });
        out.append(h('div', { class: 'hint cs' }, `${fmt(s.gross, 0)} L · verre ${s.glass} mm · ${eur(s.price + s.stand)}`));
      }
    };
    render();
    b.append(h('input', { type: 'text', value: name, maxlength: 28, onInput: (e: Event) => { name = (e.target as HTMLInputElement).value; } }),
      h('div', { class: 'chips' }, h('button', { class: 'chip' + (water === 'fresh' ? ' on' : ''), onClick: (e: Event) => { water = 'fresh'; sync(e.target as HTMLElement); } }, 'Eau douce'), h('button', { class: 'chip' + (water === 'salt' ? ' on' : ''), onClick: (e: Event) => { water = 'salt'; sync(e.target as HTMLElement); } }, 'Eau de mer')),
      h('label', { class: 'sw2' }, h('input', { type: 'checkbox', onChange: (e: Event) => { quarantine = (e.target as HTMLInputElement).checked; } }), 'Bac de quarantaine / de soin'), out,
      h('button', { class: 'btn', onClick: () => { const r = buyTank(g, model === 'custom' ? { custom: { l: cl, h: ch, d: cd }, name, waterType: water, quarantine } : { model, name, waterType: water, quarantine }); say(r); if (r.ok) { app.view.reset(app.tank()); sh.close(); } } }, 'Acheter et installer'));
    function sync(el: HTMLElement) { el.parentElement!.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el)); }
  }, { tall: true });
}
