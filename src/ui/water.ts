import { gaugeEl } from '../core/gauge';
import type { Tank } from '../core/types';
import { eur, fmt } from '../core/util';
import { derive } from '../sim/tank';
import { eqById } from '../data/equipment';
import { fillTank, PARAMS, prepareSaltwater, saltReady, testWater, trueValue } from '../sim/game';
import { app, say } from './ctx';
import { h, openSheet, toast } from './dom';

type Lvl = 'ok' | 'warn' | 'bad' | 'unk';
function judge(p: string, v: number, t: Tank): Lvl {
  const salt = t.waterType === 'salt';
  switch (p) {
    case 'ph': return salt ? (v >= 7.9 && v <= 8.4 ? 'ok' : v >= 7.6 && v <= 8.6 ? 'warn' : 'bad') : (v >= 6.0 && v <= 8.2 ? (v < 6.3 || v > 7.9 ? 'warn' : 'ok') : 'bad');
    case 'nh': return v < 0.05 ? 'ok' : v < 0.3 ? 'warn' : 'bad';
    case 'no2': return v < 0.05 ? 'ok' : v < 0.3 ? 'warn' : 'bad';
    case 'no3': return v < (salt ? 10 : 40) ? 'ok' : v < (salt ? 25 : 80) ? 'warn' : 'bad';
    case 'po4': return v < (salt ? 0.1 : 1) ? 'ok' : v < (salt ? 0.3 : 2) ? 'warn' : 'bad';
    case 'kh': return salt ? (v >= 7 && v <= 11 ? 'ok' : 'warn') : (v >= 2 && v <= 12 ? 'ok' : 'warn');
    case 'o2': return v >= 6 ? 'ok' : v >= 4.5 ? 'warn' : 'bad';
    case 'sal': return Math.abs(v - 35) < 1.5 ? 'ok' : Math.abs(v - 35) < 3 ? 'warn' : 'bad';
    case 'ca': return v >= 380 && v <= 460 ? 'ok' : 'warn';
    case 'mg': return v >= 1250 && v <= 1400 ? 'ok' : 'warn';
    default: return 'unk';
  }
}
const ago = (ms: number) => { const m = (Date.now() - ms) / 60000; return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${Math.round(m)} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const probeFor: Record<string, string> = { ph: 'probe_ph', o2: 'probe_o2', sal: 'probe_sal' };

export function openWater() {
  openSheet('Eau & paramètres', (body) => {
    const t = app.tank(); const g = app.g;
    const render = () => {
      body.replaceChildren();
      if (!t.filled) { fillForm(body, t, render); return; }
      const w = t.water; const D = derive(t);
      body.append(h('div', { class: 'card' },
        h('div', { class: 'kv' }, h('span', null, 'Température'), h('b', { class: 'mono' }, `${fmt(w.temp, 1)} °C`)),
        h('div', { class: 'kv' }, h('span', null, 'Volume d’eau'), h('b', { class: 'mono' }, `${fmt(w.L, 0)} L${D.sump ? ` (+${fmt(D.sump, 0)} L bac technique)` : ''}`)),
        h('div', { class: 'kv' }, h('span', null, 'Brassage'), h('b', { class: 'mono' }, `${fmt(D.flow.turnover, 1)} ×/h · zones calmes ${fmt(D.flow.stagnant * 100, 0)} %`)),
        h('div', { class: 'kv' }, h('span', null, 'Cycle de l’azote'), h('b', null, t.stats.cycled ? 'établi ✔' : 'en cours…')),
        w.chlorine > 0.05 ? h('div', { class: 'kv' }, h('span', null, 'Chlore'), h('b', { class: 'val bad' }, 'présent — ajoutez du conditionneur !')) : null,
        w.tannin > 0.25 ? h('div', { class: 'hint' }, 'L’eau est teintée par les tanins (tourbe/bois) : pH et dureté légèrement abaissés, effet naturel apprécié de certains poissons.') : null));
      const tb = h('table', { class: 'params' });
      for (const [p, info] of Object.entries(PARAMS)) {
        if (info.water && info.water !== t.waterType) continue;
        const rec = t.tests[p]; const probe = probeFor[p] && D.eq.some((e) => e.def.id === probeFor[p] && e.st.on && !e.st.broken);
        const showTrue = g.settings.pedagogic || probe;
        const tv = trueValue(t, p);
        const shown = showTrue ? tv : rec?.v; const lvl: Lvl = shown === undefined ? 'unk' : judge(p, shown, t);
        const stock = p === 'sal' ? (g.inv.rg_sal ?? 0) : (g.inv[info.reagent] ?? 0);
        tb.append(h('tr', null, h('td', null, h('div', null, info.fr), h('div', { class: 'hint' }, showTrue ? (probe ? 'sonde en continu' : 'valeur exacte (mode pédagogique)') : rec ? ago(rec.t) : p === 'sal' ? (stock ? 'réfractomètre' : 'réfractomètre requis') : `${stock} test${stock > 1 ? 's' : ''}`)),
          h('td', null, h('span', { class: 'val ' + lvl }, shown === undefined ? '—' : `${fmt(shown, info.dec)} ${info.unit}`)),
          h('td', null, showTrue ? '' : h('button', { class: 'btn sm sec', onClick: () => { const r = testWater(g, t, p); if (!r.ok) toast(r.msg, 'bad'); else { app.refresh(); app.persist(); } render(); } }, 'Tester'))));
      }
      body.append(h('div', { class: 'card' }, h('h3', null, 'Tests'), h('div', { class: 'hint' }, 'Les kits colorimétriques sont approximatifs (paliers de lecture, petites erreurs). Les sondes installées mesurent en continu.'), tb));
      body.append(h('div', { class: 'card' }, h('h3', null, 'Historique'), historyChart(t)));
    };
    render();
  }, { tall: true });
}

function fillForm(body: HTMLElement, t: Tank, render: () => void) {
  const g = app.g; const D = derive(t);
  let temp = 24; let cond = true; let ro = 0;
  const hasRO = D.eq.some((e) => e.def.kind === 'ro');
  const L = D.cap * 0.97;
  body.append(h('div', { class: 'card' }, h('h3', null, 'Remplir l’aquarium'),
    h('p', { class: 'hint' }, `Volume utile ≈ ${fmt(L, 0)} L${t.waterType === 'fresh' ? ` · eau du robinet ≈ ${eur(L / 1000 * 4)}` : ''}. Placez d’abord substrat, décor et équipement : il est plus simple de travailler à sec.`)));
  if (t.waterType === 'salt') {
    const have = g.stock.saltL; const ready = saltReady(g);
    let want = Math.round(L / 50) * 50, sal = 35;
    const wl = h('b', null, `${want} L`), sl = h('b', null, '35 ‰');
    body.append(h('div', { class: 'card' }, h('h3', null, 'Eau de mer artificielle'),
      h('div', { class: 'kv' }, h('span', null, 'Préparée'), h('b', null, `${fmt(have, 0)} L ${have > 0 ? (ready ? '(prête)' : '(en mélange…)') : ''}`)),
      ...(have > 0 && !ready ? [gaugeEl('Mélange et brassage', g.stock.saltReady - (25_000 + have * 70), g.stock.saltReady, 'wait')] : []),
      h('div', { class: 'kv' }, h('span', null, 'Sel en stock'), h('b', null, `${fmt(g.inv.salt ?? 0, 1)} kg`)),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Quantité'), wl),
      h('input', { type: 'range', min: 50, max: 1200, step: 50, value: want, onInput: (e: Event) => { want = +(e.target as HTMLInputElement).value; wl.textContent = want + ' L'; } }),
      h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Salinité'), sl),
      h('input', { type: 'range', min: 30, max: 38, step: 0.5, value: sal, onInput: (e: Event) => { sal = +(e.target as HTMLInputElement).value; sl.textContent = sal + ' ‰'; } }),
      h('div', { class: 'hint' }, `Il faut ≈ ${fmt(want * sal * 0.00095, 1)} kg de sel. Le sel s’achète dans Boutique › Produits.`),
      h('button', { class: 'btn', style: { marginTop: '8px' }, onClick: () => { say(prepareSaltwater(g, want, sal)); render(); } }, 'Préparer')));
    if (have > 0 && !ready) setTimeout(() => { if (body.isConnected) render(); }, Math.max(800, g.stock.saltReady - Date.now() + 200));
  } else {
    body.append(h('div', { class: 'row' }, h('label', { class: 'sw2 grow' }, h('input', { type: 'checkbox', checked: true, onChange: (e: Event) => { cond = (e.target as HTMLInputElement).checked; } }), `Conditionneur (${Math.ceil(L / 100)} doses · stock ${g.inv.conditioner ?? 0})`)));
    if (hasRO) { const rl = h('b', null, '0 %'); body.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Part d’eau osmosée'), rl), h('input', { type: 'range', min: 0, max: 100, step: 10, value: 0, onInput: (e: Event) => { ro = +(e.target as HTMLInputElement).value; rl.textContent = ro + ' %'; } })); }
  }
  const tl = h('b', null, '24 °C');
  body.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Température de l’eau à la mise en eau'), tl), h('input', { type: 'range', min: 15, max: 32, step: 0.5, value: 24, onInput: (e: Event) => { temp = +(e.target as HTMLInputElement).value; tl.textContent = temp + ' °C'; } }),
    h('button', { class: 'btn', onClick: () => { const r = fillTank(g, t, { conditioner: cond, temp, roPct: ro }); say(r); if (r.ok) render(); } }, 'Remplir l’aquarium'));
  void eqById;
}

function historyChart(t: Tank) {
  const keys: [string, string, string][] = [['temp', 'Température', '°C'], ['ph', 'pH', ''], ['tan', 'Ammoniac (N)', 'mg/L'], ['no2', 'Nitrites (N)', 'mg/L'], ['no3', 'Nitrates (N)', 'mg/L'], ['o2', 'Oxygène', 'mg/L'], ['po4', 'Phosphates', 'mg/L'], ['kh', 'KH', '°dKH']];
  let cur = 'tan';
  const cv = document.createElement('canvas'); cv.className = 'spark'; cv.width = 560; cv.height = 140;
  const lab = h('div', { class: 'hint' });
  const draw = () => {
    const x = cv.getContext('2d')!; x.clearRect(0, 0, cv.width, cv.height);
    const pts = t.history.slice(-160).map((p) => (p as unknown as Record<string, number>)[cur]);
    if (pts.length < 2) { lab.textContent = 'Pas encore assez de données — l’historique se remplit au fil du temps.'; return; }
    const mn = Math.min(...pts), mx = Math.max(...pts), rg = Math.max(1e-6, mx - mn);
    x.strokeStyle = '#38d6d0'; x.lineWidth = 3; x.beginPath();
    pts.forEach((v, i) => { const px = i / (pts.length - 1) * (cv.width - 8) + 4, py = cv.height - 10 - (v - mn) / rg * (cv.height - 20); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
    const k = keys.find((a) => a[0] === cur)!; lab.textContent = `${k[1]} : min ${fmt(mn, 2)} · max ${fmt(mx, 2)} ${k[2]} (valeurs exactes, jeu en accéléré)`;
  };
  const chips = h('div', { class: 'chips' });
  const rc = () => { chips.replaceChildren(...keys.map(([k, l]) => h('button', { class: 'chip' + (k === cur ? ' on' : ''), onClick: () => { cur = k; rc(); draw(); } }, l))); };
  rc(); draw();
  return h('div', null, chips, cv, lab);
}
