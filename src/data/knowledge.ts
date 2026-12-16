// Couche « connaissances » : sépare ce que l'on sait (et avec quelle confiance) de ce que le moteur simule.
// Référentiel AquaScape V1, §21 : statuts verified / provisional / unknown, jamais de seuil létal inventé.
import { SPECIES } from './species';
import { PLANTS } from './materials';
import { SPECIES_META_E } from './species_e';

export const KNOWLEDGE_VERSION = 1;
export type Status = 'verified' | 'provisional' | 'unknown';
export type Medium = 'fresh' | 'salt' | 'brackish';
export type Kind = 'fish' | 'invertebrate' | 'coral' | 'plant' | 'macroalgae';

export interface Evidence {
  source: string;            // référence lisible
  url?: string; accessed?: string;   // date de consultation ISO
  field: string; value?: string; unit?: string;
  confidence: 'high' | 'medium' | 'low';
  note?: string;
}
export interface SpeciesMeta {
  id: string;                // identifiant stable, relié aux assets (pas au nom commercial)
  taxon: string;             // nom accepté
  synonyms: string[];
  status: Status;
  evidence: Evidence[];
}
export interface CatalogueEntry {
  id: string; taxon: string; fr: string; kind: Kind; medium: Medium;
  adultCm?: [number, number]; tempC?: [number, number];
  note: string; status: Status; activated: false;
}

const REF = (sec: string, field: string, note?: string): Evidence => ({ source: `Référentiel AquaScape V1 §${sec}`, field, confidence: 'medium', note });

/** Métadonnées des espèces réellement jouables. Aucune n'est « verified » tant qu'une source originale n'a pas été consultée donnée par donnée. */
const SPECIES_META_BASE: SpeciesMeta[] = [
  { id: 'neon', taxon: 'Paracheirodon innesi', synonyms: [], status: 'provisional', evidence: [REF('11', 'taille et température', 'Le référentiel les dit validés, mais aucune source originale n’a été consultée : à vérifier donnée par donnée (Master Prompt V2 §8.6)')] },
  { id: 'cardinal', taxon: 'Paracheirodon axelrodi', synonyms: [], status: 'provisional', evidence: [REF('11', 'taille et température', 'Le référentiel les dit validés, mais aucune source originale n’a été consultée : à vérifier donnée par donnée (Master Prompt V2 §8.6)')] },
  { id: 'guppy', taxon: 'Poecilia reticulata', synonyms: [], status: 'provisional', evidence: [REF('11', 'plage thermique indicative')] },
  { id: 'cory', taxon: 'Corydoras aeneus', synonyms: ['Hoplosternum aeneum'], status: 'provisional', evidence: [REF('12', 'genre ; taxonomie des corydoradinés évolutive')] },
  { id: 'rasbora', taxon: 'Trigonostigma heteromorpha', synonyms: ['Rasbora heteromorpha'], status: 'provisional', evidence: [REF('11', 'plage thermique indicative')] },
  { id: 'ancistrus', taxon: 'Ancistrus cirrhosus', synonyms: [], status: 'provisional', evidence: [REF('12', 'genre Ancistrus spp.')] },
  { id: 'angel', taxon: 'Pterophyllum scalare', synonyms: [], status: 'provisional', evidence: [REF('12', 'plage thermique indicative')] },
  { id: 'discus', taxon: 'Symphysodon aequifasciatus', synonyms: [], status: 'provisional', evidence: [REF('12', 'genre Symphysodon spp.')] },
  { id: 'piranha', taxon: 'Pygocentrus nattereri', synonyms: [], status: 'provisional', evidence: [REF('12', 'plage thermique indicative')] },
  { id: 'oscar', taxon: 'Astronotus ocellatus', synonyms: [], status: 'provisional', evidence: [REF('12', 'plage thermique indicative')] },
  { id: 'clown', taxon: 'Amphiprion ocellaris', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'chromis', taxon: 'Chromis viridis', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'gramma', taxon: 'Gramma loreto', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'pseudo', taxon: 'Pseudochromis fridmani', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'yellowtang', taxon: 'Zebrasoma flavescens', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'bluetang', taxon: 'Paracanthurus hepatus', synonyms: [], status: 'provisional', evidence: [REF('13', 'estimation de départ')] },
  { id: 'neocaridina', taxon: 'Neocaridina davidi', synonyms: ['Neocaridina heteropoda'], status: 'provisional', evidence: [REF('12', 'invertébré ajouté le 9 déc. 2026', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'neritina', taxon: 'Neritina natalensis', synonyms: [], status: 'provisional', evidence: [REF('12', 'invertébré ajouté le 9 déc. 2026', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'paguristes', taxon: 'Paguristes cadenati', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 11 déc. 2026', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'lysmata', taxon: 'Lysmata amboinensis', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 9 déc. 2026', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'caridina', taxon: 'Caridina multidentata', synonyms: [], status: 'provisional', evidence: [REF('12', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'melanoides', taxon: 'Melanoides tuberculata', synonyms: [], status: 'provisional', evidence: [REF('12', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'alpheus', taxon: 'Alpheus sp.', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'trochus', taxon: 'Trochus sp.', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'nassarius', taxon: 'Nassarius sp.', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'mespilia', taxon: 'Mespilia globulus', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'tridacna', taxon: 'Tridacna sp.', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'entacmaea', taxon: 'Entacmaea quadricolor', synonyms: [], status: 'provisional', evidence: [REF('13', 'invertébré ajouté le 13 déc. 2026 (lot 6 de Codex)', 'Valeurs indicatives, aucune source consultée.')] },
  { id: 'cory_paleatus', taxon: 'Corydoras paleatus', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'cory_sterbai', taxon: 'Corydoras sterbai', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'otocinclus', taxon: 'Otocinclus vittatus', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'pangio', taxon: 'Pangio kuhlii', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'ramirezi', taxon: 'Mikrogeophagus ramirezi', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'apisto', taxon: 'Apistogramma cacatuoides', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'pelvicachromis', taxon: 'Pelvicachromis pulcher', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'labidochromis', taxon: 'Labidochromis caeruleus', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'multifasciatus', taxon: 'Neolamprologus multifasciatus', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'poisson_rouge', taxon: 'Carassius auratus', synonyms: [], status: 'provisional', evidence: [REF('12', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'clown_percula', taxon: 'Amphiprion percula', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'kauderni', taxon: 'Pterapogon kauderni', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'magnifica', taxon: 'Nemateleotris magnifica', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'cinctus', taxon: 'Cryptocentrus cinctus', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'blenny_fasciatus', taxon: 'Salarias fasciatus', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'mandarin', taxon: 'Synchiropus splendidus', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'halichoeres', taxon: 'Halichoeres chrysus', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'centropyge', taxon: 'Centropyge bispinosa', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'pseudocheilinus', taxon: 'Pseudocheilinus hexataenia', synonyms: [], status: 'provisional', evidence: [REF('13', 'tailles et températures du catalogue de travail (lots 4-5 de Codex, 13 déc. 2026)', 'Autres valeurs : paramètres de conception, aucune source consultée.')] },
  { id: 'faux_neon', taxon: 'Paracheirodon simulans', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'tetra_amande', taxon: 'Hyphessobrycon amandae', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'nez_rouge', taxon: 'Hemigrammus rhodostomus', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'danio', taxon: 'Danio rerio', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'neon_chinois', taxon: 'Tanichthys albonubes', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'molly', taxon: 'Poecilia sphenops', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'platy', taxon: 'Xiphophorus maculatus', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'xipho', taxon: 'Xiphophorus hellerii', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'betta', taxon: 'Betta splendens', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'gourami_miel', taxon: 'Trichogaster chuna', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
  { id: 'barbus_tetrazona', taxon: 'Puntigrus tetrazona', synonyms: [], status: 'provisional', evidence: [REF('11', 'tailles et températures du catalogue de travail (lot 3 de Codex, 13 déc. 2026)', 'Autres valeurs (pH, dGH, tolérances, comportement, reproduction, prix) : paramètres de conception, aucune source consultée.')] },
];
export const SPECIES_META: SpeciesMeta[] = [...SPECIES_META_BASE, ...SPECIES_META_E];


// ── Vérification du 9 déc. 2026 : pages Seriously Fish et FishBase réellement ouvertes et lues (confiance « high »).
// Les guides d'aquariophilie marine (confiance « low ») n'ont été vus que dans les résultats de recherche, pages non ouvertes.
// Les fiches restent « provisional » : plusieurs champs (durée de vie, régime, comportement, reproduction) n'ont pas de source.
const D = '2026-12-09';
const SF = (sp: string) => `https://www.seriouslyfish.com/species/${sp}`;
const FB = (n: string | number) => `https://www.fishbase.se/summary/${n}`;
const E = (source: string, url: string, field: string, value: string, confidence: Evidence['confidence'] = 'high', note?: string): Evidence => ({ source, url, accessed: D, field, value, confidence, note });
const CHECKS: Record<string, Evidence[]> = {
  neon: [E('Seriously Fish', SF('paracheirodon-innesi'), 'température / pH / dGH / taille', '21–25 °C · pH 4,0–7,5 · 1–12 dGH · 30 mm SL'), E('FishBase', FB(10691), 'température / pH / dH / taille', '20–26 °C · pH 5,0–7,0 · dH 1–2 · 2,5 cm SL')],
  cardinal: [E('Seriously Fish', SF('paracheirodon-axelrodi'), 'température / pH / dGH / taille', '23–29 °C · pH 3,5–7,5 · 1–12 dGH · 35 mm SL'), E('FishBase', FB(8195), 'température / pH / taille', '23–27 °C · pH 4,0–6,0 · dH 5–12 · 3,0 cm SL')],
  guppy: [E('Seriously Fish', SF('poecilia-reticulata'), 'température / pH / dGH / taille', '17–28 °C · pH 7,0–8,5 · 8–30 dGH · 60 mm SL'), E('FishBase', FB(3228), 'température / pH / dH / taille', '18–28 °C · pH 7,0–8,0 · dH 9–19 · 5,0 cm SL')],
  cory: [E('Seriously Fish', SF('corydoras-aeneus'), 'température / pH / dGH / taille', '21–27 °C · pH 6,0–8,0 · 2–15 dGH · 75 mm SL'), E('FishBase', FB('Corydoras-aeneus'), 'température / pH / taille', '25–28 °C · pH 6,0–8,0 · dH 5–19 · 7,5 cm SL')],
  rasbora: [E('Seriously Fish', SF('trigonostigma-heteromorpha'), 'température / pH / dGH / taille', '21–28 °C · pH 5,0–7,5 · 1–12 dGH · 45 mm SL'), E('FishBase', FB(10881), 'température / pH / taille', '22–25 °C · pH 5,0–7,0 · dH 5–12 · 5,0 cm TL')],
  ancistrus: [E('Seriously Fish', SF('ancistrus-cf-cirrhosus'), 'température / pH / dGH / taille', '21–26 °C · pH 5,5–7,5 · 1–15 dGH · 125 mm SL', 'medium', 'Données pour Ancistrus sp. « 3 » (ancistrus commun d’aquarium), distinct d’A. cirrhosus (9,1 cm SL selon FishBase). Taxon à reconsidérer.'), E('FishBase', FB('Ancistrus-cirrhosus'), 'taille A. cirrhosus', '9,1 cm SL', 'medium')],
  angel: [E('Seriously Fish', SF('pterophyllum-scalare'), 'température / pH / dGH / taille', '24–30 °C · pH 6,0–7,4 · 0–15 dGH · 150 mm SL'), E('FishBase', FB(4717), 'température / pH / taille', '24–30 °C · pH 6,0–8,0 · dH 5–13 · 10,5 cm TL')],
  discus: [E('Seriously Fish', SF('symphysodon-aequifasciatus'), 'température / pH / dGH / taille', '26–30 °C · pH 5,0–7,0 · 0–5 dGH · 140 mm SL'), E('FishBase', FB('Symphysodon-aequifasciatus'), 'température / pH / taille', '26–30 °C · pH 5,0–8,0 · dH 0–12 · 13,7 cm SL')],
  piranha: [E('Seriously Fish', SF('pygocentrus-nattereri'), 'température / pH / dGH / taille', '24–28 °C · pH 5,5–7,5 · 2–12 dGH · 350 mm SL'), E('FishBase', FB('Pygocentrus-nattereri'), 'température / pH / dH / taille', '23–27 °C · pH 5,5–7,5 · dH ?–20 · 50 cm SL')],
  oscar: [E('Seriously Fish', SF('astronotus-ocellatus'), 'température / pH / dGH / taille / durée de vie', '20–28 °C · pH 6,0–7,5 · 5–20 dGH · 350 mm SL · 10–20 ans'), E('FishBase', FB('Astronotus-ocellatus'), 'température / pH / taille', '22–25 °C · pH 6,0–8,0 · dH 5–19 · 45,7 cm TL')],
  clown: [E('FishBase', FB('amphiprion-ocellaris'), 'taille / durée de vie', '11,0 cm TL · a atteint 12 ans en captivité (communication personnelle citée)'), E('Guides d’aquariophilie marine (Practical Fishkeeping, etc.)', 'https://www.practicalfishkeeping.co.uk/features/common-clownfish-the-complete-care-guide-to-amphiprion-ocellaris/', 'température / densité / pH', '24–27 °C · SG 1,020–1,026 · pH 8,1–8,4', 'low')],
  chromis: [E('FishBase', 'https://www.fishbase.se/summary/Chromis_viridis.html', 'taille', '10,0 cm TL'), E('Guides d’aquariophilie (agrégés)', 'https://ornamentalfish.org/what-we-do/advice-information/care-sheets/caresheets-marine-fish/how-to-look-after-chromis-damselfish/', 'température', '22–28 °C selon les guides', 'low')],
  gramma: [E('FishBase', 'https://www.fishbase.se/summary/5281', 'taille / température', '8,0 cm TL · tropical 22–27 °C'), E('Guides d’aquariophilie (Live Aquaria, etc.)', 'https://www.aquariumsource.com/royal-gramma-basslet/', 'température / densité / durée de vie', '22–26 °C (72–78 °F) · SG 1,020–1,025 · 5–8 ans', 'low')],
  pseudo: [E('FishBase', 'https://fishbase.se/summary/SpeciesSummary.php?id=12741', 'taille', '6,3 cm TL'), E('Guides d’aquariophilie', 'https://www.tfhmagazine.com/articles/saltwater/pseudochromis-fridmani', 'température', '24–27 °C', 'low')],
  yellowtang: [E('FishBase', 'https://fishbase.se/summary/6018', 'taille / température', '20,0 cm TL · tropical 24–28 °C'), E('Guides d’aquariophilie', 'https://fishkeeper.co.uk/fish/marine/tangs/yellow-tang', 'température / densité / durée de vie', '24–28 °C · SG 1,020–1,025 · 10–20 ans en captivité', 'low', 'Durée de vie très variable selon les sources.')],
  bluetang: [E('FishBase', 'https://www.fishbase.se/summary/6017', 'taille', '31,0 cm TL'), E('Guides d’aquariophilie', 'https://www.fishkeeper.co.uk/fish/marine/tangs/regal-tang-hippo-tang-', 'température / durée de vie', '23–27 °C · 8–20 ans en captivité', 'low')],
};
for (const m of SPECIES_META) m.evidence.push(...(CHECKS[m.id] ?? []));

type Row = [id: string, taxon: string, fr: string, kind: Kind, medium: Medium, adult: [number, number] | null, temp: [number, number] | null, note: string];
const ROWS: Row[] = [
  // Eau douce communautaire (§11)
  // Fond et cichlidés (§12)
  // Marins (§13)
  // Invertébrés et macroalgues (§14)
  // Coraux, par groupe aquariophile (§15) : regroupements, pas des taxons
  ['soft_sarcophyton', 'Sarcophyton / Sinularia', 'Coraux mous (cuir)', 'coral', 'salt', null, null, 'Lumière faible à moyenne.'],
  ['soft_xenia', 'Xenia / Clavularia', 'Xenia', 'coral', 'salt', null, null, 'Colonisation.'],
  ['zoa', 'Zoanthus / Palythoa', 'Zoanthaires', 'coral', 'salt', null, null, 'Risque de palytoxine réel.'],
  ['lps_euphyllia', 'Fimbriaphyllia / Euphyllia', 'Euphyllies', 'coral', 'salt', null, null, 'LPS, distance avec les voisins.'],
  ['lps_goniopora', 'Goniopora', 'Goniopora', 'coral', 'salt', null, null, 'Besoins propres à l’espèce.'],
  ['sps_montipora', 'Montipora', 'Montipora', 'coral', 'salt', null, null, 'SPS, lumière moyenne-forte.'],
  ['sps_acropora', 'Acropora', 'Acropora', 'coral', 'salt', null, null, 'SPS, stabilité chimique exigeante.'],
  ['tubastraea', 'Tubastraea', 'Tubastraea', 'coral', 'salt', null, null, 'Non photosynthétique : nourrissage indispensable.'],
];
/** Catalogue de travail : disponible pour les données, jamais activé dans le jeu tant que la fiche n'est pas validée. */
export const CATALOGUE: CatalogueEntry[] = ROWS.map(([id, taxon, fr, kind, medium, adult, temp, note]) => ({
  id, taxon, fr, kind, medium, adultCm: adult ?? undefined, tempC: temp ?? undefined, note, status: 'provisional', activated: false,
}));

/** Contrôles de cohérence du jeu de connaissances. Retourne la liste des problèmes (vide = cohérent). */
export function validateKnowledge(): string[] {
  const bad: string[] = [];
  const ids = new Set<string>();
  for (const m of SPECIES_META) {
    if (ids.has(m.id)) bad.push(`id dupliqué : ${m.id}`); ids.add(m.id);
    const sp = SPECIES.find((s) => s.id === m.id);
    if (!sp) { bad.push(`fiche sans espèce jouable : ${m.id}`); continue; }
    if (sp.latin !== m.taxon) bad.push(`${m.id} : taxon « ${m.taxon} » ≠ espèce « ${sp.latin} »`);
    if (m.status === 'verified' && m.evidence.length === 0) bad.push(`${m.id} : verified sans preuve`);
  }
  for (const s of SPECIES) if (!ids.has(s.id)) bad.push(`espèce jouable sans fiche de connaissances : ${s.id}`);
  for (const c of CATALOGUE) {
    if (ids.has(c.id)) bad.push(`catalogue : id déjà utilisé par une espèce jouable : ${c.id}`); ids.add(c.id);
    if (PLANTS.some((p) => p.id === c.id)) bad.push(`catalogue : collision avec une plante : ${c.id}`);
    if (c.adultCm && c.adultCm[0] > c.adultCm[1]) bad.push(`${c.id} : taille inversée`);
    if (c.tempC && c.tempC[0] >= c.tempC[1]) bad.push(`${c.id} : températures inversées`);
    if (c.status === 'verified') bad.push(`${c.id} : le catalogue de travail ne peut pas être « verified »`);
    if (c.medium !== 'salt' && c.kind === 'coral') bad.push(`${c.id} : corail hors eau de mer`);
  }
  return bad;
}
