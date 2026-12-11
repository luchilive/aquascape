// Préparer une absence : constats, gestes de dernière minute (mêmes gestes qu'à la main) et prévision par simulations sur copies.
// Aucune protection automatique : rien ici n'agit sur la partie à part les gestes explicites du joueur.
import type { Game, Tank } from '../core/types';
import { refillAto } from '../sim/game';
import { barHtml } from '../core/gauge';
import { serieInfo } from '../sim/quetes';
import { autonomies, checkup, forecast, loadFeeder, setFeeder, type Finding, type Forecast } from '../sim/vacation';

export interface Vacances { toggle(show?: boolean): void; close(): void; readonly open: boolean }
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
const ICON = { ok: '✓', info: 'i', warn: '!', bad: '✕' } as const; const COL = { ok: '#8fbf6c', info: '#9fb5c0', warn: '#e0a14a', bad: '#d9604a' } as const;

export function makeVacances(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void): Vacances {
  const el = document.createElement('div'); el.className = 'pe vac'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.vac .f{display:flex;gap:10px;padding:6px 0;border-bottom:1px solid rgba(230,214,170,.12);font-size:13px}.vac .f b.i{flex:none;width:20px;height:20px;border-radius:50%;text-align:center;line-height:20px;font-size:12px;color:#111}.vac .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0}`;
  document.head.append(st);
  let days = 7; let msg = ''; let fc: Forecast | null = null; let busy = false;
  const list = (fs: Finding[]) => fs.map((f) => `<div class="f"><b class="i" style="background:${COL[f.sev]}">${ICON[f.sev]}</b><div><b>${esc(f.label)}</b><br>${esc(f.detail)}</div></div>`).join('');
  /** Effet d'une absence sur la série de missions : le mode vacances ne la met pas en pause, seuls les jokers couvrent des jours manqués (choix de Lucas : ne rien changer, dire clairement ce qui se passe). */
  const serieHtml = (g: Game, d: number) => {
    const si = serieInfo(g); if (si.etat === 'aucune' || si.etat === 'rompue' || si.n === 0) return '';
    const manques = d + (si.etat === 'faite' ? 0 : 1);   // si le jour de départ n'est pas encore crédité, il compte aussi
    const tient = manques <= si.jokers;
    return `<div class="sub" style="margin:8px 0">Série de missions : ${si.n} jour(s), ${si.jokers} joker(s). Ce mode ne met pas la série en pause : ${tient ? `${manques} jour(s) manqué(s) seront couverts par vos jokers (ils seront consommés).` : `${manques} jour(s) manqué(s) dépassent vos jokers : la série repartira de 1 à votre retour (le record de ${si.best} jour(s) est conservé).`}</div>`;
  };
  function render() {
    const g = getG(), t = getTank();
    el.innerHTML = `<div class="head"><div><h2>Mode vacances</h2><div class="sub">${esc(t.name)} · préparer une absence</div></div><button class="x" id="vx">Fermer</button></div>
      <div class="sub">Rien n’est protégé automatiquement : un bac bien préparé tient, un bac négligé en subit les conséquences. Ce panneau vous montre l’état des réserves et vous laisse faire les gestes d’avant-départ.</div>
      <div class="row"><label>Durée de l’absence : <select id="vd">${[2, 3, 5, 7, 10, 14, 21, 30].map((d) => `<option${d === days ? ' selected' : ''} value="${d}">${d} jours</option>`).join('')}</select></label></div>
      ${serieHtml(g, days)}
      <h3>Autonomie des réserves</h3>${autonomies(g, t, days).map((x) => barHtml(x.label, x.ratio, x.text, x.wait ? 'wait' : '')).join('') || '<div class="sub">Aucune réserve à suivre (pas de distributeur ni d’osmolateur).</div>'}
      <h3>État avant départ</h3>${list(checkup(g, t, days))}
      <h3>Gestes d’avant-départ</h3>
      <div class="row"><button class="btn" id="vf">Remplir le distributeur depuis le stock</button><button class="btn" id="va">Remplir l’osmolateur</button>
        <label>Ration : <select id="vr">${[0.5, 1, 1.5, 2, 3].map((d) => `<option value="${d}">×${d}</option>`).join('')}</select></label><button class="btn" id="vs">Appliquer la ration</button></div>
      <div class="sub">Horaires, éclairage, CO₂ et autres réglages : atelier › matériel, ou panneau de l’équipement. <span style="color:#e58f6e">${esc(msg)}</span></div>
      <h3>Prévision</h3>
      <div class="row"><button class="btn" id="vp"${busy ? ' disabled' : ''}>${busy ? 'Calcul en cours…' : `Simuler ${days} jours sans intervention (3 simulations)`}</button></div>
      ${fc ? `<div class="sub">Estimation du moteur sur des copies de votre partie, sans toucher à la vôtre. Le hasard (coupures de courant, comportements) fait varier chaque simulation ; ce n’est pas une garantie, et les coefficients du moteur restent à valider. Prévision pour ${fc.days} jours.</div>${list(fc.summary)}` : '<div class="sub">Pas encore de prévision pour cette durée.</div>'}`;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
    q('#vx').onclick = () => toggle(false);
    q<HTMLSelectElement>('#vd').onchange = (e) => { days = +(e.target as HTMLSelectElement).value; fc = null; render(); };
    const say = (r: { ok: boolean; msg: string }) => { msg = r.msg; if (r.ok) { onChange(); fc = null; } render(); };
    q('#vf').onclick = () => say(loadFeeder(g, t)); q('#va').onclick = () => say(refillAto(g, t));
    q('#vs').onclick = () => say(setFeeder(g, t, { dose: +q<HTMLSelectElement>('#vr').value }));
    q('#vp').onclick = () => { busy = true; msg = ''; render(); setTimeout(() => { try { fc = forecast(g, t, days, 3); } finally { busy = false; render(); } }, 50); };
  }
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); } };
}
