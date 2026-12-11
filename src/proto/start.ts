// Écran de départ d'une partie de zéro : capital, mode, achat du premier aquarium. Aucune scène 3D ici :
// une fois le bac acheté, la partie est sauvegardée et la page se recharge, ce qui reconstruit toute la scène 3D aux dimensions du bac.
import { session } from './session';
import { buyTank, save } from '../sim/game';
import { TANK_MODELS } from '../data/equipment';
import type { WaterType } from '../core/types';

const g = session.g;
const eur = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €';
(window as unknown as { hideLoad?: () => void }).hideLoad?.();
const st = document.createElement('style');
st.textContent = `
#start{position:fixed;inset:0;overflow:auto;display:flex;justify-content:center;padding:40px 20px;background:radial-gradient(circle at 50% 30%,#1a2620,#05080a 72%);font-family:Georgia,"Iowan Old Style","Palatino Linotype",serif;color:#d6e4e6}
#start .box{width:min(1040px,100%)}#start h1{font-weight:400;font-style:italic;font-size:46px;color:#e6f0f1;margin:0}
#start .lead{font-style:italic;color:#9fb8bd;margin:6px 0 22px;font-size:15px;max-width:720px;line-height:1.5}
#start .card{padding:18px 22px;border-radius:20px;background:rgba(11,26,32,.55);border:1px solid rgba(140,180,190,.25);margin-bottom:16px}
#start h2{font-weight:400;font-style:italic;font-size:22px;color:#e6f0f1;margin:0 0 10px}
#start label{font-style:italic;color:#d6e4e6;font-size:14px}#start input[type=number],#start input[type=text],#start select{font:inherit;color:#e6f0f1;background:rgba(11,26,32,.7);border:1px solid rgba(140,180,190,.35);border-radius:10px;padding:7px 12px;margin-left:8px}
#start .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
#start .it{padding:14px;border-radius:16px;background:rgba(11,26,32,.5);border:1px solid rgba(140,180,190,.24);display:flex;flex-direction:column;gap:6px}
#start .it.sel{border-color:#7fb7b0;background:rgba(127,183,176,.12)}
#start .nm{font-size:18px;font-style:italic;color:#e6f0f1}#start .ds{font-size:12.5px;color:#9fb8bd;flex:1}
#start .mono{font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#d6e4e6}
#start button{font:inherit;font-style:italic;font-size:14px;color:#10201f;background:#7fb7b0;border:0;border-radius:999px;padding:8px 20px;cursor:pointer}#start button:disabled{opacity:.4;cursor:not-allowed}
#start button.sec{background:transparent;color:#d6e4e6;border:1px solid rgba(140,180,190,.35)}
#start .msg{margin-top:10px;font-style:italic;min-height:20px;color:#e58f6e}#start .warn{color:#e0a95c;font-style:italic;font-size:13px;margin-bottom:8px}
#start .row{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
`;
document.head.append(st);
const root = document.createElement('div'); root.id = 'start'; document.body.append(root);
let assist = true; let water: WaterType = 'fresh'; let chosen = 'std120'; let name = 'Mon premier aquarium'; let ack = !session.overwrites;
// Budgets proposés par le Master Prompt V3.0 (décision 1) ; ils restent à équilibrer sur les référentiels V2/V3 ; « Personnalisé » = le champ libre.
const BUDGETS: [string, number][] = [['Difficile', 1200], ['Économique', 2500], ['Normal', 4000], ['Confortable', 6000], ['Passionné', 10000], ['Créatif', 1e9]];
const untouched = () => g.ledger.spent === 0;

function render() {
  const money = g.money;
  root.innerHTML = '';
  const box = document.createElement('div'); box.className = 'box'; root.append(box);
  box.innerHTML = `<h1>Nouvelle partie</h1>
  <p class="lead">Vous partez de zéro : ni aquarium, ni matériel, ni poisson. Chaque achat, chaque oubli et chaque erreur auront des conséquences calculées par la simulation. Vous pouvez suivre les bonnes pratiques ou faire autrement.</p>
  ${session.overwrites ? `<div class="card"><div class="warn">Une partie existe déjà dans ce navigateur. En commençant, vous la remplacez (une copie de secours est conservée sous « aquascape.partie.v1.avantNouvelle »).</div><label><input type="checkbox" id="ack"> J'ai compris, remplacer la partie existante</label></div>` : ''}
  <div class="card"><h2>Capital</h2><div class="row"><span class="mono" id="cap">${money >= 1e9 ? 'illimité' : eur(money)}</span>
    ${untouched() ? `<label>Modifier : <input type="number" id="capIn" min="0" max="1000000" step="100" value="${Math.round(money)}"></label>${BUDGETS.map(([n, v]) => `<button class="sec" data-bd="${v}">${n} · ${v >= 1e9 ? 'illimité' : eur(v)}</button>`).join(' ')}` : ''}
  </div></div>
  <div class="card"><h2>Mode de construction</h2><div class="row"><label><input type="radio" name="as" value="1"${assist ? ' checked' : ''}> Construction assistée : un guide vous accompagne pas à pas (conseils, jamais d'interdiction)</label>
    <label><input type="radio" name="as" value="0"${assist ? '' : ' checked'}> Construction libre : aucune aide affichée</label></div>
    <div class="warn" style="margin:8px 0 0">Les deux modes donnent accès à tout. Le niveau d'assistance est indépendant du budget et se change à tout moment dans l'Atelier.</div></div>
  <div class="card"><h2>Eau et aquarium</h2>
    <div class="row" style="margin-bottom:12px"><label>Type d'eau :
      <select id="wt"><option value="fresh"${water === 'fresh' ? ' selected' : ''}>Eau douce</option><option value="salt"${water === 'salt' ? ' selected' : ''}>Eau de mer</option></select></label>
      <label>Nom : <input type="text" id="nm" maxlength="40" value="${name.replace(/"/g, '&quot;')}"></label></div>
    <div class="grid">${TANK_MODELS.map((m) => { const vol = m.l * m.h * m.d / 1000; return `<div class="it${m.id === chosen ? ' sel' : ''}" data-m="${m.id}"><div class="nm">${m.fr}</div><div class="mono">${m.l}×${m.d}×${m.h} cm · ${Math.round(vol)} L bruts</div><div class="ds">${m.desc}</div><div class="mono">${eur(m.price)}${m.price > money ? ' · trop cher' : ''}</div></div>`; }).join('')}</div>
    <div class="row" style="margin-top:14px"><button id="buy">Acheter ce premier aquarium</button><span class="mono" id="left"></span></div>
    <div class="msg" id="msg"></div></div>
  <p class="lead">Ensuite, dans l'« Atelier », vous choisirez le sol, le matériel, le décor, vous préparerez l'eau, ferez cycler le bac et introduirez les animaux quand vous le déciderez.</p>`;
  const m = TANK_MODELS.find((x) => x.id === chosen)!;
  const left = box.querySelector('#left') as HTMLElement; left.textContent = `Il vous restera ${money >= 1e9 ? 'un capital illimité' : eur(money - m.price)}`;
  const buy = box.querySelector('#buy') as HTMLButtonElement; buy.disabled = m.price > money || !ack;
  (box.querySelector('#ack') as HTMLInputElement | null)?.addEventListener('change', (e) => { ack = (e.target as HTMLInputElement).checked; buy.disabled = m.price > money || !ack; });
  box.querySelectorAll<HTMLElement>('[data-m]').forEach((el) => el.onclick = () => { chosen = el.dataset.m!; render(); });
  box.querySelectorAll<HTMLInputElement>('input[name=as]').forEach((r) => r.onchange = () => { assist = r.value === '1'; });
  (box.querySelector('#wt') as HTMLSelectElement).onchange = (e) => { water = (e.target as HTMLSelectElement).value as WaterType; };
  (box.querySelector('#nm') as HTMLInputElement).oninput = (e) => { name = (e.target as HTMLInputElement).value; };
  const capIn = box.querySelector('#capIn') as HTMLInputElement | null;
  if (capIn) { capIn.onchange = () => { const v = Math.min(1_000_000, Math.max(0, Math.round(+capIn.value || 0))); g.money = v; render(); }; box.querySelectorAll<HTMLElement>('[data-bd]').forEach((b) => b.onclick = () => { g.money = +b.dataset.bd!; render(); }); }
  buy.onclick = () => {
    g.settings.assist = assist;
    const msg = box.querySelector('#msg') as HTMLElement;
    if (g.tanks.length === 0) {
      const r = buyTank(g, { model: chosen, name: name.trim() || 'Mon aquarium', waterType: water });
      msg.textContent = r.msg; if (!r.ok) return;
    }
    // L'achat est fait : un nouvel appui ne rachète pas de bac, il réessaie seulement la sauvegarde.
    if (!save(g)) { msg.textContent = 'Achat effectué, mais la sauvegarde a échoué. Causes possibles : la partie est ouverte dans un autre onglet (fermez-le), ou le stockage du navigateur est plein. Appuyez de nouveau pour réessayer la sauvegarde.'; buy.textContent = 'Réessayer la sauvegarde'; return; }
    const p = new URLSearchParams(location.search); p.set('partie', 'reprise'); p.delete('capital'); location.search = p.toString();   // rechargement = reconstruction de la scène 3D
  };
}
render();
