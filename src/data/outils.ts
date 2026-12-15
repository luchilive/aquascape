/** Matériel d'entretien de la campagne 3 (packs D1 et D2) : modèles 3D de 14 outils, montrés dans le panneau Entretien.
 *  Ils illustrent les gestes du moteur (siphon, vitres, dépouilles, taille, appoint, dosage) ; aucun n'a de règle propre. */
export interface Outil { id: string; fr: string; sub: string }
export const OUTILS: Outil[] = [
  { id: 'tool_siphon_gravel', fr: 'Siphon à gravier', sub: 'aspire les déchets du fond' },
  { id: 'tool_algae_magnet', fr: 'Aimant à algues', sub: 'nettoie la vitre de l’intérieur' },
  { id: 'tool_scraper_blade', fr: 'Grattoir à lame', sub: 'dépôts tenaces sur le verre' },
  { id: 'tool_net_fine', fr: 'Épuisette fine', sub: 'retire dépouilles et alevins' },
  { id: 'tool_net_coarse', fr: 'Épuisette large', sub: 'attrape les poissons adultes' },
  { id: 'tool_tweezers_long', fr: 'Pince longue', sub: 'plantation et taille précises' },
  { id: 'tool_scissors_curved', fr: 'Ciseaux courbes', sub: 'taille des plantes' },
  { id: 'tool_bucket', fr: 'Seau', sub: 'eau neuve et eau évacuée' },
  { id: 'tool_hose', fr: 'Tuyau', sub: 'changement d’eau' },
  { id: 'tool_pipette', fr: 'Pipette', sub: 'dosage et nourrissage ciblé' },
  { id: 'tool_medicine_bottle', fr: 'Flacon de traitement', sub: 'médicaments et conditionneurs' },
  { id: 'tool_thermometer', fr: 'Thermomètre', sub: 'température de l’eau' },
  { id: 'tool_test_kit', fr: 'Kit de tests', sub: 'pH, nitrites, nitrates…' },
  { id: 'tool_transport_bag', fr: 'Sac de transport', sub: 'poissons à la livraison' },
  { id: 'snail_trap', fr: 'Piège à escargots', sub: 'entonnoir à appât' },
  { id: 'breeder_box', fr: 'Pondoir', sub: 'sépare une femelle gravide' },
  { id: 'quarantine_tank_kit', fr: 'Kit de quarantaine', sub: 'tapis, cache et couvercle' },
];
/** Outil illustrant chaque geste du panneau Entretien. */
export const OUTIL_GESTE: Record<string, string> = { esi: 'tool_siphon_gravel', egl: 'tool_algae_magnet', ede: 'tool_net_fine', etr: 'tool_scissors_curved', eto: 'tool_bucket', ew: 'tool_hose', esn: 'snail_trap' };
