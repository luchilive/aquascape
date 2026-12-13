// Tableau de bord de l'eau et de la population — direction E (Rivière + Atelier).
// Lit uniquement l'état simulé (tank.water, tank.history, tank.fish) ; n'écrit rien.
import type { Tank, HistPoint } from '../core/types';
import { speciesById } from '../data/species';
import { isAdult } from '../sim/fish';
import { derive } from '../sim/tank';
import { barHtml } from '../core/gauge';
import { eqById } from '../data/equipment';
import { medTimeline, MED_CONC_MAX } from '../data/meds';

type Lvl = 'ok' | 'warn' | 'bad';
/** Durée d'observation en quarantaine proposée comme repère (3 semaines) : paramètre de conception, pas une règle du moteur. */
const QUAR_DAYS = 21;
interface Param {
  id: keyof HistPoint | 'nh'; label: string; unit: string; dec: number;
  get: (t: Tank) => number; lo: number; hi: number;            // plage d'affichage de la jauge
  ok: [number, number]; warn: [number, number];                // plages « bon » et « à surveiller »
  note: string;
}

const salt = (t: Tank) => t.waterType === 'salt';
const PARAMS: Param[] = [
  { id: 'temp', label: 'Température', unit: '°C', dec: 1, get: (t) => t.water.temp, lo: 18, hi: 32, ok: [23, 27], warn: [21, 29], note: 'Plage tropicale douce' },
  { id: 'ph', label: 'pH', unit: '', dec: 2, get: (t) => t.water.ph, lo: 5.5, hi: 9, ok: [6.3, 7.9], warn: [6.0, 8.2], note: 'Calculé depuis KH et CO₂' },
  { id: 'nh', label: 'Ammonium NH₃/NH₄⁺', unit: 'mg/L', dec: 2, get: (t) => t.water.tan, lo: 0, hi: 1, ok: [0, 0.05], warn: [0, 0.3], note: 'Doit rester à zéro' },
  { id: 'no2', label: 'Nitrites NO₂⁻', unit: 'mg/L', dec: 2, get: (t) => t.water.no2, lo: 0, hi: 1, ok: [0, 0.05], warn: [0, 0.3], note: 'Toxique, cycle de l’azote' },
  { id: 'no3', label: 'Nitrates NO₃⁻', unit: 'mg/L', dec: 1, get: (t) => t.water.no3, lo: 0, hi: 100, ok: [0, 40], warn: [0, 80], note: 'Réduit par plantes et changements d’eau' },
  { id: 'o2', label: 'Oxygène dissous', unit: 'mg/L', dec: 1, get: (t) => t.water.o2, lo: 3, hi: 10, ok: [6, 20], warn: [4.5, 20], note: 'Baisse avec la chaleur et la charge' },
  { id: 'kh', label: 'KH (carbonates)', unit: '°dKH', dec: 1, get: (t) => t.water.alk, lo: 0, hi: 15, ok: [2, 12], warn: [1, 14], note: 'Tampon du pH' },
  { id: 'po4', label: 'Phosphates PO₄³⁻', unit: 'mg/L', dec: 2, get: (t) => t.water.po4, lo: 0, hi: 2.5, ok: [0, 1], warn: [0, 2], note: 'Moteur des algues' },
];

function judge(p: Param, v: number, t: Tank): Lvl {
  if (salt(t)) {
    if (p.id === 'ph') return v >= 7.9 && v <= 8.4 ? 'ok' : v >= 7.6 && v <= 8.6 ? 'warn' : 'bad';
    if (p.id === 'no3') return v < 10 ? 'ok' : v < 25 ? 'warn' : 'bad';
    if (p.id === 'po4') return v < 0.1 ? 'ok' : v < 0.3 ? 'warn' : 'bad';
  }
  if (v >= p.ok[0] && v <= p.ok[1]) return 'ok';
  if (v >= p.warn[0] && v <= p.warn[1]) return 'warn';
  return 'bad';
}
const COLOR: Record<Lvl, string> = { ok: '#9fbf7a', warn: '#e6b95e', bad: '#e58f6e' };
/** Cause probable et geste à faire, déduits de l'état réel du bac (pas de texte générique). */
function cause(id: Param['id'], v: number, t: Tank): string | null {
  const D = derive(t), w = t.water, alive = t.fish.filter((x) => x.state !== 'dead');
  const on = (k: string) => D.eq.some((e) => e.def.kind === k && e.st.on && e.st.broken !== 'dead');
  const broken = D.eq.filter((e) => e.st.broken).map((e) => e.def.fr);
  const out = (t.outage ?? 0) > 0, plants = D.plantItems.length, vol = Math.max(10, w.L);
  const load = alive.reduce((s, x) => s + speciesById(x.sp).ma * x.len ** 3, 0) / vol;  // g de poisson par litre
  const salt = t.waterType === 'salt';
  const filt = on('filter') || on('sump') || (salt && on('pump'));
  if (out) return 'Cause : la coupure de courant en cours. À faire : attendre le retour du courant, ne pas nourrir.';
  if (broken.length && (id === 'temp' || id === 'o2' || id === 'nh' || id === 'no2')) return `Cause probable : matériel en panne (${broken.join(', ')}). À faire : réparer ou remplacer.`;
  switch (id) {
    case 'temp': return v > 27.5 ? (on('chiller') ? 'Cause : chaleur ambiante plus forte que le refroidissement. À faire : baisser la consigne ou ventiler.' : 'Cause probable : éclairage et pièce chaude, aucun refroidisseur. À faire : réduire la durée d’éclairage ou ajouter un refroidisseur.') : (on('heater') ? 'Cause : chauffage trop faible pour ce volume ou consigne basse. À faire : relever la consigne ou ajouter un chauffage.' : 'Cause : aucun chauffage actif. À faire : installer ou allumer un chauffage.');
    case 'nh': return !t.stats.cycled && !filt ? (salt ? 'Cause : ni roche ni brassage en marche, donc presque aucune bactérie. À faire : poser de la roche (idéalement vivante), brasser l’eau et laisser le cycle s’établir.' : 'Cause : bac sans filtration ni bactéries installées. À faire : installer un filtre et laisser le cycle s’établir.') : !t.stats.cycled ? 'Cause : cycle de l’azote pas encore établi. À faire : patienter, ne pas surcharger, nourrir peu, tester souvent.' : load > 0.35 ? 'Cause probable : trop de poissons pour le volume. À faire : réduire la population et changer l’eau.' : 'Cause probable : nourriture non mangée ou poisson mort. À faire : retirer les restes, siphonner, nourrir moins.';
    case 'no2': return !t.stats.cycled ? 'Cause : cycle de l’azote en cours (bactéries pas encore assez nombreuses). À faire : patienter, changements d’eau partiels, nourrir peu.' : !filt ? (salt ? 'Cause : brassage arrêté, la roche manque d’oxygène. À faire : relancer les pompes.' : 'Cause : filtre arrêté, les bactéries manquent d’oxygène. À faire : relancer le filtre.') : 'Cause probable : colonie bactérienne perturbée (filtre rincé à l’eau du robinet, traitement, surcharge). À faire : changer l’eau, ne pas nettoyer le filtre pendant quelques semaines.';
    case 'no3': return plants < 6 ? 'Cause : peu de plantes pour consommer les nitrates et eau pas assez renouvelée. À faire : changer 25 à 30 % de l’eau et planter davantage.' : 'Cause : accumulation naturelle des déchets. À faire : changement d’eau partiel régulier, nourrir un peu moins.';
    case 'o2': return v < 6 && w.temp > 27 ? 'Cause : eau chaude, qui retient moins d’oxygène. À faire : refroidir, augmenter la surface agitée.' : !filt ? (salt ? 'Cause : pas de brassage de surface. À faire : relancer ou ajouter une pompe.' : 'Cause : pas de brassage de surface (filtre arrêté). À faire : relancer le filtre ou ajouter une pompe.') : 'Cause probable : charge en poissons ou algues qui consomment la nuit. À faire : plus de brassage en surface, réduire la population.';
    case 'ph': return v < 6.3 ? 'Cause : KH faible ou CO₂ élevé. À faire : vérifier le KH et le CO₂ ; remonter le KH progressivement.' : 'Cause probable : KH élevé ou manque de CO₂. À faire : mélanger de l’eau osmosée, éviter les variations brusques.';
    case 'kh': return v < 2 ? 'Cause : les carbonates s’épuisent avec le temps. À faire : ajouter du bicarbonate (KH+) à petites doses.' : 'Cause : eau du robinet ou roches calcaires dissoutes. À faire : couper avec de l’eau osmosée.';
    case 'po4': return 'Cause : nourriture, eau du robinet et déchets. À faire : nourrir moins, changer l’eau, plantes à croissance rapide ; surveiller les algues.';
    default: return null;
  }
}
const WORD: Record<Lvl, string> = { ok: 'bon', warn: 'à surveiller', bad: 'critique' };

const f = (v: number, d: number) => v.toFixed(d).replace('.', ',');

function spark(vals: number[], color: string, p: Param): string {
  const W = 200, H = 46;
  if (vals.length < 2) return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}"><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="${color}" stroke-opacity=".35" stroke-dasharray="3 4"/></svg>`;
  let mn = Math.min(...vals), mx = Math.max(...vals); const minSpan = (p.hi - p.lo) * 0.04;
  if (mx - mn < minSpan) { const c = (mx + mn) / 2; mn = c - minSpan / 2; mx = c + minSpan / 2; }
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * W).toFixed(1)},${(H - 5 - (v - mn) / (mx - mn) * (H - 10)).toFixed(1)}`);
  const area = `0,${H} ${pts.join(' ')} ${W},${H}`;
  const last = pts[pts.length - 1].split(',');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none"><polygon points="${area}" fill="${color}" fill-opacity=".13"/><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><i class="dot" style="left:calc(${(+last[0] / W * 100).toFixed(1)}% - 4px);top:${(+last[1]).toFixed(1)}px;background:${color}"></i>`;
}

function gauge(p: Param, v: number, t: Tank): string {
  const pos = Math.max(0, Math.min(1, (v - p.lo) / (p.hi - p.lo))) * 100;
  const a = Math.max(0, (p.ok[0] - p.lo) / (p.hi - p.lo)) * 100, b = Math.min(1, (p.ok[1] - p.lo) / (p.hi - p.lo)) * 100;
  void t;
  return `<div class="gz"><span class="zok" style="left:${a}%;width:${Math.max(0, b - a)}%"></span><span class="gm" style="left:calc(${pos}% - 1px)"></span></div>`;
}

export interface Dashboard { toggle(show?: boolean): void; update(): void; el: HTMLElement; readonly visible: boolean; sampleNow(): void }

export function makeDashboard(tank: () => Tank, host: HTMLElement): Dashboard {
  const style = document.createElement('style');
  style.textContent = `
#dash{position:absolute;left:50%;top:calc(50% - 4px);transform:translate(-50%,-50%);width:min(1180px,94vw);max-height:calc(100vh - 240px);overflow:auto;display:none;padding:26px 30px 24px;border-radius:28px;
 background:linear-gradient(160deg,rgba(27,42,48,.74),rgba(27,42,48,.68));backdrop-filter:blur(18px) saturate(1.2);border:1px solid rgba(140,180,190,.3);
 box-shadow:0 20px 70px rgba(0,0,0,.55),inset 0 0 0 5px rgba(214,228,230,.03);font-family:Georgia,"Iowan Old Style","Palatino Linotype",serif;color:#d6e4e6;pointer-events:auto}
#dash.on{display:block}
#dash h2{font-weight:400;font-style:italic;font-size:32px;color:#e6f0f1;margin:0}
#dash .sub{font-style:italic;font-size:13.5px;color:#9fb8bd;margin:2px 0 18px}
#dash .head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
#dash .x{font:inherit;font-style:italic;color:#d6e4e6;background:transparent;border:1px solid rgba(140,180,190,.35);border-radius:999px;padding:7px 18px;cursor:pointer}
#dash .x:hover{background:rgba(127,183,176,.18)}
#dash .tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
#dash .tile{position:relative;padding:14px 15px 10px;border-radius:16px;background:rgba(11,26,32,.5);border:1px solid rgba(140,180,190,.26)}
#dash .tile .lab{font-style:italic;font-size:13px;color:#d6e4e6;display:flex;justify-content:space-between;align-items:center;gap:6px}
#dash .tile .st{font-size:11px;font-style:normal;letter-spacing:.06em;text-transform:uppercase}
#dash .val{font-family:ui-monospace,Menlo,"SF Mono",monospace;font-variant-numeric:tabular-nums;font-size:30px;color:#e6f0f1;letter-spacing:-.02em;margin:4px 0 6px}
#dash .val small{font-size:12px;color:#9fb8bd;margin-left:5px;letter-spacing:0}
#dash .gz{position:relative;height:5px;border-radius:5px;background:rgba(255,255,255,.1);margin-bottom:8px}
#dash .zok{position:absolute;top:0;bottom:0;background:rgba(159,191,122,.38);border-radius:5px}
#dash .gm{position:absolute;top:-3px;width:2px;height:11px;background:#e6f0f1;border-radius:1px}
#dash .sp{position:relative;height:46px}#dash .dot{position:absolute;width:8px;height:8px;border-radius:50%;margin-top:-4px;box-shadow:0 0 0 3px rgba(0,0,0,.25)}
#dash .nt{font-size:11.5px;font-style:italic;color:#7f9ca2;margin-top:6px;display:flex;justify-content:space-between;font-family:inherit}
#dash .nt b{font-family:ui-monospace,Menlo,monospace;font-style:normal;font-weight:400}
#dash .cols{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:14px}
#dash .card{padding:16px 18px;border-radius:16px;background:rgba(11,26,32,.45);border:1px solid rgba(140,180,190,.22)}
#dash h3{margin:0 0 10px;font-weight:400;font-style:italic;font-size:14px;color:#9fbf7a;letter-spacing:.02em}
#dash .brow{display:grid;grid-template-columns:140px 1fr 34px;gap:10px;align-items:center;margin:6px 0;font-size:13px}
#dash .brow .bn{font-style:italic;color:#d6e4e6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dash .bar{height:8px;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden}#dash .bar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#9fbf7a,#e3f1c0)}
#dash .mono{font-family:ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums;text-align:right;color:#fff}
#dash .kv{display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid rgba(140,180,190,.14)}
#dash .kv span{font-style:italic;color:#9fb8bd}#dash .kv b{font-family:ui-monospace,Menlo,monospace;font-weight:400;color:#fff}
#dash .al{font-size:13px;margin:6px 0;display:flex;gap:9px;align-items:flex-start;line-height:1.4}#dash .al small{display:block;margin-top:2px;font-style:italic;color:#7f9ca2;font-size:12px;line-height:1.35}#dash .al i{flex:none;width:9px;height:9px;border-radius:50%;margin-top:5px}
#dash .foot{margin-top:12px;font-size:12px;font-style:italic;color:#7f9ca2;display:flex;justify-content:space-between}
@media(max-width:900px){#dash .tiles{grid-template-columns:repeat(2,1fr)}#dash .cols{grid-template-columns:1fr}}`;
  document.head.append(style);
  const el = document.createElement('div'); el.id = 'dash'; el.className = 'panel-free'; host.append(el);

  const buf: HistPoint[] = [];                    // échantillons en direct, ~1,5 s
  let visible = false; let acc = 0;
  const sampleNow = () => {
    const w = tank().water; buf.push({ t: Date.now(), temp: w.temp, ph: w.ph, tan: w.tan, no2: w.no2, no3: w.no3, o2: w.o2, po4: w.po4, kh: w.alk, sal: w.sal });
    if (buf.length > 160) buf.shift();
  };
  const series = (p: Param): number[] => {
    const t = tank(); const h = t.history;
    const pick = (x: HistPoint) => (p.id === 'nh' ? x.tan : (x as unknown as Record<string, number>)[p.id as string]);
    if (h.length >= 12) return [...h.slice(-90).map(pick), p.get(t)];
    return buf.map(pick);
  };

  /** Minuteries du bac : chaque barre est un temps ou une réserve qui s'écoule, lue dans l'état simulé. */
  function timers(t: Tank): string {
    const rows: string[] = []; const days = (ms: number) => ms / 86_400_000;
    if (t.lastWC) { const d = days(Date.now() - t.lastWC); rows.push(barHtml('Dernier changement d’eau', d / 7, `il y a ${d < 1 ? `${Math.max(1, Math.round(d * 24))} h` : `${d.toFixed(1)} j`} · repère 7 j`, d > 7 ? 'wait' : '')); }
    for (const it of t.items) if (it.kind === 'equip' && it.eq) { const d = eqById(it.def), st = it.eq;
      if (st.sav) { rows.push(barHtml(`${d.fr} — chez le SAV`, 0, 'voir Atelier › Appareils & SAV', 'wait')); continue; }
      if (d.cap && st.stock != null && (d.kind === 'co2' || d.kind === 'ato' || d.kind === 'feeder')) rows.push(barHtml(`${d.fr} — réserve`, st.stock / d.cap, `${f(st.stock, d.kind === 'ato' ? 1 : 0)} / ${d.cap} ${d.kind === 'ato' ? 'L' : 'g'}`, st.stock / d.cap < 0.15 ? 'wait' : ''));
      if (!d.wearless) rows.push(barHtml(`${d.fr} — usure`, st.wear, `${Math.round(st.wear * 100)} % · ${Math.round(st.hours)} h de service`, st.broken || st.wear > 0.8 ? 'wait' : '')); }
    if ((t.bio.aiptasia ?? 0) > 0.05) rows.push(barHtml('Petites anémones indésirables (Aiptasia)', t.bio.aiptasia ?? 0, (t.bio.aiptasia ?? 0) > 0.3 ? 'nombreuses : gênent les coraux' : 'peu nombreuses ; baissent d’elles-mêmes si l’eau est pauvre', (t.bio.aiptasia ?? 0) > 0.3 ? 'wait' : ''));
    if ((t.bio.snails ?? 0) > 0.05) rows.push(barHtml('Escargots de plantes', t.bio.snails ?? 0, (t.bio.snails ?? 0) > 0.5 ? 'très nombreux : beaucoup de déchets ou de restes' : 'broutent les algues ; leur nombre suit la nourriture disponible', ''));
    if ((t.bio.flat ?? 0) > 0.05) rows.push(barHtml('Vers plats', t.bio.flat ?? 0, (t.bio.flat ?? 0) > 0.3 ? 'nombreux : gênent les coraux' : 'peu nombreux ; baissent d’eux-mêmes si l’eau est pauvre', (t.bio.flat ?? 0) > 0.3 ? 'wait' : ''));
    if ((t.bio.cyano ?? 0) > 0.05) rows.push(barHtml('Voile visqueux sur le sol', t.bio.cyano ?? 0, 'souvent lié aux déchets accumulés et à une eau peu brassée', (t.bio.cyano ?? 0) > 0.3 ? 'wait' : ''));
    if ((t.bio.diatom ?? 0) > 0.1) rows.push(barHtml('Dépôt brun (diatomées)', t.bio.diatom ?? 0, 'normal en bac jeune, disparaît en général avec la maturité', ''));
    for (const m of medTimeline(t.bio)) rows.push(barHtml(`${m.fr} — dans l’eau`, m.conc / MED_CONC_MAX, m.hEffective > 0 ? `agit encore ≈ ${f(m.hEffective, 0)} h de bac · disparu dans ≈ ${f(m.hGone, 0)} h` : `n’agit plus · disparaît dans ≈ ${f(m.hGone, 0)} h`, m.hEffective > 0 ? '' : 'wait'));
    const sick = t.fish.filter((x) => x.state !== 'dead' && x.disease);
    if (sick.length) { const avg = sick.reduce((s, x) => s + x.disease!.sev, 0) / sick.length; rows.push(barHtml(`Signes anormaux — ${sick.length} poisson${sick.length > 1 ? 's' : ''}`, avg, avg < 0.3 ? 'léger' : avg < 0.6 ? 'marqué' : 'sévère', 'wait')); }
    // Jeunes : progression de taille vers l'âge adulte (la maturité sexuelle exige aussi l'âge, comme dans le moteur)
    const young = new Map<string, typeof t.fish>(); for (const x of t.fish) if (x.state !== 'dead' && !isAdult(x, speciesById(x.sp))) { const a2 = young.get(x.sp) ?? []; a2.push(x); young.set(x.sp, a2); }
    for (const [spId, fs] of young) { const s = speciesById(spId); const p = fs.reduce((q, x) => q + Math.min(1, x.len / (x.lenMax * 0.78)), 0) / fs.length; const len = fs.reduce((q, x) => q + x.len, 0) / fs.length;
      const mat = s.repro?.matDays ? Math.max(0, ...fs.map((x) => (s.repro.matDays * 24 - x.ageH) / 24)) : 0;
      rows.push(barHtml(`Jeunes ${s.fr} (${fs.length})`, p, `${f(len, 1)} cm sur ≈ ${f(fs[0].lenMax, 1)} cm adultes${mat > 0 ? ` · maturité sexuelle dans ≈ ${f(mat, 0)} j de bac` : ''}`)); }
    for (const x of t.fish) if (x.state !== 'dead' && x.preg) { const s = speciesById(x.sp); const tot = (s.repro?.gestDays ?? 0) * 24; if (tot > 0) rows.push(barHtml(`${s.repro.type === 'egg-carry' ? 'Œufs portés' : 'Gestation'} — ${s.fr}`, 1 - x.preg.t / tot, `${s.repro.type === 'egg-carry' ? 'éclosion' : 'mise bas'} dans ≈ ${x.preg.t < 1 ? '< 1' : f(x.preg.t, 0)} h de bac · ${x.preg.n} ${s.repro.type === 'egg-carry' ? 'jeunes' : 'alevins'} attendus`)); }
    if (t.quarantine) { const qf = t.fish.filter((x) => x.state !== 'dead'); if (qf.length) { const mn = Math.min(...qf.map((x) => x.quarantineH ?? 0)) / 24; rows.push(barHtml('Quarantaine — observation du dernier arrivé', mn / QUAR_DAYS, `${f(mn, 1)} j de bac · repère ≈ ${QUAR_DAYS} j (à adapter : repère de conception)`)); } }
    for (const c of t.clutches ?? []) { const t0 = c.t0 ?? Math.max(c.t, 1); rows.push(barHtml(`${c.carried ? 'Œufs incubés en bouche' : 'Ponte'} — ${speciesById(c.sp).fr} (${c.n} œufs)`, 1 - c.t / t0, `éclosion dans ${c.t < 1 ? '< 1' : Math.round(c.t)} h`)); }
    return rows.length ? `<div class="card" style="margin-top:12px"><h3>Minuteries du bac</h3>${rows.join('')}</div>` : '';
  }
  function render() {
    const t = tank(); const live = t.history.length >= 12;
    const lv = PARAMS.map((p) => ({ p, v: p.get(t), l: judge(p, p.get(t), t) }));
    const worst = lv.some((x) => x.l === 'bad') ? 'bad' : lv.some((x) => x.l === 'warn') ? 'warn' : 'ok';
    const alive = t.fish.filter((x) => x.state !== 'dead');
    const avg = (k: 'health' | 'reserve' | 'stress') => (alive.length ? alive.reduce((s, x) => s + (k === 'reserve' ? x[k] * 100 : x[k]), 0) / alive.length : 0);
    const sick = alive.filter((x) => x.disease).length, hungry = alive.filter((x) => x.reserve < 0.3).length, stressed = alive.filter((x) => x.stress > 60).length;
    const counts = new Map<string, number>(); for (const x of alive) counts.set(x.sp, (counts.get(x.sp) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 9); const maxN = top[0]?.[1] ?? 1;
    const tiles = lv.map(({ p, v, l }) => {
      const s = series(p); const d = s.length > 1 ? s[s.length - 1] - s[0] : 0; const arrow = Math.abs(d) < (p.hi - p.lo) * 0.004 ? '→' : d > 0 ? '↗' : '↘';
      return `<div class="tile"><div class="lab"><span>${p.label}</span><span class="st" style="color:${COLOR[l]}">${WORD[l]}</span></div>
        <div class="val">${f(v, p.dec)}<small>${p.unit}</small></div>${gauge(p, v, t)}
        <div class="sp">${spark(s, COLOR[l], p)}</div><div class="nt"><span>${p.note}</span><b>${arrow}</b></div></div>`;
    }).join('');
    const alerts: [Lvl, string][] = [];
    for (const { p, v, l } of lv) if (l !== 'ok') { const c = cause(p.id, v, t); alerts.push([l, `${p.label} : ${f(v, p.dec)} ${p.unit} — ${WORD[l]}.${c ? `<small>${c}</small>` : ''}`]); }
    if (t.leak) alerts.unshift(['bad', `Fuite de joint : le niveau baisse (≈ ${(t.leak * 100).toFixed(1)} % du volume par heure). Réparez-la au silicone (Entretien) puis complétez le niveau.`]);
    if ((t.outage ?? 0) > 0) alerts.unshift(['bad', `Coupure de courant : encore ≈ ${Math.max(1, Math.round((t.outage ?? 0) * 60))} min. Filtration, chauffage et éclairage à l’arrêt.`]);
    if (sick) alerts.push(['bad', `${sick} poisson${sick > 1 ? 's' : ''} malade${sick > 1 ? 's' : ''} : isoler en quarantaine.`]);
    if (hungry) alerts.push(['warn', `${hungry} poisson${hungry > 1 ? 's' : ''} avec de faibles réserves : nourrir.`]);
    if (stressed) alerts.push(['warn', `${stressed} poisson${stressed > 1 ? 's' : ''} stressé${stressed > 1 ? 's' : ''} (compagnons, eau ou cachettes).`]);
    if (!alerts.length) alerts.push(['ok', 'Tout est stable. Rien à signaler.']);
    el.innerHTML = `<div class="head"><div><h2>Tableau de bord</h2><div class="sub">${t.name} · ${t.water.L ? f(t.water.L, 0) + ' L' : ''} · cycle de l’azote ${t.stats.cycled ? 'établi' : 'en cours'} · état général : <span style="color:${COLOR[worst]}">${WORD[worst]}</span></div></div><button class="x" id="dx">Fermer · B</button></div>
      <div class="tiles">${tiles}</div>
      <div class="cols">
        <div class="card"><h3>Population · ${alive.length} poissons</h3>${top.map(([id, n]) => `<div class="brow"><span class="bn">${speciesById(id).fr}</span><div class="bar"><i style="width:${(n / maxN * 100).toFixed(0)}%"></i></div><span class="mono">${n}</span></div>`).join('')}
          <div style="margin-top:12px"><div class="kv"><span>Santé moyenne</span><b>${f(avg('health'), 0)} %</b></div><div class="kv"><span>Réserves moyennes</span><b>${f(avg('reserve'), 0)} %</b></div><div class="kv"><span>Stress moyen</span><b>${f(avg('stress'), 0)} %</b></div></div></div>
        <div class="card"><h3>À surveiller</h3>${alerts.map(([l, m]) => `<div class="al"><i style="background:${COLOR[l]}"></i><span>${m}</span></div>`).join('')}
          <h3 style="margin-top:16px">Bilan</h3><div class="kv"><span>Poissons malades</span><b>${sick}</b></div><div class="kv"><span>Salinité</span><b>${f(t.water.sal, 1)} ‰</b></div><div class="kv"><span>Plantes</span><b>${t.items.filter((i) => i.kind === 'plant').length}</b></div></div>
      </div>
      ${timers(t)}
      <div class="foot"><span>Courbes : ${live ? 'historique du bac (10 min simulées par point)' : 'mesures en direct des dernières minutes'} · zone verte = plage idéale</span><span>Valeurs réelles de la simulation</span></div>`;
    el.querySelector('#dx')?.addEventListener('click', () => api.toggle(false));
  }

  const api: Dashboard = {
    el, get visible() { return visible; }, sampleNow,
    toggle(show) { visible = show ?? !visible; el.classList.toggle('on', visible); if (visible) render(); },
    update() { acc++; if (acc % 1 === 0) sampleNow(); if (visible && acc % 2 === 0) render(); },
  };
  return api;
}
