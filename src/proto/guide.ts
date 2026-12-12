// Construction assistée : un guide qui lit l'état du bac et du joueur, donne des conseils, ne bloque jamais rien.
// Règles du Master Prompt V3.0 (décisions 1, 2, 18) : aucun kit, aucun achat interdit, assistance désactivable,
// et le guide ne « sait » que ce que le joueur a pu constater : équipements posés, bac rempli, mesures effectuées avec ses tests.
// Il n'utilise donc jamais les valeurs internes de la simulation (ammoniac réel, cycle réel…).
import type { Game, Tank } from '../core/types';
import { eqById } from '../data/equipment';
import { speciesById } from '../data/species';
import { derive } from '../sim/tank';

export type StepState = 'fait' | 'a_faire' | 'conseil';
export interface Step { id: string; titre: string; etat: StepState; pourquoi: string; ou: 'sol' | 'mat' | 'eau' | 'cons' | 'boutique' | 'internet' | 'aucun'; }

const eqKinds = (t: Tank) => t.items.filter((i) => i.kind === 'equip');
const has = (t: Tank, kind: string) => eqKinds(t).some((i) => eqById(i.def).kind === kind);
const running = (t: Tank, kind: string) => eqKinds(t).some((i) => eqById(i.def).kind === kind && i.eq?.on);
const measured = (t: Tank, p: string) => t.tests[p] !== undefined;
const fishCount = (t: Tank) => t.fish.filter((f) => f.state !== 'dead').length;

export function guideSteps(g: Game, t: Tank): Step[] {
  const salt = t.waterType === 'salt';
  const S: Step[] = [];
  const add = (id: string, titre: string, ok: boolean, pourquoi: string, ou: Step['ou'], conseil = false) =>
    S.push({ id, titre, etat: ok ? 'fait' : conseil ? 'conseil' : 'a_faire', pourquoi, ou });
  add('bac', 'Choisir l’aquarium', true, 'Le volume conditionne tout : plus il est grand, plus l’eau est stable et pardonne les erreurs.', 'aucun');
  add('sol', 'Installer un sol', !!t.substrate, 'Le sol héberge des bactéries, porte les plantes et définit l’allure du décor. Un bac sans sol est possible mais rare ; le sol se pose avant l’eau.', 'sol', true);
  if (salt) add('filtre', 'Installer le brassage et l’écumeur', has(t, 'pump') && has(t, 'skimmer'),
    'En eau de mer, la filtration biologique est assurée par la roche (voir plus bas) ; on ne met pas de filtre externe classique, qui retient les déchets et fait monter les nitrates. L’écumeur retire les matières organiques avant qu’elles ne se décomposent, et les pompes de brassage font circuler l’eau dans la roche et empêchent les zones mortes.', 'mat');
  else add('filtre', 'Installer une filtration', has(t, 'filter'), 'Le filtre fait circuler l’eau et loge les bactéries qui transforment l’ammoniac des poissons en substances moins toxiques.', 'mat');
  add('chauffage', salt ? 'Installer un chauffage (récif tropical)' : 'Installer un chauffage (espèces tropicales)', has(t, 'heater'), 'La plupart des espèces vendues demandent une eau tempérée stable. Un chauffage est inutile pour des espèces d’eau fraîche : tout dépend de ce que vous voulez y mettre.', 'mat', true);
  if (salt) {   // Règle empirique des aquariophiles marins (forums, non scientifique) : environ 1 à 2 livres de roche par gallon US, soit ≈ 0,12 à 0,24 kg par litre ; les aquascapes ouverts d'aujourd'hui en mettent moins, ≈ 0,06 kg/L au minimum.
    const d = derive(t), L = Math.max(10, d.innerLiters - d.disp), kgL = d.rockKg / L;
    add('roche', `Poser de la roche (≈ ${Math.round(0.12 * L)} à ${Math.round(0.24 * L)} kg pour ce bac)`, kgL >= 0.06 && kgL <= 0.3,
      `Les aquariophiles comptent en général 0,12 à 0,24 kg de roche par litre d’eau (1 à 2 livres par gallon), un peu moins pour un décor aéré, jamais beaucoup moins de 0,06 kg/L : la roche porte les bactéries et dénitrifie. Vous en avez ${d.rockKg.toFixed(0)} kg, soit ${kgL.toFixed(2)} kg/L. ${kgL > 0.3 ? ' ⚠ C’est beaucoup : au-delà de ≈ 0,3 kg/L, chaque pierre de plus apporte peu et crée des zones mortes ; pensez à en retirer.' : ''} C’est une règle empirique, pas une mesure ; une roche vivante filtre mieux qu’une roche sèche.`, 'mat', true);
  }
  add('lumiere', 'Installer un éclairage', has(t, 'light'), 'La lumière rythme le jour et la nuit ; elle est indispensable aux plantes et aux coraux, et favorise les algues si elle est trop longue.', 'mat', true);
  add('eau', 'Remplir le bac et traiter l’eau', t.filled, 'L’eau du robinet contient du chlore : un conditionneur est nécessaire. Remplissez doucement pour ne pas bouleverser le sol.', 'eau');
  add('marche', 'Mettre le matériel en marche', salt ? t.filled && has(t, 'pump') && running(t, 'pump') && (!has(t, 'skimmer') || running(t, 'skimmer')) : t.filled && has(t, 'filter') && running(t, 'filter'),
    salt ? 'Sans brassage, l’eau stagne et la roche s’étouffe. Vérifiez que pompes et écumeur sont bien allumés.' : 'Un filtre arrêté étouffe ses bactéries. Vérifiez que chaque appareil est bien allumé.', 'mat');
  add('mesure', 'Mesurer l’eau (ammoniac, nitrites, nitrates)', measured(t, 'nh') && measured(t, 'no2') && measured(t, 'no3'), 'Vous ne pouvez pas voir l’état chimique de l’eau : seuls vos tests le montrent. Mesurez avant d’introduire des animaux, puis régulièrement.', 'eau');
  const nh = t.tests.nh?.v, no2 = t.tests.no2?.v;
  const calm = nh !== undefined && no2 !== undefined && nh <= 0.1 && no2 <= 0.1;
  add('cycle', 'Faire mûrir le bac (cycle de l’azote)', calm && fishCount(t) > 0, 'Les bactéries s’installent progressivement. Il n’existe pas de durée fixe : c’est vos mesures qui disent si l’ammoniac et les nitrites restent bas après une source d’ammoniac (nourriture, ammoniaque, premiers animaux). Des bactéries en bouteille aident, elles ne remplacent pas le temps.', 'cons');
  add('peuplement', 'Introduire les animaux progressivement', fishCount(t) > 0, 'Commencez par peu d’individus, adaptés au volume et à l’eau du bac, puis attendez que les mesures restent stables avant d’en ajouter. Respectez les effectifs de banc.', 'internet');
  add('entretien', 'Entretenir régulièrement', (t.stats?.cycled ?? false) || (g.learned.waterChange ?? 0) > 0, 'Changements d’eau, vitres, filtre : mieux vaut souvent et peu que rarement et beaucoup. Pensez à prévoir vos absences (distributeur, osmolateur).', 'eau', true);
  return S;
}

/** Conseils avant l'achat d'un animal. Jamais bloquants : le joueur peut acheter quand même et vivre les conséquences. */
export function purchaseAdvice(g: Game, t: Tank, spId: string, n: number): string[] {
  const s = speciesById(spId); const out: string[] = [];
  if (!t.filled) out.push('Le bac n’est pas encore rempli.');
  if (!measured(t, 'nh') || !measured(t, 'no2')) out.push('Vous n’avez mesuré ni l’ammoniac ni les nitrites : introduire un animal dans un bac dont vous ne connaissez pas la maturité est risqué.');
  else if ((t.tests.nh?.v ?? 0) > 0.1 || (t.tests.no2?.v ?? 0) > 0.1) out.push('Votre dernière mesure montre de l’ammoniac ou des nitrites : le bac ne semble pas encore mûr.');
  if (s.school >= 4 && n + t.fish.filter((f) => f.sp === spId && f.state !== 'dead').length < s.school) out.push(`${s.fr} vit en banc : prévoyez au moins ${s.school} individus.`);
  if (derivedVolume(t) < s.minL) out.push(`Le volume du bac est inférieur au volume conseillé pour cette espèce (${s.minL} L).`);
  if ((s.jump ?? 0) >= 0.3 && !t.items.some((i) => i.kind === 'equip' && eqById(i.def).kind === 'lid')) out.push(`${s.fr} peut sauter hors du bac : un couvercle est conseillé.`);
  if (s.predator) out.push('Espèce prédatrice : elle peut manger de plus petits voisins.');
  if (s.lvl >= 3) out.push('Espèce réputée difficile : lisez sa fiche WikiFish avant d’acheter.');
  return out;
}
function derivedVolume(t: Tank): number { return t.water.L; }
