// Préparation d'une absence (décision 20). Aucune protection magique : ce module ne modifie JAMAIS la partie pour la « sauver ».
//  - checkup() : constats tirés de ce que le joueur peut savoir (réserves, programmation, usure visible, dernier changement d'eau, ses propres tests).
//  - forecast() : plusieurs simulations du vrai moteur sur des COPIES de la partie, sans aucune intervention. Ce sont des estimations,
//    pas des garanties : le moteur contient du hasard (coupures de courant, comportements) et ses coefficients restent à valider.
//  - loadFeeder()/setFeeder() : les mêmes gestes que le joueur ferait à la main avant de partir (journalisés comme des actions).
import type { Game, Tank } from '../core/types';
import { eqById } from '../data/equipment';
import { foodById } from '../data/equipment';
import { derive } from './tank';
import { logAct } from './step';
import { coldwaveAt, heatwaveAt, simulate } from './game';

export type Sev = 'ok' | 'info' | 'warn' | 'bad';
export interface Finding { id: string; label: string; sev: Sev; detail: string }

const DAY = 86400;
export const eqOf = (t: Tank, kind: string) => t.items.filter((i) => i.kind === 'equip' && i.eq && eqById(i.def).kind === kind);

/** Grammes distribués par jour par un distributeur (même formule que le moteur : `portion` dans step.ts). */
export function feederDailyGrams(st: { food?: string; dose?: number; times?: number[] }): number {
  const fd = foodById(st.food ?? 'flakes'); return (st.times?.length ?? 0) * (st.dose ?? 1) * 0.15 * (fd.mass < 5 ? 1 : 3);
}

export function checkup(g: Game, t: Tank, days: number, now = Date.now()): Finding[] {
  const out: Finding[] = []; const add = (id: string, label: string, sev: Sev, detail: string) => out.push({ id, label, sev, detail });
  if (!t.filled) { add('vide', 'Aquarium', 'info', 'Le bac est vide : rien ne peut souffrir de votre absence.'); return out; }
  const alive = t.fish.filter((f) => f.state !== 'dead').length;
  // 1. Nourriture
  const feeders = eqOf(t, 'feeder');
  if (!alive) add('nourriture', 'Nourriture', 'info', 'Aucun poisson à nourrir.');
  else if (!feeders.length) add('nourriture', 'Nourriture', days > 2 ? 'warn' : 'info', `Pas de distributeur automatique : personne ne nourrira les poissons pendant ${days} j (sauf une personne de confiance).`);
  else for (const f of feeders) {
    const st = f.eq!; const daily = feederDailyGrams(st); const stock = st.stock ?? 0; const inv = g.inv[st.food ?? 'flakes'] ?? 0;
    if (st.broken) add('nourriture', 'Distributeur', 'bad', 'En panne : il ne distribuera rien.');
    else if (!st.on) add('nourriture', 'Distributeur', 'bad', 'Éteint : il ne distribuera rien.');
    else if (daily <= 0) add('nourriture', 'Distributeur', 'bad', 'Aucun horaire programmé.');
    else {
      // le moteur retire la ration à la fois du distributeur ET du stock de l'inventaire : le plus petit des deux limite l'autonomie
      const auto = Math.min(stock, inv) / daily;
      add('nourriture', 'Distributeur', auto >= days ? 'ok' : auto >= 1 ? 'warn' : 'bad', `Autonomie ≈ ${auto.toFixed(1)} j (${stock.toFixed(1)} g dans le distributeur, ${inv.toFixed(1)} g en stock, ${daily.toFixed(2)} g/j)${auto < days ? ` — il faudra ${days} j` : ''}. Une réserve qui dure ne prouve pas que la ration suffit à ${alive} poisson(s) : voir la prévision.`);
    }
  }
  // 2. Eau osmosée
  const atos = eqOf(t, 'ato');
  if (!atos.length) add('eau', 'Évaporation', t.waterType === 'salt' ? 'bad' : days > 4 ? 'warn' : 'info', `Pas d'osmolateur : l'eau qui s'évapore n'est pas remplacée${t.waterType === 'salt' ? ' (en eau de mer la salinité monte)' : ''}.`);
  else for (const a of atos) add('eau', 'Osmolateur', a.eq!.broken || !a.eq!.on ? 'bad' : (a.eq!.stock ?? 0) < 5 ? 'warn' : 'ok', a.eq!.broken ? 'En panne.' : !a.eq!.on ? 'Éteint.' : `Réserve : ${(a.eq!.stock ?? 0).toFixed(1)} L sur ${eqById(a.def).cap ?? 20} L (voir la prévision pour savoir si elle suffit).`);
  // 3. État des équipements
  for (const i of t.items.filter((x) => x.kind === 'equip' && x.eq)) {
    const d = eqById(i.def), s = i.eq!;
    if (s.broken) add('equip', d.fr, 'bad', s.broken === 'dead' ? 'En panne : à remplacer avant de partir.' : 'Bloqué : à vérifier avant de partir.');
    else if (s.wear > 0.7) add('equip', d.fr, 'warn', `Usure ${Math.round(s.wear * 100)} % : risque de panne pendant l'absence.`);
    else if (d.kind === 'filter' && s.clog > 0.5) add('equip', d.fr, 'warn', `Encrassé à ${Math.round(s.clog * 100)} % : à nettoyer avant de partir.`);
    else if (d.kind === 'co2' && (s.stock ?? 0) < 60) add('equip', d.fr, 'info', `Bouteille de CO₂ presque vide (${(s.stock ?? 0).toFixed(0)} g) : le CO₂ s'arrêtera sans danger direct.`);
  }
  // 4. Entretien : faits connus du joueur uniquement
  const dWC = t.lastWC ? (now - t.lastWC) / 3_600_000 / 24 : null;
  add('entretien', 'Changement d’eau', 'info', dWC == null ? 'Aucun changement d’eau enregistré.' : `Dernier changement d’eau il y a ${dWC.toFixed(1)} j (temps réel). Conseil général : partir avec une eau fraîche et un filtre propre.`);
  const tests = Object.entries(t.tests); const recent = tests.filter(([, v]) => now - v.t < 3 * DAY * 1000);
  add('entretien', 'Mesures', recent.length ? 'ok' : 'info', recent.length ? `${recent.length} test(s) de moins de 3 j.` : 'Aucun test récent : mesurez avant de partir (nitrates, pH…).');
  // 4b. Canicule : les prévisions météo sont connues d'avance, le joueur peut donc être prévenu (événement déterministe par la date)
  { let heat = false; for (let d = 0; d <= days; d++) if (heatwaveAt(now + d * 86400000) > 0) heat = true;
    if (heat) add('canicule', 'Canicule prévue', 'warn', `Une canicule est annoncée pendant votre absence : la pièce sera plus chaude d'environ 5 °C. Sans ventilation ni refroidisseur, l'eau peut monter de plusieurs degrés ; vérifiez la température maximale supportée par vos poissons (ou coraux) et pensez à raccourcir l'éclairage.`); }
  { let cold = false; for (let d = 0; d <= days; d++) if (coldwaveAt(now + d * 86400000) > 0) cold = true;
    if (cold) add('froid', 'Vague de froid prévue', 'warn', `Une vague de froid est annoncée pendant votre absence : la pièce sera plus froide d'environ 5 °C. Vérifiez que le chauffage a la puissance suffisante et que sa consigne est réglée ; une coupure de courant serait alors plus risquée.`); }
  // 5. Électricité
  add('courant', 'Courant de secours', 'warn', `Le jeu ne propose aucun onduleur : en cas de coupure (≈ 1 par mois, de 15 min à ~3 h simulées), filtration, chauffage et éclairage s'arrêtent. Rien ne l'empêche.`);
  void derive;
  return out;
}

export interface RunResult { alive0: number; alive: number; levelPct: number; tempMin: number; tempMax: number; tempEnd: number; atoLeft: number | null; atoStart: number | null; feederLeft: number | null; outages: number; causes: Record<string, number> }
export interface Forecast { days: number; runs: RunResult[]; summary: Finding[] }

function one(g: Game, t: Tank, days: number, now: number): RunResult {
  const c = JSON.parse(JSON.stringify(g)) as Game; const ct = c.tanks.find((x) => x.id === t.id)!;
  const alive0 = ct.fish.filter((f) => f.state !== 'dead').length; const logStart = c.log.length;
  const ato = eqOf(ct, 'ato')[0]; const fd = eqOf(ct, 'feeder')[0]; const atoStart = ato ? ato.eq!.stock ?? 0 : null;
  let tempMin = ct.water.temp, tempMax = ct.water.temp; const steps = Math.max(1, Math.round(days * 4));
  for (let s = 0; s < steps; s++) { simulate(c, days * DAY / steps, now + (s * days * DAY / steps) * 1000, false); tempMin = Math.min(tempMin, ct.water.temp); tempMax = Math.max(tempMax, ct.water.temp); }
  const causes: Record<string, number> = {};
  for (const e of c.log.slice(logStart)) { const m = / mort(?:e)? dans .+? : (.+)\.$/.exec(e.msg); if (m) causes[m[1]] = (causes[m[2]] ?? 0) + 1; }
  const D = derive(ct);
  return { alive0, alive: ct.fish.filter((f) => f.state !== 'dead').length, levelPct: Math.round(ct.water.L / D.cap * 100), tempMin, tempMax, tempEnd: ct.water.temp, atoLeft: ato ? ato.eq!.stock ?? 0 : null, atoStart, feederLeft: fd ? fd.eq!.stock ?? 0 : null, outages: c.log.slice(logStart).filter((e) => /Coupure de courant/.test(e.msg)).length, causes };
}

/** Plusieurs simulations indépendantes (le moteur contient du hasard). Ne modifie pas `g`. */
export function forecast(g: Game, t: Tank, days: number, runs = 3, now = Date.now()): Forecast {
  const rs = Array.from({ length: runs }, () => one(g, t, days, now)); const out: Finding[] = [];
  const a0 = rs[0].alive0;
  if (a0) {
    const worst = Math.min(...rs.map((r) => r.alive)), losing = rs.filter((r) => r.alive < r.alive0).length;
    out.push({ id: 'pertes', label: 'Poissons au retour', sev: losing === 0 ? 'ok' : worst <= a0 / 2 || losing === runs ? 'bad' : 'warn', detail: `${a0} au départ ; au retour, ${rs.map((r) => r.alive).join(' / ')} selon ${runs} simulations${losing ? ` — pertes dans ${losing} sur ${runs}` : ''}.` });
    const causes: Record<string, number> = {}; for (const r of rs) for (const [k, v] of Object.entries(r.causes)) causes[k] = (causes[k] ?? 0) + v;
    if (Object.keys(causes).length) out.push({ id: 'causes', label: 'Causes observées', sev: 'info', detail: Object.entries(causes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ') + '.' });
  }
  const lv = rs.map((r) => r.levelPct); out.push({ id: 'niveau', label: 'Niveau d’eau', sev: Math.min(...lv) >= 95 ? 'ok' : Math.min(...lv) >= 85 ? 'warn' : 'bad', detail: `${Math.min(...lv)} % du volume utile au retour (pire cas).` });
  const ato = rs.filter((r) => r.atoStart != null); if (ato.length) { const empty = ato.filter((r) => (r.atoLeft ?? 0) < 0.3).length; out.push({ id: 'osmo', label: 'Réserve d’osmolateur', sev: empty === 0 ? 'ok' : empty === ato.length ? 'bad' : 'warn', detail: empty ? `Vide avant la fin dans ${empty} simulation(s) sur ${ato.length}.` : `Suffisante : il en reste ${Math.min(...ato.map((r) => r.atoLeft ?? 0)).toFixed(1)} L au minimum.` }); }
  const fe = rs.filter((r) => r.feederLeft != null); if (fe.length) { const empty = fe.filter((r) => (r.feederLeft ?? 0) < 0.05).length; out.push({ id: 'distrib', label: 'Distributeur', sev: empty === 0 ? 'ok' : 'warn', detail: empty ? `Vide avant la fin dans ${empty} simulation(s) sur ${fe.length} : les poissons jeûnent le reste du temps.` : 'La réserve dure jusqu’au retour (cela ne dit pas que la ration suffit : regardez les pertes ci-dessus).' }); }
  { let heat = false; for (let d = 0; d <= days; d++) if (heatwaveAt(now + d * 86400000) > 0) heat = true;
    if (heat) out.push({ id: 'chaleur', label: 'Canicule', sev: 'warn', detail: `Température d'eau maximale atteinte selon les simulations : ${Math.max(...rs.map((r) => r.tempMax)).toFixed(1)} °C.` }); }
  const outs = rs.reduce((s, r) => s + r.outages, 0); out.push({ id: 'coupures', label: 'Coupures de courant', sev: outs ? 'warn' : 'info', detail: `${outs} coupure(s) au total sur ${runs} simulations (température minimale atteinte : ${Math.min(...rs.map((r) => r.tempMin)).toFixed(1)} °C).` });
  return { days, runs: rs, summary: out };
}

export function loadFeeder(g: Game, t: Tank): { ok: boolean; msg: string } {
  const f = eqOf(t, 'feeder')[0]; if (!f) return { ok: false, msg: 'Pas de distributeur dans ce bac.' };
  const st = f.eq!; const fd = st.food ?? 'flakes'; const have = g.inv[fd] ?? 0; const add = Math.min(have, eqById(f.def).cap! - (st.stock ?? 0));
  if (add < 0.5) return { ok: false, msg: have < 0.5 ? 'Plus de cet aliment en stock (boutique › Consommables).' : 'Distributeur déjà plein.' };
  g.inv[fd] = have - add; st.stock = (st.stock ?? 0) + add; const m = `Distributeur rempli : +${add.toFixed(1)} g de ${foodById(fd).fr.toLowerCase()}.`; logAct(g, m, t); return { ok: true, msg: m };
}
export function setFeeder(g: Game, t: Tank, o: { dose?: number; times?: number[] }): { ok: boolean; msg: string } {
  const f = eqOf(t, 'feeder')[0]; if (!f) return { ok: false, msg: 'Pas de distributeur dans ce bac.' }; const st = f.eq!;
  if (o.dose != null) st.dose = Math.min(3, Math.max(0.5, o.dose));
  if (o.times) st.times = [...new Set(o.times.filter((h) => h >= 0 && h < 24))].sort((a, b) => a - b);
  const m = `Distributeur programmé : ${st.times?.length ?? 0} distribution(s) par jour, ration ×${st.dose ?? 1}.`; logAct(g, m, t); return { ok: true, msg: m };
}

export interface Autonomie { label: string; ratio: number; text: string; wait: boolean }
/** Barres d'autonomie des réserves pour une absence de `days` jours (mêmes données que `checkup`). Lecture seule. */
export function autonomies(g: Game, t: Tank, days: number): Autonomie[] {
  const out: Autonomie[] = [];
  if (!t.filled) return out;
  for (const f of eqOf(t, 'feeder')) {
    const st = f.eq!; const daily = feederDailyGrams(st); if (st.broken || !st.on || daily <= 0) { out.push({ label: 'Distributeur', ratio: 0, text: st.broken ? 'en panne' : !st.on ? 'éteint' : 'aucun horaire', wait: true }); continue; }
    const auto = Math.min(st.stock ?? 0, g.inv[st.food ?? 'flakes'] ?? 0) / daily;
    out.push({ label: 'Distributeur — autonomie', ratio: auto / days, text: `${auto.toFixed(1)} j sur ${days} j`, wait: auto < days });
  }
  for (const a of eqOf(t, 'ato')) {
    const cap = eqById(a.def).cap ?? 20; const stock = a.eq!.stock ?? 0;
    out.push({ label: 'Osmolateur — réserve', ratio: stock / cap, text: a.eq!.broken ? 'en panne' : !a.eq!.on ? 'éteint' : `${stock.toFixed(1)} / ${cap} L`, wait: !!a.eq!.broken || !a.eq!.on || stock / cap < 0.25 });
  }
  return out;
}
