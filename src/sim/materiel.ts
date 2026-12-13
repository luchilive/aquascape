// Lecture du matériel d'un bac : usure, efficacité réelle de chaque appareil et verdict sur le brassage.
// L'efficacité reprend EXACTEMENT les coefficients utilisés par le moteur (step.ts, flow.ts) : rien n'est inventé ici.
// Les cibles de renouvellement (fois le volume par heure) sont des PARAMÈTRES DE CONCEPTION (repères d'aquariophilie, non sourcés).
import type { EquipState, PlacedItem, Tank } from '../core/types';
import { EQUIPMENT, type EqDef } from '../data/equipment';
import { eqById } from '../data/equipment';
import { coralById } from '../data/corals';
import { derive } from './tank';
import { flowAt } from './flow';

export type EtatAppareil = 'marche' | 'arret' | 'panne' | 'coupure';
export interface LigneMateriel {
  item: PlacedItem; def: EqDef; st: EquipState; etat: EtatAppareil;
  usure: number;                 // % (0 = neuf)
  efficacite: number;            // % de la performance neuve réellement fournie
  detail: string;                // ce qui limite l'efficacité
  encrassement?: number;         // % (filtres, écumeur)
  debit?: number;                // L/h réellement fournis (filtres, pompes)
  deplacable: boolean;           // position et orientation influencent le courant (pompes, sorties de filtre)
}

/** Efficacité (0..1) et cause, selon les mêmes formules que le moteur. */
export function efficaciteDe(def: EqDef, st: EquipState): { k: number; detail: string } {
  if (st.broken === 'dead') return { k: 0, detail: 'en panne : à réparer' };
  const w = st.wear, c = st.clog;
  switch (def.kind) {
    case 'filter': return { k: (1 - 0.65 * c) * (1 - 0.15 * w), detail: `colmatage ${Math.round(c * 100)} % · usure ${Math.round(w * 100)} %` };
    case 'pump': return { k: st.power ?? 1, detail: `réglage de puissance ${Math.round((st.power ?? 1) * 100)} %` };
    case 'light': return { k: (st.power ?? 1) * (1 - 0.25 * w), detail: 'puissance réglée × usure des diodes' };
    case 'heater': return { k: 1 - 0.12 * w, detail: 'puissance de chauffe réduite par l’usure' };
    case 'chiller': return { k: 1 - 0.1 * w, detail: 'puissance de refroidissement réduite par l’usure' };
    case 'skimmer': return { k: (1 - 0.5 * c) * (1 - 0.2 * w), detail: `encrassement ${Math.round(c * 100)} % · usure ${Math.round(w * 100)} %` };
    case 'air': return { k: 1 - 0.15 * w, detail: 'débit d’air réduit par l’usure de la membrane' };
    case 'uv': return { k: 1 - 0.5 * w, detail: 'le tube UV faiblit avec les heures' };
    default: return { k: st.broken === 'stuck' ? 0.5 : 1, detail: st.broken === 'stuck' ? 'bloqué' : 'pas de perte mesurée' };
  }
}

export function lignesMateriel(t: Tank): LigneMateriel[] {
  const out: LigneMateriel[] = [];
  for (const item of t.items) {
    if (item.kind !== 'equip' || !item.eq) continue;
    const def = eqById(item.def), st = item.eq;
    const { k, detail } = efficaciteDe(def, st);
    const coupure = (t.outage ?? 0) > 0;
    const etat: EtatAppareil = st.broken === 'dead' ? 'panne' : !st.on ? 'arret' : coupure ? 'coupure' : 'marche';
    const debit = def.kind === 'filter' || def.kind === 'pump' ? (def.flow ?? 0) * k : undefined;
    out.push({ item, def, st, etat, usure: Math.round(st.wear * 100), efficacite: Math.round(k * 100), detail,
      encrassement: def.kind === 'filter' || def.kind === 'skimmer' ? Math.round(st.clog * 100) : undefined, debit,
      deplacable: def.kind === 'pump' || def.kind === 'filter' || def.kind === 'air' });
  }
  return out;
}

/** Renouvellement visé (volumes de bac par heure) : [mini, maxi]. PARAMÈTRE DE CONCEPTION. */
export function cibleBrassage(t: Tank): { min: number; max: number; why: string } {
  const corals = (t.corals ?? []).filter((c) => !c.dead).length;
  if (t.waterType === 'fresh') return { min: 4, max: 10, why: 'eau douce communautaire' };
  if (corals) return { min: 15, max: 40, why: 'récif avec coraux' };
  return { min: 8, max: 20, why: 'eau de mer, poissons seuls' };
}

export interface Brassage {
  debitL: number; renouvellement: number; cible: { min: number; max: number; why: string };
  zonesCalmes: number; vitesseMoyenne: number; agitation: number;
  verdict: 'suffisant' | 'insuffisant' | 'excessif' | 'aucun'; manque: number;   // L/h à ajouter si insuffisant
  coraux?: { total: number; faibles: number; forts: number };
  conseil: string; pompeSuggeree?: { def: EqDef; n: number };
}

export function brassageDe(t: Tank): Brassage {
  const D = derive(t), F = D.flow; const cible = cibleBrassage(t); const vol = Math.max(1, t.water.L + D.sump);
  const debitL = F.flowL, ren = debitL / vol;
  let coraux: Brassage['coraux'];
  const live = (t.corals ?? []).filter((c) => !c.dead);
  if (live.length) {
    let faibles = 0, forts = 0;
    for (const c of live) { const d = coralById(c.def); const sp = flowAt(F, D.innerL, D.innerH, c.x, c.y).sp; if (sp < d.flow[0]) faibles++; else if (sp > d.flow[1]) forts++; }
    coraux = { total: live.length, faibles, forts };
  }
  let verdict: Brassage['verdict'] = ren < cible.min ? 'insuffisant' : ren > cible.max ? 'excessif' : 'suffisant';
  if (debitL <= 0) verdict = 'aucun';
  const manque = Math.max(0, cible.min * vol - debitL);
  let pompeSuggeree: Brassage['pompeSuggeree'];
  if (manque > 0) {
    const pompes = EQUIPMENT.filter((e) => e.kind === 'pump' && (e.water === 'both' || e.water === t.waterType)).sort((a, b) => (a.flow ?? 0) - (b.flow ?? 0));
    const un = pompes.find((p) => (p.flow ?? 0) >= manque); const gros = pompes[pompes.length - 1];
    if (un) pompeSuggeree = { def: un, n: 1 }; else if (gros) pompeSuggeree = { def: gros, n: Math.ceil(manque / (gros.flow ?? 1)) };
  }
  let conseil: string;
  if (verdict === 'aucun') conseil = 'Aucun appareil ne brasse l’eau : installez un filtre ou une pompe.';
  else if (verdict === 'insuffisant') conseil = `Brassage insuffisant : il manque environ ${Math.round(manque)} L/h pour atteindre ${cible.min} × le volume par heure (${cible.why}).${pompeSuggeree ? ` Ajoutez ${pompeSuggeree.n > 1 ? pompeSuggeree.n + ' × ' : ''}${pompeSuggeree.def.fr}.` : ''}`;
  else if (verdict === 'excessif') conseil = `Courant très fort (${ren.toFixed(0)} × le volume par heure) : réduisez la puissance d’une pompe si les poissons paraissent fatigués.`;
  else conseil = `Brassage suffisant pour ${cible.why}.`;
  if (verdict === 'suffisant' && F.stagnant > 0.35) conseil += ` Mais ${Math.round(F.stagnant * 100)} % du bac reste calme : orientez ou déplacez une pompe.`;
  if (coraux && coraux.faibles) conseil += ` ${coraux.faibles > 1 ? coraux.faibles + ' coraux reçoivent' : '1 corail reçoit'} trop peu de courant.`;
  if (coraux && coraux.forts) conseil += ` ${coraux.forts > 1 ? coraux.forts + ' coraux reçoivent' : '1 corail reçoit'} un courant trop fort.`;
  return { debitL, renouvellement: ren, cible, zonesCalmes: F.stagnant, vitesseMoyenne: F.avg, agitation: F.agitation, verdict, manque, coraux, conseil, pompeSuggeree };
}
