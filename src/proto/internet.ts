import type { Thumbs } from './thumbs';
// Navigateur Internet fictif. Chaque site a son identité, son état d'avancement et un lien avec le moteur.
// Tout est fictif : aucune transaction réelle, aucune API payante. Le registre SITES prépare les sites futurs.
import { gaugeHtml } from '../core/gauge';
import type { Game, Tank } from '../core/types';
import { sellFish } from '../sim/game';
import { cancelOrder, catalogue, placeOrder, quote, repStanding, SHIPPING, supplierById } from '../sim/commerce';
import { SPECIES } from '../data/species';
import { buyerCeiling, cancelListing, fairValue, listFish, MAX_ACTIVE, quarantineDone, reputation, visibleIssues } from '../sim/reputation';
import { purchaseAdvice } from './guide';
import { infoHtml, INFO_CSS } from './info';
import { SPECIES_META } from '../data/knowledge';

export type SiteState = 'ouvert' | 'prevu';
export interface Site { id: string; nom: string; url: string; accroche: string; etat: SiteState; teinte: string; fond: string; note: string }
// Registre : ajouter un site = ajouter une ligne ici + une fonction de rendu. Les sites 'prevu' affichent une page d'attente honnête.
export const SITES: Site[] = [
  { id: 'wikifish', nom: 'WikiFish', url: 'wikifish.fict/accueil', accroche: 'L’encyclopédie libre des aquariophiles', etat: 'ouvert', teinte: '#9ec5d9', fond: '#0f1b22', note: 'Fiches du référentiel, avec la nature de chaque donnée.' },
  { id: 'fishland', nom: 'FishLand', url: 'fishland.fict/poissons', accroche: 'Animalerie en ligne — livraison sous quelques heures', etat: 'ouvert', teinte: '#f0b45a', fond: '#241a0e', note: 'Achat d’animaux dans l’aquarium actif (mêmes prix et règles que la Boutique).' },
  { id: 'lebonfish', nom: 'LeBonFish', url: 'lebonfish.fict/annonces', accroche: 'Petites annonces entre aquariophiles', etat: 'ouvert', teinte: '#d98a6a', fond: '#211410', note: 'Occasion entre particuliers : annonces du jour, une pièce chacune, vendu en l’état et sans retour. L’état réel (usure, panne, maladie) n’est connu qu’à l’usage ; la note du vendeur et son texte sont les seuls indices.' },
  { id: 'reefland', nom: 'ReefLand', url: 'reefland.fict', accroche: 'Eau de mer — poissons, sel, écumeur, éclairage récif', etat: 'ouvert', teinte: '#e87fa0', fond: '#1e1018', note: 'Troisième fournisseur : spécialiste de l’eau de mer (poissons marins un peu moins chers, port élevé, délai plus long, arrivage le samedi). Aucun corail : ils n’existent pas encore dans le jeu.' },
  { id: 'plantfish', nom: 'PlantFish', url: 'plantfish.fict', accroche: 'Plantes, décor, éclairage — le spécialiste de l’aquascaping', etat: 'ouvert', teinte: '#8fd18f', fond: '#0f1f12', note: 'Second fournisseur : assortiment spécialisé, prix plus bas sur son métier, port plus élevé, un jour d’arrivage par semaine.' },
  { id: 'fishforum', nom: 'FishForum', url: 'fishforum.fict', accroche: 'Conseils de la communauté', etat: 'prevu', teinte: '#c4b0e8', fond: '#17142b', note: 'Contenu éditorial à écrire ; les conseils devront rester étiquetés « avis ».' },
  { id: 'fishlab', nom: 'FishLab', url: 'fishlab.fict', accroche: 'Analyses d’eau', etat: 'prevu', teinte: '#8fe0d6', fond: '#0d1f1e', note: 'Analyses en laboratoire : lié aux tests d’eau du moteur.' },
  { id: 'fishmarket', nom: 'FishMarket', url: 'fishmarket.fict/vendre', accroche: 'Vente de vos alevins et élevages', etat: 'ouvert', teinte: '#e8d98f', fond: '#221e0c', note: 'Seuls les poissons nés dans votre bac se vendent ; le prix dépend de l’espèce et de la taille atteinte.' },
  { id: 'fishdesign', nom: 'FishDesign', url: 'fishdesign.fict', accroche: 'Meubles et décors', etat: 'prevu', teinte: '#d0d0d0', fond: '#18181a', note: 'Dépend des modèles 3D de meubles.' },
  { id: 'fishnews', nom: 'FishNews', url: 'fishnews.fict', accroche: 'Actualités du hobby', etat: 'prevu', teinte: '#ff9b8f', fond: '#241211', note: 'Événements fictifs (pénuries, concours) à brancher à l’économie.' },
  { id: 'fishsocial', nom: 'FishSocial', url: 'fishsocial.fict', accroche: 'Partagez votre bac', etat: 'prevu', teinte: '#8fb4ff', fond: '#10172b', note: 'Fictif uniquement : aucune publication réelle.' },
  { id: 'aquaconnect', nom: 'AquaConnect', url: 'aquaconnect.fict', accroche: 'Concours et événements', etat: 'prevu', teinte: '#f0a8e8', fond: '#22112a', note: 'Source de gains futurs (concours).' },
];

// montants exacts : les centimes sont affichés dès qu'il y en a (le prix payé est celui du message de confirmation), jamais arrondis à l'euro
const eur = (v: number) => v.toLocaleString('fr-FR', Number.isInteger(Math.round(v * 100) / 100) && Math.round(v * 100) % 100 === 0 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const CONF: Record<string, string> = { high: 'haute', medium: 'moyenne', low: 'faible' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export interface Internet { toggle(show?: boolean): void; close(): void; readonly open: boolean }

export function makeInternet(getG: () => Game, getTank: () => Tank, host: HTMLElement, onOpen: () => void, onChange: () => void, thumbs?: Thumbs): Internet {
  const el = document.createElement('div'); el.className = 'pe net'; host.append(el);
  const st = document.createElement('style');
  st.textContent = `.net .bar{display:flex;gap:10px;align-items:center;margin-bottom:12px}.net .url{flex:1;font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#d6e4e6;background:rgba(0,0,0,.35);border:1px solid rgba(140,180,190,.25);border-radius:999px;padding:7px 16px}
  .net .site{border-radius:18px;padding:18px 22px;border:1px solid var(--tn)}.net .site h2{color:var(--tn)}.net .tag.cat{border-color:var(--tn)}
  .net .tbl{width:100%;border-collapse:collapse;font-size:13px}.net .tbl td,.net .tbl th{padding:5px 8px;border-bottom:1px solid rgba(140,180,190,.14);text-align:left;vertical-align:top}
  .net .th{width:100%;max-width:190px;height:auto;aspect-ratio:3/2;object-fit:contain;align-self:center;border-radius:12px;background:radial-gradient(circle at 50% 40%,rgba(120,170,180,.28),rgba(10,24,30,.55))}
  .net .home{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.net .home .it{cursor:pointer}.net .badge{font-size:11px;padding:2px 9px;border-radius:999px;border:1px solid rgba(140,180,190,.35)}`;
  st.textContent += INFO_CSS; document.head.append(st); const infoOpen = new Set<string>();
  let page = 'home'; let sel = 'neon'; let msg = ''; let good = true;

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
  // FishLand : vitrine du catalogue commun (src/sim/commerce.ts). Prix, stocks, promotions, commandes et livraisons viennent du moteur.
  type Tab = 'vendre' | 'sol' | 'poissons' | 'food' | 'conso' | 'equip' | 'part' | 'plant' | 'hard' | 'cmd';
  let tab: Tab = 'poissons'; const cart = new Map<string, number>(); let express = false; let acclimate = true;
  const STAT: Record<string, string> = { commandee: 'commandée', expediee: 'expédiée', livree: 'livrée', annulee: 'annulée', retournee: 'renvoyée' };
  const dur = (ms: number) => ms <= 0 ? 'imminente' : ms < 3_600_000 ? `${Math.max(1, Math.round(ms / 60000))} min` : `${(ms / 3_600_000).toFixed(1)} h`;
  const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
  const usedHtml = (u: NonNullable<ReturnType<typeof catalogue>[0]['used']>) => `<div class="ds" style="border-left:2px solid #d98a6a;padding-left:8px;margin:6px 0"><b>${esc(u.seller)}</b> · <span title="Note moyenne des acheteurs">${stars(u.rating)} ${u.rating.toFixed(1).replace('.', ',')}</span> · ${u.sales} vente${u.sales > 1 ? 's' : ''}<br><i>« ${esc(u.claim)} »</i></div>`;
  function land(supId: string): string {
    const sup = supplierById(supId); const t = getTank(); const g = getG(); const now = Date.now();
    const cat = catalogue(g, now, sup.id); const byId = new Map(cat.map((o) => [o.id, o]));
    const q = quote(g, now, { lines: [...cart].map(([offerId, n]) => ({ offerId, qty: n })), tank: t, express, supplier: sup.id });
    const hasFish = [...cart.keys()].some((k) => k.startsWith('fish:'));
    const KIND_OF: Record<string, string> = { poissons: 'fish', food: 'food', conso: 'consumable', equip: 'equip', part: 'part', plant: 'plant', hard: 'hard', sol: 'substrate' };
    if (tab !== 'cmd' && tab !== 'vendre' && !cat.some((o) => o.kind === KIND_OF[tab])) tab = (Object.keys(KIND_OF) as Tab[]).find((k) => cat.some((o) => o.kind === KIND_OF[k])) ?? 'cmd';
    const tabs0: [Tab, string][] = [['poissons', 'Poissons'], ['food', 'Nourriture'], ['conso', 'Consommables'], ['equip', 'Matériel'], ['part', 'Pièces'], ['plant', 'Plantes'], ['hard', 'Décor'], ['sol', 'Substrats'], ...(sup.id === 'lebonfish' ? [['vendre', 'Vendre · ma réputation'] as [Tab, string]] : []), ['cmd', `Mes commandes${(g.orders ?? []).some((o) => o.status === 'commandee' || o.status === 'expediee') ? ' ●' : ''}`]];
    const tabs = tabs0.filter(([id]) => id === 'cmd' || id === 'vendre' || cat.some((o) => o.kind === KIND_OF[id]));
    const offers = (kind: string) => cat.filter((o) => o.kind === kind && (!o.water || o.water === t.waterType));
    const card = (o: typeof cat[0]) => { const s = o.kind === 'fish' ? SPECIES.find((x) => x.id === o.defId) : undefined; const n = cart.get(o.id) ?? 0; const dflt = Math.max(1, s && s.school >= 4 ? s.school : 1);
      const th = thumbs && (o.kind === 'fish' || o.kind === 'plant' || o.kind === 'hard') ? thumbs.html(o.kind, o.defId) : '';
      return `<div class="it">${th}<div class="nm">${o.name}<button class="ib${infoOpen.has(o.id) ? ' on' : ''}" data-info="${o.id}" title="Informations sur ce produit" aria-label="Informations">i</button>${o.promo ? ` <span class="badge" style="color:#9fdc8a">−${Math.round(o.promo * 100)} %</span>` : ''}</div>${s ? `<div class="ds">${s.latin} · adulte ${s.adult} cm${s.school >= 4 ? ` · banc ≥ ${s.school}` : ''}</div>` : `<div class="ds">${o.unit}</div>`}
        <div class="tags"><span class="tag">${o.stock > 0 ? `${o.stock} en stock` : 'rupture'}</span>${o.lvl > 1 ? `<span class="tag">niveau ${o.lvl}</span>` : ''}${o.arrival ? '<span class="tag ok">arrivage du jour</span>' : ''}</div>
        ${infoOpen.has(o.id) ? infoHtml(o.kind, o.defId) : ''}
        ${o.used ? usedHtml(o.used) : ''}
        ${s && g.settings.assist ? purchaseAdvice(g, t, s.id, n || dflt).map((a) => `<div class="ds" style="color:#e0a95c">⚠ ${a}</div>`).join('') : ''}
        <div class="buy"><span class="pr">${o.promo ? `<s style="opacity:.55">${eur(o.base)}</s> ` : ''}${eur(o.price)}</span>${o.stock > 0 ? `<input type="number" min="1" max="${Math.min(50, o.stock)}" value="${n || dflt}" data-cq="${o.id}" style="width:56px"><button class="btn" data-add="${o.id}">${n ? 'Mettre à jour' : 'Au panier'}</button>` : ''}</div></div>`; };
    const sellHtml = () => {
      const rp = reputation(g); const ls = (g.listings ?? []); const act = ls.filter((l) => l.status === 'active'); const listed = new Set(act.filter((l) => l.tank === t.id).map((l) => l.fishId));
      const head = `<div class="tip" style="margin:10px 0"><b>Votre réputation de vendeur</b> : ${rp.stars === null ? 'nouveau vendeur (aucun avis)' : `<span style="color:#e0a95c">${stars(rp.stars)}</span> ${rp.stars.toFixed(1).replace('.', ',')} · ${rp.n} avis`}<br><small>Les acheteurs notent selon la franchise de l’annonce, l’état réel du poisson (une maladie portée sans quarantaine se paie), la quarantaine de 21 jours et le prix demandé. Une bonne note permet de vendre un peu plus cher ; une mauvaise fait fuir les acheteurs. Les coefficients sont des paramètres de conception.</small>${rp.last.length ? `<br>${rp.last.map((r) => `<small>${stars(r.stars)} ${esc(SPECIES.find((x) => x.id === r.sp)?.fr ?? r.sp)} — ${esc(r.note)}</small>`).join('<br>')}` : ''}</div>`;
      const mine = t.fish.filter((f) => f.state !== 'dead' && !listed.has(f.id)).slice(0, 40);
      const rows = mine.map((f) => { const sp = SPECIES.find((x) => x.id === f.sp); const fair = fairValue(f); const iss = visibleIssues(f);
        return `<div class="it"><div class="nm">${esc(sp?.fr ?? f.sp)} <small>${f.sex === 'f' ? '♀' : '♂'} · ${f.len.toFixed(1).replace('.', ',')} cm · santé ${Math.round(f.health)} %${quarantineDone(f) ? ' · quarantaine faite' : ''}</small></div>
          <div class="ds">Valeur d’occasion estimée ≈ ${eur(fair)} · la plupart des acheteurs paient jusqu’à ≈ ${eur(buyerCeiling(g, fair))}${iss.length ? `<br><span style="color:#e0a95c">⚠ Défauts visibles : ${esc(iss.join(', '))}</span>` : ''}</div>
          <div class="buy"><input type="number" min="1" max="5000" step="0.5" value="${Math.max(1, Math.round(fair * 100) / 100)}" id="lp${f.id}" style="width:80px"> €<label style="margin-left:8px"><input type="checkbox" id="lh${f.id}" checked> Annonce honnête${iss.length ? ' (mentionne les défauts)' : ''}</label><button class="btn" data-list="${f.id}">Publier</button></div></div>`; }).join('');
      const mineAds = act.length || ls.length ? `<h3 style="margin:14px 0 6px">Mes annonces</h3><table class="tbl"><tr><th>Poisson</th><th>Prix</th><th>État</th><th></th></tr>${[...ls].reverse().slice(0, 12).map((l) => `<tr><td>${esc(SPECIES.find((x) => x.id === l.sp)?.fr ?? l.sp)}</td><td>${eur(l.price)}</td><td>${l.status === 'active' ? `en ligne (réponse vers ${new Date(l.resolveAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })})` : l.status === 'vendue' ? `vendue · ${stars(l.rating ?? 0)}<br><small>${esc(l.note ?? '')}</small>` : `${l.status === 'expiree' ? 'expirée' : 'annulée'}<br><small>${esc(l.note ?? '')}</small>`}</td><td>${l.status === 'active' ? `<button class="btn" data-lc="${l.id}">Retirer</button>` : ''}</td></tr>`).join('')}</table>` : '';
      return head + `<div class="sub">Poissons de « ${esc(t.name)} » que vous pouvez vendre (${act.length}/${MAX_ACTIVE} annonces actives). Le poisson reste dans son bac jusqu’à la vente ; un acheteur répond sous quelques heures (temps réel), même si vous êtes absent.</div>${rows ? `<div class="grid">${rows}</div>` : '<div class="tip">Aucun poisson à vendre dans ce bac.</div>'}${mineAds}`;
    };
    const orders = [...(g.orders ?? [])].reverse();
    const body = tab === 'vendre' ? sellHtml() : tab === 'cmd' ? (orders.length ? `<table class="tbl"><tr><th>Commande</th><th>Contenu</th><th>Total</th><th>État</th><th></th></tr>${orders.map((o) => `<tr><td>${o.id.slice(-5)}<br><small>${supplierById(o.supplier).name} · ${new Date(o.placed).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></td><td>${o.lines.map((l) => `${l.qty} × ${esc(l.name)}`).join(', ')}${o.note ? `<br><small>${esc(o.note)}</small>` : ''}</td><td>${eur(o.goods + o.shipping)}<br><small>dont port ${eur(o.shipping)}${o.express ? ' (express)' : ''}</small></td><td>${STAT[o.status]}${o.status === 'commandee' || o.status === 'expediee' ? `<br><small>${o.eta - now <= 0 ? 'arrivée imminente' : `arrivée dans ${dur(o.eta - now)}`}</small>${gaugeHtml(o.status === 'commandee' ? 'Préparation' : 'En route', o.placed, o.eta, o.status === 'commandee' ? 'wait' : '')}` : ''}</td><td>${o.status === 'commandee' ? `<button class="btn" data-cx="${o.id}">Annuler</button>` : ''}</td></tr>`).join('')}</table>` : '<div class="tip">Aucune commande pour l’instant.</div>')
      : `<div class="grid">${offers(({ poissons: 'fish', food: 'food', conso: 'consumable', equip: 'equip', part: 'part', plant: 'plant', hard: 'hard', sol: 'substrate' } as Record<string, string>)[tab]).map(card).join('')}</div>`;
    const cartHtml = cart.size ? `<div class="tip" style="margin:10px 0"><b>Panier</b> — ${[...cart].map(([id, n]) => `${n} × ${esc(byId.get(id)?.name ?? id)} <button class="st" data-rm="${id}" title="Retirer">✕</button>`).join(' · ')}<br>
        ${q.ok ? `Marchandises ${eur(q.goods)} + port ${eur(q.shipping)}${q.shipping === 0 ? ' (offert)' : ''} = <b>${eur(q.total)}</b> · livraison dans ${dur(q.hours * 3_600_000)} (temps réel)` : `<span style="color:#e58f6e">${esc(q.msg)}</span>`}
        <div class="buy" style="margin-top:6px;flex-wrap:wrap;gap:14px"><label><input type="checkbox" id="cx"${express ? ' checked' : ''}> Express (plus rapide, +${eur(SHIPPING.expressFee)})</label>${hasFish ? `<label><input type="checkbox" id="ca"${acclimate ? ' checked' : ''}> Acclimatation soignée à l’arrivée</label>` : ''}<button class="btn" id="co"${q.ok ? '' : ' disabled'}>Commander</button><button class="btn" id="cc">Vider</button></div></div>` : '';
    return `<div class="sub">Livraison dans « ${t.name} » (${t.waterType === 'salt' ? 'eau de mer' : 'eau douce'}) · ${eur(g.money)} disponibles. Tout est payé à la commande et livré plus tard. Animaux : le bac doit alors être rempli, sinon ils sont renvoyés et remboursés (le port reste dû). Matériel, plantes et décor arrivent en colis : installez-les depuis l'Atelier › Colis. Stocks et promotions changent chaque jour. <i>Délais, frais, stocks et promotions : paramètres de conception, à équilibrer.</i></div>
      ${sup.health ? `<div class="tip" style="margin:10px 0">${sup.health}</div>` : ''}
      ${sup.waters && !sup.waters.includes(t.waterType) ? `<div class="tip" style="margin:10px 0;color:#e0a95c">${sup.name} ne vend que pour l’${sup.waters[0] === 'salt' ? 'eau de mer' : 'eau douce'} : votre aquarium actif est en ${t.waterType === 'salt' ? 'eau de mer' : 'eau douce'}, donc rien n’est proposé pour lui. Changez d’aquarium actif ou commandez ailleurs.</div>` : ''}
      ${sup.id === 'lebonfish' ? (() => { const rs = repStanding(g); const pct = (f: number) => Math.round(Math.abs(1 - f) * 100); return `<div class="tip" style="margin:10px 0">Votre note de vendeur : ${rs.stars == null ? 'aucun avis pour l’instant' : `${String(rs.stars).replace('.', ',')} ★ (${rs.n} avis)`}. ${rs.active ? (rs.price < 1 ? `Les vendeurs vous font ${pct(rs.price)} % de remise et ${pct(rs.avail)} % d’annonces en plus.` : rs.price > 1 ? `Les vendeurs vous majorent de ${pct(rs.price)} % et proposent ${pct(rs.avail)} % d’annonces en moins.` : 'Pas d’effet sur les annonces.') : 'À partir de 3 avis, votre note modifie légèrement les prix et le nombre d’annonces (paramètre de conception).'}</div>`; })() : ''}
      <div class="bar">${tabs.map(([id, l]) => `<button class="tab${id === tab ? ' on' : ''}" data-tab="${id}">${l}</button>`).join('')}</div>${cartHtml}${body}`;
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
    else body = `<div class="site" style="--tn:${site.teinte};background:${site.fond}"><h2>${site.nom}</h2><div class="sub">${site.accroche}</div>${site.id === 'wikifish' ? wiki() : site.id === 'fishmarket' ? market() : land(site.id)}</div>`;
    el.innerHTML = `<div class="head"><div><h2>Internet</h2><div class="sub">Sites fictifs liés à la simulation</div></div><button class="x" id="nx">Fermer</button></div>
      <div class="bar"><button class="tab" id="nh">Accueil</button><div class="url">${site ? site.url : 'accueil.fict'}</div></div>${body}
      <div class="foot" style="color:${good ? '#9fbf7a' : '#e58f6e'};min-height:18px">${msg}</div>`;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
    q('#nx').onclick = () => toggle(false); q('#nh').onclick = () => { page = 'home'; msg = ''; render(); };
    el.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => b.onclick = () => { page = b.dataset.go!; cart.clear(); msg = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-ws]').forEach((b) => b.onclick = () => { sel = b.dataset.ws!; render(); });
    el.querySelectorAll<HTMLElement>('[data-sl]').forEach((b) => b.onclick = () => { const r = sellFish(getG(), getTank(), +b.dataset.sl!); msg = r.msg; good = r.ok; if (r.ok) onChange(); render(); });
    el.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.onclick = () => { tab = b.dataset.tab as Tab; msg = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-info]').forEach((b) => b.onclick = () => { const k = b.dataset.info!; if (infoOpen.has(k)) infoOpen.delete(k); else infoOpen.add(k); const sc = el.scrollTop; render(); el.scrollTop = sc; });
    el.querySelectorAll<HTMLElement>('[data-add]').forEach((b) => b.onclick = () => { const id = b.dataset.add!; const inp = el.querySelector(`[data-cq="${id}"]`) as HTMLInputElement; cart.set(id, Math.min(50, Math.max(1, Math.round(+inp.value || 1)))); msg = ''; render(); });
    el.querySelectorAll<HTMLElement>('[data-rm]').forEach((b) => b.onclick = () => { cart.delete(b.dataset.rm!); render(); });
    const cx = el.querySelector('#cx') as HTMLInputElement | null; if (cx) cx.onchange = () => { express = cx.checked; render(); };
    const ca = el.querySelector('#ca') as HTMLInputElement | null; if (ca) ca.onchange = () => { acclimate = ca.checked; };
    const cc = el.querySelector('#cc') as HTMLElement | null; if (cc) cc.onclick = () => { cart.clear(); render(); };
    const co = el.querySelector('#co') as HTMLElement | null; if (co) co.onclick = () => { const r = placeOrder(getG(), Date.now(), { lines: [...cart].map(([offerId, n]) => ({ offerId, qty: n })), tank: getTank(), express, acclimate, supplier: supplierById(page).id }); msg = r.msg; good = r.ok; if (r.ok) { cart.clear(); tab = 'cmd'; onChange(); } render(); };
    el.querySelectorAll<HTMLElement>('[data-list]').forEach((b) => b.onclick = () => { const id = +b.dataset.list!; const pr = +(el.querySelector(`#lp${id}`) as HTMLInputElement).value; const hon = (el.querySelector(`#lh${id}`) as HTMLInputElement).checked; const r = listFish(getG(), getTank(), id, pr, hon, Date.now()); msg = r.msg; good = r.ok; if (r.ok) onChange(); render(); });
    el.querySelectorAll<HTMLElement>('[data-lc]').forEach((b) => b.onclick = () => { const r = cancelListing(getG(), b.dataset.lc!); msg = r.msg; good = r.ok; if (r.ok) onChange(); render(); });
    el.querySelectorAll<HTMLElement>('[data-cx]').forEach((b) => b.onclick = () => { const r = cancelOrder(getG(), b.dataset.cx!, Date.now()); msg = r.msg; good = r.ok; if (r.ok) onChange(); render(); });
  }
  // « Mes commandes » ouvert : le décompte et les états (expédiée, livrée) se mettent à jour tout seuls (cet onglet n'a aucun champ de saisie à perdre)
  setInterval(() => { if (!el.classList.contains('on') || tab !== 'cmd' || !SITES.some((x) => x.id === page)) return; const sc = el.scrollTop; render(); el.scrollTop = sc; }, 3000);
  function toggle(show?: boolean) { const on = show ?? !el.classList.contains('on'); if (on) { onOpen(); msg = ''; render(); } el.classList.toggle('on', on); }
  return { toggle, close: () => el.classList.remove('on'), get open() { return el.classList.contains('on'); } };
}
