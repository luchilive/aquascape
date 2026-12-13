// Fiche d'information d'un produit (bouton « i »). Lit les définitions du jeu : rien n'est inventé ici, les valeurs sont celles de la simulation.
import { speciesById } from '../data/species';
import { eqById, FOODS, CONSUMABLES } from '../data/equipment';
import { HARDSCAPE, PLANTS } from '../data/materials';

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
const fr = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const water = (w: string | undefined) => w === 'fresh' ? 'eau douce' : w === 'salt' ? 'eau de mer' : 'eau douce ou de mer';
const KIND: Record<string, string> = { filter: 'filtration', heater: 'chauffage', chiller: 'refroidisseur', light: 'éclairage', pump: 'brassage', skimmer: 'écumeur', ato: 'osmolateur', feeder: 'distributeur', co2: 'CO₂', uv: 'stérilisateur UV', lid: 'couvercle' };

/** Lignes « libellé : valeur » + texte descriptif d'un produit du catalogue. */
export function productInfo(kind: string, defId: string): { rows: [string, string][]; text: string } | null {
  try {
    if (kind === 'fish') { const s = speciesById(defId); return { text: s.desc, rows: [['Nom latin', s.latin], ['Origine', s.origin], ['Eau', water(s.water)], ['Taille adulte', `${fr(s.adult)} cm`], ['Espérance de vie', `${fr(s.life / 365, 1)} ans environ`], ['Température', `${s.temp[0]}–${s.temp[1]} °C (idéal ${s.temp[2]})`], ['pH', `${s.ph[0]}–${s.ph[1]}`], ['Volume conseillé', `${s.minL} L minimum`], ['Vie en groupe', s.school >= 4 ? `banc d’au moins ${s.school}` : 'seul ou en petit groupe'], ['Régime', s.predator ? 'prédateur' : s.herb > 0.6 ? 'plutôt herbivore' : 'omnivore'], ['Difficulté', `niveau ${s.lvl}`], ...s.tips.map((t, i) => [i ? '' : 'Conseils', t] as [string, string])] }; }
    if (kind === 'equip' || kind === 'part') { const e = eqById(defId); const r: [string, string][] = [['Type', KIND[e.kind] ?? e.kind], ['Eau', water(e.water)], ['Puissance', `${e.watts} W`], ['Volume de bac', `${e.vmin}–${e.vmax} L`]]; if (e.flow) r.push(['Débit', `${fr(e.flow, 0)} L/h`]); if (e.par) r.push(['Intensité (PAR)', `${e.par}`]); if (e.smart) r.push(['Spectre', 'programmable : couleur selon l’heure']); r.push(['Durée de vie moyenne', e.wearless ? 'pièce passive, pas d’usure simulée' : `${fr(e.mtbf, 0)} h de service (paramètre de conception)`]); return { text: kind === 'part' ? `Pièce de rechange pour : ${e.fr}. ${e.desc}` : e.desc, rows: r }; }
    if (kind === 'plant') { const p = PLANTS.find((x) => x.id === defId)!; return { text: p.desc, rows: [['Nom latin', p.latin], ['Eau', water(p.water)], ['Hauteur max.', `${p.maxH} cm`], ['Besoin en lumière', p.light < 0.34 ? 'faible' : p.light < 0.67 ? 'moyen' : 'fort'], ['CO₂', p.co2 < 0.34 ? 'inutile' : p.co2 < 0.67 ? 'utile' : 'recommandé'], ['Température', `${p.temp[0]}–${p.temp[1]} °C`], ['Difficulté', `niveau ${p.lvl}`]] }; }
    if (kind === 'hard') { const h = HARDSCAPE.find((x) => x.id === defId)!; return { text: h.desc, rows: [['Type', h.kind === 'rock' ? 'roche' : 'bois'], ['Eau', water(h.water)], ['Cachettes', h.cover > 0.6 ? 'nombreuses' : h.cover > 0.3 ? 'quelques-unes' : 'peu'], ...(h.kind === 'rock' && h.dissolve > 0 ? [['Effet sur l’eau', 'libère du calcaire (dureté et pH montent)'] as [string, string]] : []), ...(h.tannin > 0 ? [['Effet sur l’eau', 'libère des tanins (eau teintée, pH un peu plus bas)'] as [string, string]] : []), ['Difficulté', `niveau ${h.lvl}`]] }; }
    if (kind === 'food') { const f = FOODS.find((x) => x.id === defId)!; return { text: f.desc, rows: [['Conditionnement', `${fr(f.pkg, 0)} g`], ['Comportement', f.float > 5 ? 'flotte' : f.sink > 2 ? 'coule vite' : 'coule lentement'], ['Taille des grains', `${fr(f.size)} mm`]] }; }
    if (kind === 'consumable') { const c = CONSUMABLES.find((x) => x.id === defId)!; return { text: c.desc, rows: [['Contenu', `${fr(c.qty, 0)} ${c.unit}`], ['Usage', ({ eau: 'traitement de l’eau', bio: 'biologie du bac', soin: 'soins et traitements', test: 'tests d’eau', engrais: 'plantes' } as Record<string, string>)[c.group] ?? c.group], ['Eau', water(c.water)]] }; }
  } catch { /* définition introuvable */ }
  return null;
}
export function infoHtml(kind: string, defId: string): string {
  const i = productInfo(kind, defId); if (!i) return '<div class="pinfo"><div class="ds">Pas de fiche détaillée pour ce produit.</div></div>';
  return `<div class="pinfo"><div class="ds">${esc(i.text)}</div><table>${i.rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></div>`;
}
export const INFO_CSS = `.ib{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-left:6px;border-radius:50%;border:1px solid rgba(159,227,223,.6);background:none;color:#9fe3df;font:italic 700 11px Georgia,serif;cursor:pointer;vertical-align:middle;padding:0}.ib:hover,.ib.on{background:#9fe3df;color:#0b1a1d}
.pinfo{margin:6px 0 4px;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.28);border:1px solid rgba(160,230,230,.14);font-family:system-ui,sans-serif}.pinfo table{width:100%;border-collapse:collapse;margin-top:6px;font-size:11.5px}.pinfo td{padding:2px 4px;vertical-align:top;color:#cfe3e3}.pinfo td:first-child{color:#8fb3b3;white-space:nowrap;width:1%}`;
