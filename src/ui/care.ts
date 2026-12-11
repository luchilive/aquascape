import { eur, fmt } from '../core/util';
import { CONSUMABLES, eqById, FOODS } from '../data/equipment';
import { cleanGlass, removeAiptasia, removeFlatworms, removeSnails, dose, drainTank, refillAto, removeDead, repairEquip, serviceEquip, siphon, toggleEquip, topUp, trimPlants, waterChange } from '../sim/game';
import { derive, markDirty } from '../sim/tank';
import { app, say } from './ctx';
import { confirmBox, h, openSheet } from './dom';

export function openCare() {
  openSheet('Entretien', (body, sh) => {
    const t = app.tank(); const g = app.g; const D = derive(t);
    const btn = (label: string, sub: string, fn: () => void, dis = false) => h('button', { class: 'card', style: { textAlign: 'left', width: '100%' }, disabled: dis, onClick: fn }, h('b', null, label), h('div', { class: 'hint' }, sub));
    const dead = t.fish.filter((f) => f.state === 'dead').length;
    const algae = t.bio.algaeG;
    body.append(h('div', { class: 'grid2' },
      btn('Changement d’eau', 'Dilue nitrates et déchets', () => waterDialog(), !t.filled),
      btn('Siphonner le fond', `${fmt(t.bio.detS / 1000, 1)} g de détritus`, () => { say(siphon(g, t)); sh.close(); }, !t.filled),
      btn('Nettoyer les vitres', algae > 0.2 ? 'Algues visibles' : 'Plutôt propres', () => { say(cleanGlass(g, t)); sh.close(); }, !t.filled),
      btn('Retirer les dépouilles', dead ? `${dead} à retirer` : 'Aucune', () => { say(removeDead(g, t)); sh.close(); }, !dead),
      btn('Tailler les plantes', 'Boutures revendues', () => { say(trimPlants(g, t)); sh.close(); }, !t.items.some((i) => i.kind === 'plant')),
      btn('Compléter le niveau', 'Eau osmosée (évaporation)', () => { say(topUp(g, t)); sh.close(); }, !t.filled)));
    // visible seulement une fois découvert (≥ 5 % de population), comme le message du journal
    if ((t.bio.aiptasia ?? 0) >= 0.05) body.append(btn('Retirer les petites anémones indésirables', 'Une à une, à la seringue : retire environ 70 %', () => { say(removeAiptasia(g, t)); sh.close(); }));
    if ((t.bio.snails ?? 0) >= 0.05) body.append(btn('Retirer des escargots', 'À la main : retire environ 70 %', () => { say(removeSnails(g, t)); sh.close(); }));
    if ((t.bio.flat ?? 0) >= 0.05) body.append(btn('Aspirer les vers plats', 'À la pipette : retire environ 60 %', () => { say(removeFlatworms(g, t)); sh.close(); }));
    if (D.eq.some((e) => e.def.kind === 'ato')) body.append(btn('Remplir l’osmolateur', 'Réserve d’eau osmosée', () => { say(refillAto(g, t)); sh.close(); }));
    // dosage
    const dosable = CONSUMABLES.filter((c) => ['conditioner', 'khup', 'ghup', 'phdown', 'caup', 'fert', 'nh4', 'bact', 'med_ich', 'med_bact'].includes(c.id) && (!c.water || c.water === 'both' || c.water === t.waterType));
    body.append(h('h3', { style: { margin: '6px 0 0' } }, 'Dosage & traitements'));
    for (const c of dosable) {
      const have = g.inv[c.id] ?? 0;
      body.append(h('div', { class: 'card row' }, h('div', { class: 'grow' }, h('b', null, c.fr), h('div', { class: 'hint' }, `stock ${have}`)),
        ...[1, 3].map((n) => h('button', { class: 'btn sm sec', disabled: !t.filled || have < n, onClick: () => { say(dose(g, t, c.id, n)); sh.close(); } }, `+${n}`))));
    }
    // matériel
    const eqs = t.items.filter((i) => i.kind === 'equip');
    if (eqs.length) {
      body.append(h('h3', { style: { margin: '6px 0 0' } }, 'Matériel'));
      for (const it of eqs) {
        const d = eqById(it.def); const st = it.eq!;
        body.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, d.fr), h('div', { class: 'hint' }, st.broken ? 'EN PANNE' : `usure ${fmt(st.wear * 100, 0)} %${d.kind === 'filter' || d.kind === 'skimmer' ? ` · encrassement ${fmt(st.clog * 100, 0)} %` : ''}`)),
          st.broken ? h('button', { class: 'btn sm bad', onClick: () => { say(repairEquip(g, t, it.uid)); sh.close(); } }, 'Réparer') : h('button', { class: 'btn sm sec', onClick: () => { say(serviceEquip(g, t, it.uid)); sh.close(); } }, `Entretien ${eur(d.price * 0.04)}`)),
          h('div', { class: 'bar' + (st.broken || st.clog > 0.7 || st.wear > 0.8 ? ' bad' : st.clog > 0.4 ? ' warn' : ''), style: { marginTop: '6px' } }, h('i', { style: { width: Math.max(2, (st.broken ? 1 : Math.max(st.clog, st.wear)) * 100) + '%' } }))));
      }
    }
    body.append(h('div', { class: 'card' }, h('h3', null, 'Vidange complète'), h('p', { class: 'hint' }, 'Nécessaire pour changer de substrat. Les poissons présents ne survivent pas.'), h('button', { class: 'btn bad sm', disabled: !t.filled, onClick: () => confirmBox('Vider entièrement l’aquarium ? Les poissons ne survivront pas.', 'Vider', () => { say(drainTank(g, t)); sh.close(); }, true) }, 'Vider l’aquarium')));
    void markDirty;
  }, { tall: true });
}

function waterDialog() {
  const t = app.tank(); const g = app.g; const D = derive(t);
  let pct = 25, temp = Math.round(t.water.temp * 2) / 2, cond = t.waterType === 'fresh', ro = 0;
  openSheet('Changement d’eau', (b, sh) => {
    const hasRO = D.eq.some((e) => e.def.kind === 'ro');
    const pl = h('b', null, '25 %'), tl = h('b', null, temp + ' °C'), info = h('div', { class: 'hint' });
    const upd = () => { const L = t.water.L * pct / 100; info.textContent = t.waterType === 'salt' ? `${fmt(L, 0)} L d’eau de mer préparée nécessaires (stock ${fmt(g.stock.saltL, 0)} L).` : `${fmt(L, 0)} L · ${eur(L / 1000 * 4)} · ${Math.ceil(L / 100)} doses de conditionneur`; };
    b.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Volume renouvelé'), pl), h('input', { type: 'range', min: 5, max: 80, step: 5, value: pct, onInput: (e: Event) => { pct = +(e.target as HTMLInputElement).value; pl.textContent = pct + ' %'; upd(); } }),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Température de l’eau neuve'), tl), h('input', { type: 'range', min: 15, max: 32, step: 0.5, value: temp, onInput: (e: Event) => { temp = +(e.target as HTMLInputElement).value; tl.textContent = temp + ' °C'; } }),
      t.waterType === 'fresh' ? h('label', { class: 'sw2' }, h('input', { type: 'checkbox', checked: cond, onChange: (e: Event) => { cond = (e.target as HTMLInputElement).checked; } }), 'Ajouter du conditionneur') : '',
      hasRO ? h('div', null, h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Part d’eau osmosée'), h('b', null, ro + ' %')), h('input', { type: 'range', min: 0, max: 100, step: 10, value: 0, onInput: (e: Event) => { ro = +(e.target as HTMLInputElement).value; (e.target as HTMLElement).previousElementSibling!.lastChild!.textContent = ro + ' %'; } })) : '',
      info, h('div', { class: 'hint' }, 'Un écart de température important stresse les poissons.'),
      h('button', { class: 'btn', onClick: () => { say(waterChange(g, t, { pct, conditioner: cond, temp, roPct: ro })); sh.close(); } }, 'Effectuer'));
    upd();
  });
}

/** Panneau de réglages d'un équipement posé. */
export function openEquip(uid: string) {
  const t = app.tank(); const it = t.items.find((i) => i.uid === uid); if (!it?.eq) return;
  const d = eqById(it.def); const st = it.eq; const g = app.g;
  openSheet(d.fr, (b) => {
    const upd = () => { markDirty(t); app.refresh(); app.persist(); };
    b.append(h('p', { class: 'hint' }, d.desc),
      h('label', { class: 'sw2' }, h('input', { type: 'checkbox', checked: st.on, onChange: () => { toggleEquip(t, uid); upd(); } }), st.broken ? 'En panne' : 'Allumé'));
    const slider = (label: string, min: number, max: number, step: number, val: number, fmtv: (v: number) => string, set: (v: number) => void) => {
      const lab = h('b', null, fmtv(val));
      b.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, label), lab), h('input', { type: 'range', min, max, step, value: val, onInput: (e: Event) => { const v = +(e.target as HTMLInputElement).value; set(v); lab.textContent = fmtv(v); upd(); } }));
    };
    if (d.kind === 'heater' || d.kind === 'chiller') slider('Consigne', 18, 32, 0.5, st.setpoint ?? 25, (v) => v.toFixed(1) + ' °C', (v) => { st.setpoint = v; });
    if (d.kind === 'pump' || d.kind === 'co2') slider(d.kind === 'co2' ? 'Débit de CO₂' : 'Puissance', 0.1, 1, 0.05, st.power ?? 1, (v) => Math.round(v * 100) + ' %', (v) => { st.power = v; });
    if (d.kind === 'light' || d.kind === 'co2') {
      slider('Allumage', 0, 23.5, 0.5, st.on_h ?? 8, (v) => `${Math.floor(v)} h ${v % 1 ? '30' : '00'}`, (v) => { st.on_h = v; });
      slider('Extinction', 0.5, 24, 0.5, st.off_h ?? 20, (v) => `${Math.floor(v) % 24} h ${v % 1 ? '30' : '00'}`, (v) => { st.off_h = v; });
      if (d.kind === 'light') slider('Intensité', 0.1, 1, 0.05, st.power ?? 1, (v) => Math.round(v * 100) + ' %', (v) => { st.power = v; });
      if (d.kind === 'light') b.append(h('div', { class: 'hint' }, 'Plus de lumière = plus de croissance… et plus d’algues si les nutriments sont en excès. Une photopériode de 8 à 10 h est un bon départ.'));
    }
    if (d.kind === 'filter' || d.kind === 'skimmer') slider('Régime', 0.3, 1, 0.05, st.power ?? 1, (v) => Math.round(v * 100) + ' %', (v) => { st.power = v; });
    if (d.kind === 'co2') { b.append(h('div', { class: 'kv' }, h('span', null, 'Bouteille'), h('b', null, `${fmt(st.stock ?? 0, 0)} g`)), h('div', { class: 'hint' }, 'Le CO₂ stimule les plantes mais abaisse le pH et peut asphyxier les poissons si le dosage est excessif. Surveillez-les !'),
      h('button', { class: 'btn sm sec', onClick: () => { st.stock = d.cap; g.money -= 12; upd(); } }, 'Recharger (12 €)')); }
    if (d.kind === 'ato') b.append(h('div', { class: 'kv' }, h('span', null, 'Réserve'), h('b', null, `${fmt(st.stock ?? 0, 1)} L`)), h('button', { class: 'btn sm', onClick: () => { say(refillAto(g, t)); } }, 'Remplir'));
    if (d.kind === 'feeder') {
      const sel = h('select', { onChange: (e: Event) => { st.food = (e.target as HTMLSelectElement).value; upd(); } }, ...FOODS.filter((f) => ['flakes', 'micro', 'pellets'].includes(f.id)).map((f) => h('option', { value: f.id, selected: st.food === f.id }, f.fr)));
      b.append(h('div', { class: 'kv' }, h('span', null, 'Contenu'), h('b', null, `${fmt(st.stock ?? 0, 1)} g`)), sel,
        h('div', { class: 'row' }, h('button', { class: 'btn sm', onClick: () => { const fd = st.food ?? 'flakes'; const have = g.inv[fd] ?? 0; const add = Math.min(have, 20 - (st.stock ?? 0)); if (add < 0.5) { return; } g.inv[fd] -= add; st.stock = (st.stock ?? 0) + add; upd(); } }, 'Remplir depuis le stock')));
      const times = st.times ?? []; const row = h('div', { class: 'chips' });
      const rt = () => { row.replaceChildren(...[7, 9, 12, 15, 18, 20, 22].map((hh) => h('button', { class: 'chip' + (times.includes(hh) ? ' on' : ''), onClick: () => { const i = times.indexOf(hh); if (i >= 0) times.splice(i, 1); else times.push(hh); st.times = times; rt(); upd(); } }, hh + ' h'))); };
      rt(); b.append(h('div', { class: 'hint' }, 'Horaires de distribution'), row);
      slider('Ration', 0.5, 3, 0.5, st.dose ?? 1, (v) => '×' + v, (v) => { st.dose = v; });
    }
    b.append(h('div', { class: 'kv' }, h('span', null, 'Usure'), h('b', null, Math.round(st.wear * 100) + ' %')), h('div', { class: 'kv' }, h('span', null, 'Heures de service'), h('b', null, Math.round(st.hours) + ' h')),
      h('div', { class: 'hint' }, `Consommation : ${d.watts} W · ${eur(d.watts / 1000 * 0.25 * 4)}/h de jeu à pleine charge`));
  });
}
