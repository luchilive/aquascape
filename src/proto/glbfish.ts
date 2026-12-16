import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { patch } from './shading';
import type { FishInstance } from './fish3d';
import { robeFile } from '../data/robes';

/** Modèles GLB produits par Codex (1 unité = 1 cm, +Y haut, +Z avant), avec repli procédural tant qu'ils ne sont pas chargés. */
export const GLB_FILES: Record<string, { adultCm: number; maskColor0?: boolean; file: (lod: number) => string; invert?: boolean; kind?: 'shrimp' | 'snail' | 'hermit' | 'urchin' | 'clam' | 'anemone' | 'crab'; shells?: Record<string, (lod: number) => string> }> = {
  // Pack E de Codex (16 déc. 2026, artistiquement non validé par Lucas), lot E1 : eau douce. Clé = dossier ; `adultCm` = longueur du corps hors queue du manifeste.
  'cat_hyphessobrycon_herbertaxelrodi': { adultCm: 3.25, file: (l) => `models/cat_hyphessobrycon_herbertaxelrodi/fish_hyphessobrycon-herbertaxelrodi_lod${l}.glb` },
  'cat_nannostomus_beckfordi-m': { adultCm: 6.5, file: (l) => `models/cat_nannostomus_beckfordi-m/fish_nannostomus-beckfordi-m_lod${l}.glb` },
  'cat_nannostomus_beckfordi-f': { adultCm: 6.5, file: (l) => `models/cat_nannostomus_beckfordi-f/fish_nannostomus-beckfordi-f_lod${l}.glb` },
  'cat_boraras_brigittae': { adultCm: 2, file: (l) => `models/cat_boraras_brigittae/fish_boraras-brigittae_lod${l}.glb` },
  'cat_celestichthys_margaritatus-m': { adultCm: 2.2, file: (l) => `models/cat_celestichthys_margaritatus-m/fish_danio-margaritatus-m_lod${l}.glb` },
  'cat_celestichthys_margaritatus-f': { adultCm: 2.2, file: (l) => `models/cat_celestichthys_margaritatus-f/fish_danio-margaritatus-f_lod${l}.glb` },
  'cat_crossocheilus_oblongus': { adultCm: 16, file: (l) => `models/cat_crossocheilus_oblongus/fish_crossocheilus-oblongus_lod${l}.glb` },
  'cat_chromobotia_macracanthus': { adultCm: 23.81, file: (l) => `models/cat_chromobotia_macracanthus/fish_chromobotia-macracanthus_lod${l}.glb` },
  'cat_trichopodus_leerii-m': { adultCm: 9.848, file: (l) => `models/cat_trichopodus_leerii-m/fish_trichopodus-leerii-m_lod${l}.glb` },
  'cat_trichopodus_leerii-f': { adultCm: 9.848, file: (l) => `models/cat_trichopodus_leerii-f/fish_trichopodus-leerii-f_lod${l}.glb` },
  'cat_melanotaenia_boesemani-m': { adultCm: 9, file: (l) => `models/cat_melanotaenia_boesemani-m/fish_melanotaenia-boesemani-m_lod${l}.glb` },
  'cat_melanotaenia_boesemani-f': { adultCm: 7, file: (l) => `models/cat_melanotaenia_boesemani-f/fish_melanotaenia-boesemani-f_lod${l}.glb` },
  'cat_xenotoca_eiseni-m': { adultCm: 5.06, file: (l) => `models/cat_xenotoca_eiseni-m/fish_xenotoca-eiseni-m_lod${l}.glb` },
  'cat_xenotoca_eiseni-f': { adultCm: 5.904, file: (l) => `models/cat_xenotoca_eiseni-f/fish_xenotoca-eiseni-f_lod${l}.glb` },
  'cat_carinotetraodon_travancoricus-m': { adultCm: 2.68, file: (l) => `models/cat_carinotetraodon_travancoricus-m/fish_carinotetraodon-travancoricus-m_lod${l}.glb` },
  'cat_carinotetraodon_travancoricus-f': { adultCm: 2.68, file: (l) => `models/cat_carinotetraodon_travancoricus-f/fish_carinotetraodon-travancoricus-f_lod${l}.glb` },
  'cat_heros_severus': { adultCm: 20, file: (l) => `models/cat_heros_severus/fish_heros-severus_lod${l}.glb` },
  'cat_aulonocara_baenschi-m': { adultCm: 12, file: (l) => `models/cat_aulonocara_baenschi-m/fish_aulonocara-baenschi-m_lod${l}.glb` },
  'cat_aulonocara_baenschi-f': { adultCm: 9, file: (l) => `models/cat_aulonocara_baenschi-f/fish_aulonocara-baenschi-f_lod${l}.glb` },
  // Pack E, lot E2 : mer (l'hippocampe est vertical : sa taille est une hauteur).
  'cat_amphiprion_clarkii': { adultCm: 15, file: (l) => `models/cat_amphiprion_clarkii/fish_amphiprion-clarkii_lod${l}.glb` },
  'cat_premnas_biaculeatus-m': { adultCm: 5.904, file: (l) => `models/cat_premnas_biaculeatus-m/fish_amphiprion-biaculeatus-m_lod${l}.glb` },
  'cat_premnas_biaculeatus-f': { adultCm: 14.337, file: (l) => `models/cat_premnas_biaculeatus-f/fish_amphiprion-biaculeatus-f_lod${l}.glb` },
  'cat_chrysiptera_cyanea-m': { adultCm: 6.975, file: (l) => `models/cat_chrysiptera_cyanea-m/fish_chrysiptera-cyanea-m_lod${l}.glb` },
  'cat_chrysiptera_cyanea-f': { adultCm: 6.975, file: (l) => `models/cat_chrysiptera_cyanea-f/fish_chrysiptera-cyanea-f_lod${l}.glb` },
  'cat_ecsenius_bicolor': { adultCm: 9.277, file: (l) => `models/cat_ecsenius_bicolor/fish_ecsenius-bicolor_lod${l}.glb` },
  'cat_valenciennea_strigata': { adultCm: 15.181, file: (l) => `models/cat_valenciennea_strigata/fish_valenciennea-strigata_lod${l}.glb` },
  'cat_opistognathus_aurifrons': { adultCm: 8.434, file: (l) => `models/cat_opistognathus_aurifrons/fish_opistognathus-aurifrons_lod${l}.glb` },
  'cat_zebrasoma_xanthurum': { adultCm: 19.841, file: (l) => `models/cat_zebrasoma_xanthurum/fish_zebrasoma-xanthurum_lod${l}.glb` },
  'cat_hippocampus_erectus': { adultCm: 19, file: (l) => `models/cat_hippocampus_erectus/fish_hippocampus-erectus_lod${l}.glb` },
  // Pack E, lot E3 : invertébrés (crevettes et escargots : clips existants ; crabe : nouveau type, clips walk/idle/feed/retract/dead).
  cat_atyopsis_moluccensis: { adultCm: 8, invert: true, file: (l) => `models/cat_atyopsis_moluccensis/invert_cat_atyopsis_moluccensis_lod${l}.glb` },
  cat_clea_helena: { adultCm: 2, invert: true, kind: 'snail', file: (l) => `models/cat_clea_helena/invert_cat_clea_helena_lod${l}.glb` },
  cat_lysmata_wurdemanni: { adultCm: 7, invert: true, file: (l) => `models/cat_lysmata_wurdemanni/invert_cat_lysmata_wurdemanni_lod${l}.glb` },
  cat_mithraculus_sculptus: { adultCm: 4, invert: true, kind: 'crab', file: (l) => `models/cat_mithraculus_sculptus/invert_cat_mithraculus_sculptus_lod${l}.glb` },
  cat_tylomelania: { adultCm: 6, invert: true, kind: 'snail', file: (l) => `models/cat_tylomelania/invert_cat_tylomelania_lod${l}.glb` },
  neon: { adultCm: 3.5, file: (l) => `models/neon/fish_paracheirodon-innesi_lod${l}.glb` },
  cardinal: { adultCm: 4.5, file: (l) => `models/cardinal/fish_paracheirodon-axelrodi_lod${l}.glb` },
  rasbora: { adultCm: 4.5, file: (l) => `models/rasbora/fish_trigonostigma-heteromorpha_lod${l}.glb` },
  cory: { adultCm: 7, file: (l) => `models/cory/fish_corydoras-aeneus_lod${l}.glb` },
  'guppy-m': { adultCm: 5, file: (l) => `models/guppy-m/fish_poecilia-reticulata-m_lod${l}.glb` },
  'guppy-f': { adultCm: 5, file: (l) => `models/guppy-f/fish_poecilia-reticulata-f_lod${l}.glb` },
  ancistrus: { adultCm: 12, file: (l) => `models/ancistrus/fish_ancistrus-cirrhosus_lod${l}.glb` },
  angel: { adultCm: 12, file: (l) => `models/angel/fish_pterophyllum-scalare_lod${l}.glb` },
  // Campagne 2 / lot 2 (artistiquement non validés par Lucas) :
  discus: { adultCm: 14, file: (l) => `models/discus/fish_symphysodon-aequifasciatus_lod${l}.glb` },
  piranha: { adultCm: 35, file: (l) => `models/piranha/fish_pygocentrus-nattereri_lod${l}.glb` },
  oscar: { adultCm: 30, file: (l) => `models/oscar/fish_astronotus-ocellatus_lod${l}.glb` },
  clown: { adultCm: 8, file: (l) => `models/clown/fish_amphiprion-ocellaris_lod${l}.glb` },
  chromis: { adultCm: 8, file: (l) => `models/chromis/fish_chromis-viridis_lod${l}.glb` },
  gramma: { adultCm: 8, file: (l) => `models/gramma/fish_gramma-loreto_lod${l}.glb` },
  pseudo: { adultCm: 7, file: (l) => `models/pseudo/fish_pseudochromis-fridmani_lod${l}.glb` },
  yellowtang: { adultCm: 20, file: (l) => `models/yellowtang/fish_zebrasoma-flavescens_lod${l}.glb` },
  // Invertébré (squelette propre de 55 os, clips walk/swim/idle_antennae/feed/flick_escape/molt/dead ; origine = contact avec le support) — pilote validé par Lucas le 2026-12-10 :
  neocaridina: { adultCm: 3, invert: true, file: (l) => `models/neocaridina/invert_neocaridina_lod${l}.glb` },
  // Gastéropode (18 os, clips crawl/idle_retracted/feed/dead ; origine = contact avec le support ; coquille de 2,5 cm apex–bord de l'ouverture) — pilote validé par Lucas le 2026-12-11 :
  neritina: { adultCm: 2.5, invert: true, kind: 'snail', file: (l) => `models/neritina/invert_neritina_lod${l}.glb` },
  // Bernard-l'ermite (animal commun à 54 os + deux coquilles interchangeables ; 6 clips walk/idle/retract/feed/shell_swap/dead ; la coquille suit la matrice monde du nœud shell_socket) — pilote de Codex, validé par Lucas le 2026-12-11 :
  paguristes: { adultCm: 3, invert: true, kind: 'hermit', file: (l) => `models/paguristes/invert_paguristes_lod${l}.glb`,
    shells: { turbinated: (l) => `models/paguristes/shell_turbinated_lod${l}.glb`, conical: (l) => `models/paguristes/shell_conical_lod${l}.glb` } },
  // Lot 3 de Codex (13 déc. 2026, artistiquement non validé par Lucas) : un GLB par sexe pour molly, platy, porte-épée, combattant et gourami miel.
  faux_neon: { adultCm: 3, file: (l) => `models/faux_neon/fish_paracheirodon-simulans_lod${l}.glb` },
  tetra_amande: { adultCm: 3, file: (l) => `models/tetra_amande/fish_hyphessobrycon-amandae_lod${l}.glb` },
  nez_rouge: { adultCm: 5, file: (l) => `models/nez_rouge/fish_hemigrammus-rhodostomus_lod${l}.glb` },
  danio: { adultCm: 6, file: (l) => `models/danio/fish_danio-rerio_lod${l}.glb` },
  neon_chinois: { adultCm: 4, file: (l) => `models/neon_chinois/fish_tanichthys-albonubes_lod${l}.glb` },
  barbus_tetrazona: { adultCm: 7, file: (l) => `models/barbus_tetrazona/fish_puntigrus-tetrazona_lod${l}.glb` },
  'molly-m': { adultCm: 8, file: (l) => `models/molly-m/fish_poecilia-sphenops-male_lod${l}.glb` },
  'molly-f': { adultCm: 10, file: (l) => `models/molly-f/fish_poecilia-sphenops-female_lod${l}.glb` },
  'platy-m': { adultCm: 4, file: (l) => `models/platy-m/fish_xiphophorus-maculatus-male_lod${l}.glb` },
  'platy-f': { adultCm: 6, file: (l) => `models/platy-f/fish_xiphophorus-maculatus-female_lod${l}.glb` },
  'xipho-m': { adultCm: 8, file: (l) => `models/xipho-m/fish_xiphophorus-hellerii-male_lod${l}.glb` },
  'xipho-f': { adultCm: 12, file: (l) => `models/xipho-f/fish_xiphophorus-hellerii-female_lod${l}.glb` },
  'betta-m': { adultCm: 6, file: (l) => `models/betta-m/fish_betta-splendens-male_lod${l}.glb` },
  'betta-f': { adultCm: 6, file: (l) => `models/betta-f/fish_betta-splendens-female_lod${l}.glb` },
  'gourami_miel-m': { adultCm: 4, file: (l) => `models/gourami_miel-m/fish_trichogaster-chuna-male_lod${l}.glb` },
  'gourami_miel-f': { adultCm: 5, file: (l) => `models/gourami_miel-f/fish_trichogaster-chuna-female_lod${l}.glb` },
  // Lots 4 et 5 de Codex (13 déc. 2026, artistiquement non validés par Lucas) ; lot 6 : crevette nettoyeuse seulement.
  cory_paleatus: { adultCm: 7, file: (l) => `models/cory_paleatus/fish_corydoras-paleatus_lod${l}.glb` },
  cory_sterbai: { adultCm: 6.5, file: (l) => `models/cory_sterbai/fish_corydoras-sterbai_lod${l}.glb` },
  otocinclus: { adultCm: 4.5, file: (l) => `models/otocinclus/fish_otocinclus-vittatus_lod${l}.glb` },
  pangio: { adultCm: 10, file: (l) => `models/pangio/fish_pangio-kuhlii_lod${l}.glb` },
  'ramirezi-m': { adultCm: 6.5, file: (l) => `models/ramirezi-m/fish_mikrogeophagus-ramirezi-m_lod${l}.glb` },
  'ramirezi-f': { adultCm: 5.5, file: (l) => `models/ramirezi-f/fish_mikrogeophagus-ramirezi-f_lod${l}.glb` },
  'apisto-m': { adultCm: 8.5, file: (l) => `models/apisto-m/fish_apistogramma-cacatuoides-m_lod${l}.glb` },
  'apisto-f': { adultCm: 5, file: (l) => `models/apisto-f/fish_apistogramma-cacatuoides-f_lod${l}.glb` },
  'pelvicachromis-m': { adultCm: 9.5, file: (l) => `models/pelvicachromis-m/fish_pelvicachromis-pulcher-m_lod${l}.glb` },
  'pelvicachromis-f': { adultCm: 7, file: (l) => `models/pelvicachromis-f/fish_pelvicachromis-pulcher-f_lod${l}.glb` },
  labidochromis: { adultCm: 11, file: (l) => `models/labidochromis/fish_labidochromis-caeruleus_lod${l}.glb` },
  multifasciatus: { adultCm: 4.4, file: (l) => `models/multifasciatus/fish_neolamprologus-multifasciatus_lod${l}.glb` },
  poisson_rouge: { adultCm: 24, file: (l) => `models/poisson_rouge/fish_carassius-auratus_lod${l}.glb` },
  clown_percula: { adultCm: 8.5, file: (l) => `models/clown_percula/fish_amphiprion-percula_lod${l}.glb` },
  kauderni: { adultCm: 8, file: (l) => `models/kauderni/fish_pterapogon-kauderni_lod${l}.glb` },
  magnifica: { adultCm: 8, file: (l) => `models/magnifica/fish_nemateleotris-magnifica_lod${l}.glb` },
  cinctus: { adultCm: 9, file: (l) => `models/cinctus/fish_cryptocentrus-cinctus_lod${l}.glb` },
  blenny_fasciatus: { adultCm: 13, file: (l) => `models/blenny_fasciatus/fish_salarias-fasciatus_lod${l}.glb` },
  mandarin: { adultCm: 7.5, file: (l) => `models/mandarin/fish_synchiropus-splendidus_lod${l}.glb` },
  halichoeres: { adultCm: 11, file: (l) => `models/halichoeres/fish_halichoeres-chrysus_lod${l}.glb` },
  centropyge: { adultCm: 9.5, file: (l) => `models/centropyge/fish_centropyge-bispinosa_lod${l}.glb` },
  pseudocheilinus: { adultCm: 7.5, file: (l) => `models/pseudocheilinus/fish_pseudocheilinus-hexataenia_lod${l}.glb` },
  lysmata: { adultCm: 6, invert: true, file: (l) => `models/lysmata/invert_lysmata_lod${l}.glb` },
  // Lot 6 de Codex (13 déc. 2026, artistiquement non validé par Lucas) : invertébrés.
  caridina: { adultCm: 5, invert: true, file: (l) => `models/caridina/invert_caridina_lod${l}.glb` },
  melanoides: { adultCm: 3.4, invert: true, kind: 'snail', file: (l) => `models/melanoides/invert_melanoides_lod${l}.glb` },
  alpheus: { adultCm: 4, invert: true, file: (l) => `models/alpheus/invert_alpheus_lod${l}.glb` },
  trochus: { adultCm: 8, invert: true, kind: 'snail', file: (l) => `models/trochus/invert_trochus_lod${l}.glb` },
  nassarius: { adultCm: 2, invert: true, kind: 'snail', file: (l) => `models/nassarius/invert_nassarius_lod${l}.glb` },
  mespilia: { adultCm: 6, invert: true, kind: 'urchin', file: (l) => `models/mespilia/invert_mespilia_lod${l}.glb` },
  tridacna: { adultCm: 16, invert: true, kind: 'clam', file: (l) => `models/tridacna/invert_tridacna_lod${l}.glb` },
  entacmaea: { adultCm: 13, invert: true, kind: 'anemone', file: (l) => `models/entacmaea/invert_entacmaea_lod${l}.glb` },
  // Campagne 3 / pack A1 (Codex, 13 déc. 2026, non validés par Lucas) : juvéniles par famille (19 os, 8 clips, 1 maillage de nageoires) et larves à sac vitellin (sans os ; COLOR_0 = résorption du vitellus, pas une couleur).
  fry_characin: { adultCm: 1.5, file: (l) => `models/fry_characin/fish_juv_characin_lod${l}.glb` },
  fry_cyprinid: { adultCm: 1.5, file: (l) => `models/fry_cyprinid/fish_juv_cyprinid_lod${l}.glb` },
  fry_livebearer: { adultCm: 1.5, file: (l) => `models/fry_livebearer/fish_juv_livebearer_lod${l}.glb` },
  fry_cichlid: { adultCm: 1.5, file: (l) => `models/fry_cichlid/fish_juv_cichlid_lod${l}.glb` },
  fry_catfish: { adultCm: 1.5, file: (l) => `models/fry_catfish/fish_juv_catfish_lod${l}.glb` },
  fry_anabantoid: { adultCm: 1.5, file: (l) => `models/fry_anabantoid/fish_juv_anabantoid_lod${l}.glb` },
  fry_pomacentrid: { adultCm: 1.5, file: (l) => `models/fry_pomacentrid/fish_juv_pomacentrid_lod${l}.glb` },
  fry_goby_blenny: { adultCm: 1.5, file: (l) => `models/fry_goby_blenny/fish_juv_goby_blenny_lod${l}.glb` },
  fry_marine_generic: { adultCm: 1.5, file: (l) => `models/fry_marine_generic/fish_juv_marine_generic_lod${l}.glb` },
  larva_yolksac_s: { adultCm: 0.1, maskColor0: true, file: (l) => `models/larva_yolksac_s/larva_yolksac_s_lod${l}.glb` },
  larva_yolksac_m: { adultCm: 0.3, maskColor0: true, file: (l) => `models/larva_yolksac_m/larva_yolksac_m_lod${l}.glb` },
  larva_yolksac_l: { adultCm: 0.6, maskColor0: true, file: (l) => `models/larva_yolksac_l/larva_yolksac_l_lod${l}.glb` },
  // Groupe de 14 de Codex (15 déc. 2026) : queues de combattant mâle et formes de poisson rouge (modèles complets ; la taille de référence est le corps hors nageoires, d'où adultCm = 24 pour garder les proportions relatives du poisson rouge d'origine).
  variant_betta_tail_halfmoon: { adultCm: 6, file: (l) => `models/variant_betta_tail_halfmoon/variant_betta_tail_halfmoon_lod${l}.glb` },
  variant_betta_tail_plakat: { adultCm: 6, file: (l) => `models/variant_betta_tail_plakat/variant_betta_tail_plakat_lod${l}.glb` },
  variant_betta_tail_crowntail: { adultCm: 6, file: (l) => `models/variant_betta_tail_crowntail/variant_betta_tail_crowntail_lod${l}.glb` },
  variant_betta_dumbo: { adultCm: 6, file: (l) => `models/variant_betta_dumbo/variant_betta_dumbo_lod${l}.glb` },
  goldfish_comet: { adultCm: 24, file: (l) => `models/goldfish_comet/goldfish_comet_lod${l}.glb` },
  goldfish_fantail: { adultCm: 24, file: (l) => `models/goldfish_fantail/goldfish_fantail_lod${l}.glb` },
  goldfish_ranchu: { adultCm: 24, file: (l) => `models/goldfish_ranchu/goldfish_ranchu_lod${l}.glb` },
  bluetang: { adultCm: 30, file: (l) => `models/bluetang/fish_paracanthurus-hepatus_lod${l}.glb` },
};
/** Clé de modèle : le guppy a un GLB par sexe. */
export const glbKey = (sp: string, sex?: string) => (GLB_FILES[sp] ? sp : sp + '-' + (sex === 'f' ? 'f' : 'm'));

interface Tpl { scene: THREE.Group; clips: Map<string, THREE.AnimationClip>; }
const tpl = new Map<string, Tpl>();
const shellTpl = new Map<string, THREE.Group>();   // clé "id:variante:lod"          // clé "id:lod"
const pending = new Map<string, Promise<void>>();
let loader: GLTFLoader | null = null; let ktxLoader: KTX2Loader | null = null;
/** Chargeur de textures KTX2 partagé (salissures, atlas) ; null avant `initGLB`. */
export const ktx2 = () => ktxLoader;
const base = import.meta.env.BASE_URL || '/';

/** ?vardebug : variation exagérée pour voir les zones couvertes par le masque. */
const VAR_DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('vardebug');

export function initGLB(renderer: THREE.WebGLRenderer) {
  const ktx = new KTX2Loader().setTranscoderPath(base + 'basis/').detectSupport(renderer); ktxLoader = ktx;
  loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
}

/** Lance le chargement (asynchrone) ; renvoie une promesse résolue quand le LOD est prêt (jamais rejetée : le repli reste actif). */
export function loadGLB(id: string, lod: number): Promise<void> {
  const k = id + ':' + lod; const def = GLB_FILES[id];
  if (!def || !loader || tpl.has(k)) return Promise.resolve();
  let p = pending.get(k); if (p) return p;
  const one = (url: string, ok: (g: { scene: THREE.Group; animations: THREE.AnimationClip[] }) => void) => new Promise<boolean>((res) => loader!.load(base + url, (g) => { ok(g); res(true); }, undefined, (e) => { console.warn('GLB indisponible, repli procédural :', k, e); res(false); }));
  // un bernard-l'ermite n'est « prêt » que si l'animal ET ses deux coquilles de ce niveau de détail sont chargés (sinon repli procédural)
  const parts = [one(def.file(lod), (g) => { tpl.set(k, { scene: g.scene, clips: new Map(g.animations.map((a) => [a.name, a])) }); })];
  for (const [v, f] of Object.entries(def.shells ?? {})) parts.push(one(f(lod), (g) => { shellTpl.set(`${id}:${v}:${lod}`, g.scene); }));
  p = Promise.all(parts).then((r) => { if (!r.every(Boolean)) tpl.delete(k); });
  pending.set(k, p); return p;
}
export const glbLoader = () => loader;
export const hasGLB = (id: string) => tpl.has(id + ':0');
/** Modèle de base (niveau de détail 0) d'un poisson ou invertébré déjà chargé : sert aux vignettes de la boutique. */
export const glbTemplate = (id: string): THREE.Object3D | null => tpl.get(id + ':0')?.scene ?? null;
const readyLod = (id: string, lod: number) => tpl.has(id + ':' + lod) && Object.keys(GLB_FILES[id]?.shells ?? {}).every((v) => shellTpl.has(`${id}:${v}:${lod}`));


/** Les maillages d'un même poisson (corps, nageoires…) viennent d'une seule « skin » mais three leur crée un squelette chacun :
 *  on les fait partager le premier, ce qui évite ≈ 9 mises à jour d'os et 9 textures d'os par poisson. */
export function shareSkeleton(root: THREE.Object3D) {
  let first: THREE.Skeleton | null = null;
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
    if (!first) { first = m.skeleton; return; }
    const sk = m.skeleton;
    if (sk === first || sk.bones.length !== first.bones.length || sk.bones.some((b, i) => b !== first!.bones[i])) return;
    m.bind(first, m.bindMatrix); sk.dispose();
  });
}

export interface GlbFish extends FishInstance {
  /** Invertébré posé sur un support (le jeu ne le tangue ni ne le retourne) : l'affichage décale sa position et ne garde que le cap. */
  invert?: boolean;
  tick(dt: number, o: { state: string; spd: number; dist: number; sick: number; shell?: string; swaps?: number; belly?: number; throat?: number }): void;
  /** Position monde d'une ancre anatomique du modèle (os `joint_<nom>` : mouth, fin_dorsal…) ; null si absente. */
  anchor(name: string, out: THREE.Vector3): THREE.Vector3 | null;
}

const robeTex = new Map<string, Promise<THREE.Texture | null>>();
/** Carte de couleur d'une souche (KTX2 sRGB, UV 0, mêmes réglages que celle du modèle) ; null si elle ne se charge pas : le poisson garde alors sa robe de base. */
function loadRobe(dir: string): Promise<THREE.Texture | null> {
  let p = robeTex.get(dir); if (p) return p;
  p = ktxLoader ? ktxLoader.loadAsync(base + robeFile(dir)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t as THREE.Texture; }).catch((e) => { console.warn('robe', dir, e); return null; }) : Promise.resolve(null);
  robeTex.set(dir, p); return p;
}

export function makeGLBFish(id: string, seed: number, robe?: string, fixedMorph?: string): GlbFish | null {
  const def = GLB_FILES[id]; if (!def || !readyLod(id, 0)) return null;
  const group = new THREE.Group();
  const holder = new THREE.Group(); holder.rotation.y = Math.PI / 2; holder.scale.setScalar(1 / def.adultCm); group.add(holder);   // +Z (glTF) → +X (jeu), 1 cm → échelle unitaire
  const mats: THREE.MeshStandardMaterial[] = [];
  // cible de clic invisible (le raycast ignore la visibilité du matériau, pas les squelettes animés)
  const inv = !!def.invert;
  const pick = new THREE.Mesh(inv ? new THREE.BoxGeometry(1, 0.55, 0.5) : new THREE.BoxGeometry(1, 0.3, 0.3), new THREE.MeshBasicMaterial({ visible: false })); if (inv) pick.position.y = 0.2; group.add(pick);
  const cur = { shell: null as THREE.Object3D | null, socket: null as THREE.Object3D | null, lod: -1, mixer: null as THREE.AnimationMixer | null, root: null as THREE.Object3D | null, clip: '', actions: new Map<string, THREE.AnimationAction>() };
  const matCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  // souche de couleur : on ne remplace que la carte de couleur d'une copie du matériau (UV, normales et ORM conservés) ; la Rili demande en plus la transparence « chitin » de son manifeste
  let robeMap: THREE.Texture | null = null;
  const applyRobe = () => { if (!robeMap) return; for (const c of mats) { if (!c.map) continue; const o = c.map; if (o === robeMap) continue; robeMap.wrapS = o.wrapS; robeMap.wrapT = o.wrapT; c.map = robeMap; if (robe!.endsWith('_rili') && c.name === 'chitin') { c.transparent = true; c.side = THREE.FrontSide; c.alphaTest = 0.12; } c.needsUpdate = true; } };
  if (robe) void loadRobe(robe).then((t) => { robeMap = t; applyRobe(); });
  // variation individuelle (masque ORM-alpha du modèle) : amplitude = paramètre de conception, propre à chaque poisson via sa graine
  const vh = (Math.sin(seed * 127.1 + 4.7) * 43758.5453) % 1, vv = (Math.sin(seed * 311.7 + 1.3) * 12543.371) % 1;
  const varU = { hue: { value: VAR_DEBUG ? 2.2 : vh * 0.32 }, val: { value: VAR_DEBUG ? 1.0 : 1 + vv * 0.14 } };
  /** Coquille portée : sa racine suit la matrice monde du nœud shell_socket (rattachement à l'identité, d'après le contrat du pilote). Remplaçable sans toucher à l'animal. */
  const attachShell = (lod: number) => {
    if (cur.shell) { holder.remove(cur.shell); cur.shell = null; }
    const root = cur.root; const src0 = shellTpl.get(`${id}:${shellKind()}:${lod}`); if (!root || !src0) return;
    const sc = SkeletonUtils.clone(src0); sc.matrixAutoUpdate = false; holder.add(sc); cur.shell = sc; cur.socket = root.getObjectByName('shell_socket') ?? null;
    sc.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = lod === 0; const src = m.material as THREE.MeshStandardMaterial;
      let c = matCache.get(src); if (!c) { c = src.clone(); c.userData.fishU = { uVarHue: varU.hue, uVarVal: varU.val }; patch(c, { caustics: true, fogScale: 0.1, sat: 1.15 }); matCache.set(src, c); mats.push(c); } m.material = c; });
  };
  const setLod = (lod: number, force = false) => {
    const t = tpl.get(id + ':' + lod); if (!t || (lod === cur.lod && !force) || !readyLod(id, lod)) return;
    const prev = cur.clip, prevT = cur.clip && cur.mixer ? cur.actions.get(cur.clip)?.time ?? 0 : 0;
    if (cur.root) { holder.remove(cur.root); cur.mixer?.stopAllAction(); }
    if (cur.shell) { holder.remove(cur.shell); cur.shell = null; cur.socket = null; }
    const root = SkeletonUtils.clone(t.scene); shareSkeleton(root); holder.add(root);
    root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = lod === 0;
      const src = m.material as THREE.MeshStandardMaterial;
      // la coquille de la néritine est déjà saturée (ocre / brun) : la hausse appliquée à la crevette la tirerait vers le jaune vif
      let c = matCache.get(src); if (!c) { c = src.clone(); if (def.maskColor0) c.vertexColors = false; c.userData.fishU = { uVarHue: varU.hue, uVarVal: varU.val }; if (inv && c.transparent) c.forceSinglePass = true;   // contrat du pilote : membranes BLEND en un seul passage (3 → 2 appels couleur)
      patch(c, inv ? { caustics: true, fogScale: 0.1, sat: def.kind === 'snail' ? 1.15 : 1.6 } : { caustics: true, fogScale: 0.35, variation: true }); matCache.set(src, c); mats.push(c); }
      m.material = c;
    });
    cur.root = root; cur.lod = lod; if (hermit) attachShell(lod); applyRobe();
    morphs.length = 0; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.morphTargetDictionary && m.morphTargetInfluences) morphs.push(m); });   // cibles « belly » / « throat » du corps (pack A1)
 cur.mixer = new THREE.AnimationMixer(root); cur.actions.clear();
    for (const [n, a] of t.clips) { const ac = cur.mixer.clipAction(a); ac.enabled = true; if (n === 'flick_escape' || n === 'molt' || n === 'retract' || n === 'shell_swap') { ac.setLoop(THREE.LoopOnce, 1); ac.clampWhenFinished = true; } cur.actions.set(n, ac); }
    cur.clip = ''; if (prev) { play(prev, prevT); }
  };
  const play = (name: string, t0?: number) => {
    const next = cur.actions.get(name); if (!next || name === cur.clip) return;
    const old = cur.actions.get(cur.clip);
    next.reset(); if (t0 !== undefined) next.time = t0; next.setEffectiveWeight(1).play();
    if (old && old !== next) old.crossFadeTo(next, 0.35, false);
    cur.clip = name;
  };
  const morphs: THREE.Mesh[] = []; const mv = { belly: 0, throat: 0 };
  const snail = def.kind === 'snail';
  const hermit = def.kind === 'hermit';
  const urchin = def.kind === 'urchin', clam = def.kind === 'clam', anemone = def.kind === 'anemone', crab = def.kind === 'crab';
  let shellIdx = Math.floor(Math.abs(seed * 7.13) % 2), swapT = 0, swapDone = false, retractT = 0, swapsSeen = -1;
  const debugSwap = typeof location !== 'undefined' && new URLSearchParams(location.search).has('swapdebug'); let nextSwap = debugSwap ? 1 : 1e9;   // ?swapdebug : échange de coquille après ~1 s de simulation, pour le voir en studio (sans moteur)
  const shellNames = Object.keys(def.shells ?? {}); function shellKind() { return shellNames[shellIdx % Math.max(1, shellNames.length)] ?? 'turbinated'; }
  setLod(0); play(snail ? 'idle_retracted' : hermit || urchin || crab ? 'idle' : clam ? 'idle_open' : anemone ? 'sway' : inv ? 'idle_antennae' : 'swim_slow', (seed * 2) % 2);
  let fleeT = 0, lastState = '';
  const inst: GlbFish = {
    anchor(name, out) { const b = cur.root?.getObjectByName('joint_' + name); if (!b) return null; group.updateWorldMatrix(true, false); return b.getWorldPosition(out); },
    invert: inv, group, body: pick, fins: pick, mats, u: { uL: { value: 1 }, uSwim: { value: 0 }, uPhase: { value: 0 }, uOmega: { value: 0 } },
    tick(dt, o) {
      if (morphs.length) { const kk = Math.min(1, dt * 0.8); mv.belly += ((o.belly ?? 0) - mv.belly) * kk; mv.throat += ((o.throat ?? 0) - mv.throat) * kk; for (const m of morphs) { const d = m.morphTargetDictionary!; if (d.belly !== undefined) m.morphTargetInfluences![d.belly] = mv.belly; if (d.throat !== undefined) m.morphTargetInfluences![d.throat] = mv.throat; if (fixedMorph && d[fixedMorph] !== undefined) m.morphTargetInfluences![d[fixedMorph]] = 1; } }   // le ventre se gonfle lentement, sans à-coup
      const k = inv ? 0.5 : 1; const want = o.dist > 170 * k ? 2 : o.dist > 80 * k ? 1 : 0; if (readyLod(id, want)) setLod(want); else if (want) void loadGLB(id, want);
      let clip: string;
      if (hermit) {   // bernard-l'ermite : marche, immobile, rentre dans sa coquille quand il fuit, mange ; change de coquille quand le MOTEUR le décide (compteur f.shellSwaps)
        if (o.shell && swapsSeen < 0) { swapsSeen = o.swaps ?? 0; const k = shellNames.indexOf(o.shell); if (k >= 0 && k !== shellIdx % Math.max(1, shellNames.length)) { shellIdx = k; if (cur.root) attachShell(cur.lod); } }   // première image : coquille actuelle sans animation
        if (o.state === 'flee') retractT = 3; else retractT = Math.max(0, retractT - dt);
        if (swapT > 0) { swapT -= dt; if (!swapDone && swapT < 2) { swapDone = true; const k = o.shell ? shellNames.indexOf(o.shell) : -1; shellIdx = k >= 0 ? k : shellIdx + 1; attachShell(cur.lod); } }
        else if (o.state !== 'dead' && retractT <= 0 && o.spd < 0.12 && ((o.swaps ?? 0) > swapsSeen || (debugSwap && (nextSwap -= dt) <= 0))) { swapsSeen = o.swaps ?? swapsSeen; swapT = 4; swapDone = false; nextSwap = 1e9; }
        if ((o.swaps ?? 0) > swapsSeen && o.state === 'dead') swapsSeen = o.swaps ?? 0;
        clip = o.state === 'dead' ? 'dead' : swapT > 0 ? 'shell_swap' : retractT > 0 ? 'retract' : o.state === 'forage' && o.spd < 0.25 ? 'feed' : o.spd > 0.04 ? 'walk' : 'idle';
        play(clip); const ts = clip === 'walk' ? 0.6 + o.spd * 1.5 : 1; for (const a of cur.actions.values()) a.timeScale = ts;
        cur.mixer?.update(dt);
        if (cur.shell && cur.socket) { holder.updateWorldMatrix(true, true); cur.shell.matrix.copy(holder.matrixWorld).invert().multiply(cur.socket.matrixWorld); cur.shell.matrixWorldNeedsUpdate = true; }
        const gi = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(gi); return;
      }
      if (urchin || clam || anemone) {   // oursin : marche lentement ; bénitier : ouvert, se ferme quand il est stressé ; anémone : ondule, se contracte quand elle est stressée
        const bad = o.sick > 0.4 || o.state === 'flee';
        clip = o.state === 'dead' ? 'dead' : urchin ? (o.spd > 0.03 ? 'walk_slow' : 'idle') : clam ? (bad ? 'close' : 'idle_open') : (bad ? 'contracted' : 'sway');
        play(clip); cur.mixer?.update(dt); const gi = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(gi); return;
      }
      if (crab) {   // crabe : marche, s'immobilise, se recroqueville quand il fuit, broute ; le moteur assure la translation
        if (o.state === 'flee') retractT = 2; else retractT = Math.max(0, retractT - dt);
        clip = o.state === 'dead' ? 'dead' : retractT > 0 ? 'retract' : o.state === 'forage' && o.spd < 0.25 ? 'feed' : o.spd > 0.06 ? 'walk' : 'idle';
        play(clip); const ts = clip === 'walk' ? 0.6 + o.spd * 1.5 : 1; for (const a of cur.actions.values()) a.timeScale = ts;
        cur.mixer?.update(dt); const gi = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(gi); return;
      }
      if (snail) {   // escargot : rampe quand il avance, broute le support, se tient rétracté au repos ; le moteur assure la translation
        clip = o.state === 'dead' ? 'dead' : o.state === 'forage' && o.spd < 0.25 ? 'feed' : o.spd > 0.04 ? 'crawl' : 'idle_retracted';
        play(clip); const ts = clip === 'crawl' ? 0.6 + o.spd * 2 : 1; for (const a of cur.actions.values()) a.timeScale = ts;
        cur.mixer?.update(dt); const gi = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(gi); return;
      }
      if (inv) {   // crevette : marche au fond, nage quand elle fuit vite, détente à chaque début de fuite, antennes au repos, brosses en broutant
        if (o.state === 'flee' && lastState !== 'flee') fleeT = 0.75; fleeT = Math.max(0, fleeT - dt); lastState = o.state;
        clip = o.state === 'dead' ? 'dead' : fleeT > 0 ? 'flick_escape' : o.state === 'flee' ? 'swim' : o.state === 'forage' && o.spd < 0.25 ? 'feed' : o.spd > 0.12 ? 'walk' : 'idle_antennae';
        play(clip); const ts = clip === 'walk' || clip === 'swim' ? 0.6 + o.spd * 1.2 : 1; for (const a of cur.actions.values()) a.timeScale = ts;
        cur.mixer?.update(dt); const gi = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(gi); return;
      }
      clip = o.state === 'dead' ? 'dead' : o.sick > 0.55 ? 'sick' : o.state === 'forage' && o.spd < 0.25 ? 'eat' : o.spd < 0.12 ? 'idle_hover' : o.spd > 0.55 ? 'swim_fast' : 'swim_slow';
      play(clip); if (cur.clip !== 'dead') for (const a of cur.actions.values()) a.timeScale = 0.7 + o.spd * 1.1; 
      cur.mixer?.update(dt);
      const g = 1 - o.sick * 0.35; for (const m of mats) m.color.setScalar(g);
    },
  };
  return inst;
}
