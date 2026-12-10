// Navigateur Internet fictif. Chaque site a son identité, son état d'avancement et un lien avec le moteur.
// Tout est fictif : aucune transaction réelle, aucune API payante. Le registre SITES prépare les sites futurs.
import type { Game, Tank } from '../core/types';
import { buyFish, sellFish } from '../sim/game';
import { SPECIES } from '../data/species';
import { purchaseAdvice } from './guide';
import { SPECIES_META } from '../data/knowledge';

export type SiteState = 'ouvert' | 'prevu';
export interface Site { id: string; nom: string; url: string; accroche: string; etat: SiteState; teinte: string; fond: string; note: string }
// Registre : ajouter un site = ajouter une ligne ici + une fonction de rendu. Les sites 'prevu' affichent une page d'attente honnête.
export const SITES: Site[] = [
  { id: 'wikifish', nom: 'WikiFish', url: 'wikifish.fict/accueil', accroche: 'L’encyclopédie libre des aquariophiles', etat: 'ouvert', teinte: '#9ec5d9', fond: '#0f1b22', note: 'Fiches du référentiel, avec la nature de chaque donnée.' },
  { id: 'fishland', nom: 'FishLand', url: 'fishland.fict/poissons', accroche: 'Animalerie en ligne — livraison en 24 h', etat: 'ouvert', teinte: '#f0b45a', fond: '#241a0e', note: 'Achat d’animaux dans l’aquarium actif (mêmes prix et règles que la Boutique).' },
  { id: 'lebonfish', nom: 'LeBonFish', url: 'lebonfish.fict/annonces', accroche: 'Petites annonces entre aquariophiles', etat: 'prevu', teinte: '#d98a6a', fond: '#211410', note: 'Occasion, cessions, ventes d’alevins : nécessite un marché simulé (prix, vendeurs, défauts), pas encore construit.' },
  { id: 'reefland', nom: 'ReefLand', url: 'reefland.fict', accroche: 'Récifs & coraux', etat: 'prevu', teinte: '#e87fa0', fond: '#1e1018', note: 'Dépend des contrats corail/invertébrés (non livrés).' },
  { id: 'plantfish', nom: 'PlantFish', url: 'plantfish.fict', accroche: 'Plantes & aquascaping', etat: 'prevu', teinte: '#8fd18f', fond: '#0f1f12', note: 'Dépend du référentiel plantes (V5+).' },
  { id: 'fishforum', nom: 'FishForum', url: 'fishforum.fict', accroche: 'Conseils de la communauté', etat: 'prevu', teinte: '#c4b0e8', fond: '#17142b', note: 'Contenu éditorial à écrire ; les conseils devront rester étiquetés « avis ».' },
  { id: 'fishlab', nom: 'FishLab', url: 'fishlab.fict', accroche: 'Analyses d’eau', etat: 'prevu', teinte: '#8fe0d6', fond: '#0d1f1e', note: 'Analyses en laboratoire : lié aux tests d’eau du moteur.' },
  { id: 'fishmarket', nom: 'FishMarket', url: 'fishmarket.fict/vendre', accroche: 'Vente de vos alevins et élevages', etat: 'ouvert', teinte: '#e8d98f', fond: '#221e0c', note: 'Seuls les poissons nés dans votre bac se vendent ; le prix dépend de l’espèce et de la taille atteinte.' },
  { id: 'fishdesign', nom: 'FishDesign', url: 'fishdesign.fict', accroche: 'Meubles et décors', etat: 'prevu', teinte: '#d0d0d0', fond: '#18181a', note: 'Dépend des modèles 3D de meubles.' },
  { id: 'fishnews', nom: 'FishNews', url: 'fishnews.fict', accroche: 'Actualités du hobby', etat: 'prevu', teinte: '#ff9b8f', fond: '#241211', note: 'Événements fictifs (pénuries, concours) à brancher à l’économie.' },
  { id: 'fishsocial', nom: 'FishSocial', url: 'fishsocial.fict', accroche: 'Partagez votre bac', etat: 'prevu', teinte: '#8fb4ff', fond: '#10172b', note: 'Fictif uniquement : aucune publication réelle.' },
  { id: 'aquaconnect', nom: 'AquaConnect', url: 'aquaconnect.fict', accroche: 'Concours et événements', etat: 'prevu', teinte: '#f0a8e8', fond: '#22112a', note: 'Source de gains futurs (concours).' },
];

const eur = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 10 ? 2 : 0 }) + ' €';
const CONF: Record<string, string> = { high: 'haute', medium: 'moyenne', low: 'faible' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export interface Internet { toggle(show?: boolean): void; close(): void; readonly open: boolean }

export function makeInternet(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void): Internet {
  const el = document.createElement('div'); el.className = 'pe net'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.net .bar{display:flex;gap:10px;align-items:center;margin-bottom:12px}.net .url{flex:1;font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#e8dcc0;background:rgba(0,0,0,.35);border:1px solid rgba(230,214,170,.25);border-radius:999px;padding:7px 16px}
  .net .site{border-radius:18px;padding:18px 22px;border:1px solid var(--tn)}.net .site h2{color:var(--tn)}.net .tag.cat{border-color:var(--tn)}
  .net .tbl{width:100%;border-collapse:collapse;font-size:13px}.net .tbl td,.net .tbl th{padding:5px 8px;border-bottom:1px solid rgba(230,214,170,.14);text-align:left;vertical-align:top}
  .net .home{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.net .home .it{cursor:pointer}.net .badge{font-size:11px;padding:2px 9px;border-radius:999px;border:1px solid rgba(230,214,170,.35)}`;
  document.head.append(st);
  let page = 'home'; let sel = 'neon'; let msg = ''; let good = true; let qty: Record<string, number> = {};

  function wiki(): string {
    const s = SPECIES.find((x) => x.id === sel) ?? SPECIES[0]; const meta = SPECIES_META.find((m) => m.id === s.id);
    const ev = (field: string) => (meta?.evidence ?? []).filter((e) => e.field.toLowerCase().includes(field));
    // Chaque ligne annonce la nature de la donnée. Sans preuve enregistrée, elle est étiquetée comme estimation/coefficient, jamais comme fait.
    const row = (label: string, val: string, key: string, kind: 'sci' | 'coef' = 'sci') => { const e = ev(key); const nature = e.length ? `source enregistrée · confiance ${CONF[e[0].confidence]}` : kind === 'coef' ? 'coefficient de simulation' : 'estimation, non sourcée dans le référentiel'; return `<tr><td>${label}</td><td><b>${val}</b></td><td><small>${nature}</small></td></tr>`; };
    return `<div class="tags" style="margin-bottom:10px">${SPECIES.map((x) => `<button class="tab${x.id === s.id ? ' on' : ''}" data-ws="${x.id}">${x.fr}</button>`).join('')}</div>
      <h3 style="font-weight:400;font-style:italic;font-size:26px;margin:0">${s.fr}</h3><div class="lat">${s.latin} · ${s.family} · ${s.origin}</div>
      <div class="tags"><span class="tag">identifiant stable : ${s.id}</span><span class="tag ${meta?.status === 'verified' ? 'ok' : 'warn'}">fiche ${meta?.status === 'verified' ? 'vérifiée' : 'à vérifier'}</span></div>
      <div class="tip" style="margin:10px 0">${s.desc}</div>
      <table class="tbl"><tr><th>Donnée</th><th>Valeur utilisée par le jeu</th><th>Nature</th></tr>
      ${row('Taille adulte', `${s.adult} cm`, 'taille')}${row('Température', `${s.temp[0]}–${s.temp[2]} °C (idéal ${s.temp[1]})`, 'temp')}${s.sal ? row('Salinité', `${s.sal[0]}–${s.sal[1]} ‰`, 'sal') : row('pH', `${s.ph[0]}–${s.ph[1]}`, 'ph')}
      ${row('Durée de vie', `${s.life} ans`, 'vie')}${row('Banc minimal', s.school >= 4 ? `${s.school}` : 'non grégaire', 'banc')}
      ${row('Tolérance ammoniac / nitrite / nitrate', `${s.nh3} / ${s.no2} / ${s.no3} mg/L`, 'toler', 'coef')}${row('Oxygène minimal', `${s.o2min} mg/L`, 'o2', 'coef')}${row('Croissance, métabolisme', `${s.growDays} j · ${s.ma}`, 'croiss', 'coef')}</table>
      <h4>Sources enregistrées</h4>${(meta?.evidence ?? []).map((e) => `<div class="ev">${esc(e.source)} — ${esc(e.field)} (confiance ${CONF[e.confidence]})${e.note ? ' · ' + esc(e.note) : ''}</div>`).join('') || '<div class="ev">Aucune.</div>'}
      <div class="foot">Légende : une valeur « source enregistrée » provient du référentiel ; « coefficient de simulation » est un réglage du moteur, pas un fait scientifique ; « estimation » n’a pas de source dans les données actuelles. WikiFish n’invente aucune preuve.</div>`;
  }
  function land(): string {
    const t = getTank(); const g = getG();
    return `<div class="sub">Livraison dans « ${t.name} » (${t.waterType === 'salt' ? 'eau de mer' : 'eau douce'}) · ${eur(g.money)} disponibles. ${t.filled ? '' : 'Le bac doit être rempli pour recevoir des animaux.'}</div>
      <div class="grid">${SPECIES.filter((x) => x.water === t.waterType).map((s) => `<div class="it"><div class="nm">${s.fr}</div><div class="ds">${s.latin} · adulte ${s.adult} cm${s.school >= 4 ? ` · banc ≥ ${s.school}` : ''}</div><div class="tags"><span class="tag">niveau ${s.lvl}</span></div>${g.settings.assist ? purchaseAdvice(g, t, s.id, qty[s.id] ?? Math.max(1, s.school >= 4 ? s.school : 1)).map((a) => `<div class="ds" style="color:#f0d08a">⚠ ${a}</div>`).join('') : ''}<div class="buy"><span class="pr">${eur(s.price)} pièce</span><input type="number" min="1" max="24" value="${qty[s.id] ?? Math.max(1, s.school >= 4 ? s.school : 1)}" data-q="${s.id}" style="width:56px"><button class="btn" data-by="${s.id}">Commander</button></div></div>`).join('')}</div>`;
  }
  function market(): string {
    const t = getTank(); const mine = t.fish.filter((f) => f.bred && f.state !== 'dead');
    if (!mine.length) return `<div class="tip">Vous n'avez aucun poisson né dans « ${t.name} ». Faites se reproduire vos animaux (conditions de reproduction de l'espèce, bac mûr) : les jeunes pourront être vendus ici. Le jeu ne donne plus de revenu passif.</div>`;
    return `<div class="sub">${mine.length} poisson(s) vendable(s) · prix proposé selon l'espèce et la taille actuelle.</div><table class="tbl"><tr><th>Poisson</th><th>Taille</th><th>Offre</th><th></th></tr>${mine.map((f) => { const sp = SPECIES.find((x) => x.id === f.sp)!; const v = Math.max(1, sp.price * 0.5 * Math.pow(f.len / sp.adult, 1.2)); return `<tr><td>${sp.fr} #${f.id}</td><td>${f.len.toFixed(1)} cm</td><td>${eur(v)}</td><td><button class="btn" data-sl="${f.id}">Vendre</button></td></tr>`; }).join('')}</table>`;
  }
  function render() {
    const site = SITES.find((s) => s.id === page);
    let body = '';
    if (!site) body = `<div class="home">${SITES.map((s) => `<div class="it" data-go="${s.id}" style="border-color:${s.teinte}55"><div class="nm" style="color:${s.teinte}">${s.nom}</div><div class="ds">${s.accroche}</div><div class="buy"><span class="badge">${s.etat === 'ouvert' ? 'ouvert' : 'à venir'}</span></div></div>`).join('')}</div>`;
    else if (site.etat === 'prevu') body = `<div class="site" style="--tn:${site.teinte};background:${site.fond}"><h2>${site.nom}</h2><div class="sub">${site.accroche}</div><div class="tip">Ce site n’est pas encore construit. ${site.note}</div></div>`;
    else body = `<div class="site" style="--tn:${site.teinte};background:${site.fond}"><h2>${site.nom}</h2><div class="sub">${site.accroche}</div>${site.id === 'wikifish' ? wiki() : site.id === 'fishmarket' ? market() : land()}</div>`;
    el.innerHTML = `<div class="head"><div><h2>Internet</h2><div class="sub">Sites fictifs liés à la simulation</div></div><button class="x" id="nx">Fermer</button></div>
      <div class="bar"><button class="tab" id="nh">Accueil</button><div class="url">${site ? site.url : 'accueil.fict'}</div></div>${body}
      <div class="foot" style="color:${good ? '#9fbf7a' : '#e58f6e'};min-height:18px">${msg}</div>`;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
    q('#nx').onclick = () => toggle(false); q('#nh').onclick = () => { page = 'home'; msg = ''; render(); };
    el.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => b.onclick = () => { page = b.dataset.go!; msg = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-ws]').forEach((b) => b.onclick = () => { sel = b.dataset.ws!; render(); });
    el.querySelectorAll<HTMLInputElement>('[data-q]').forEach((i) => i.onchange = () => { qty[i.dataset.q!] = Math.min(24, Math.max(1, Math.round(+i.value || 1))); render(); });
    el.querySelectorAll<HTMLElement>('[data-sl]').forEach((b) => b.onclick = () => { const r = sellFish(getG(), getTank(), +b.dataset.sl!); msg = r.msg; good = r.ok; if (r.ok) onChange(); render(); });
    el.querySelectorAll<HTMLElement>('[data-by]').forEach((b) => b.onclick = () => {
      const id = b.dataset.by!; const n = qty[id] ?? 1; const r = buyFish(getG(), getTank(), id, n, true); msg = r.msg; good = r.ok; if (r.ok) onChange(); render();
    });
  }
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); } };
}
