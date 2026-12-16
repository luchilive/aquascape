# AquaScape — Bilan d'avancement global

**Date : 16 décembre 2026.** Version analysée : commit `7bbac45` de `main` (identique à `proto-3d`), déployé en production sur https://aquascape-seven.vercel.app (déploiement Vercel « READY » vérifié, fichiers de modèles servis en HTTP 200). Aucun fichier du jeu n'a été modifié pour établir ce bilan ; seuls ce rapport et son PDF ont été ajoutés dans `docs/`.

> Ce que je n'ai pas fait : relire les 4 100 lignes de documentation ligne à ligne, ni rejouer chaque fonctionnalité dans le navigateur. J'ai lu en entier le Master Prompt V3.0 (44 pages) ; du Master Prompt V2.0 (28 pages) j'ai relu le sommaire, la décision 1, le mode fond d'écran, les sauvegardes, les performances et les tests prioritaires, V3 déclarant compléter V2 sans le supprimer. Pour le reste je m'appuie sur le code, les tests, les documents de suivi du dépôt (`ETAT_43_DECISIONS`, registre du plan ChatGPT du 13 déc., `ROADMAP`, `AUDIT_SIMULATION`, fiches de vérification, rapports Codex) et sur ce que j'ai moi-même vérifié durant cette session. Mes pourcentages sont des jugements d'ingénieur appuyés sur ces preuves, pas des mesures : ils portent une incertitude d'environ ± 7 points par domaine.


## Résumé en dix lignes

- **Pourcentage global pondéré : 44 % (fourchette honnête : 38 à 50 %).** C'est une moyenne qui compte à la fois ce qui existe, ce qui est prouvé et ce qui est fini ; elle n'est pas un pourcentage de « fonctions codées » (qui serait nettement plus haut, ≈ 56 %).
- En moyenne pondérée : 56 % développé, 42 % vérifié, qualité/finition de ce qui existe ≈ 51 %.
- Sur les 43 décisions et propositions du Master Prompt V3 : 1 seule est développée à 80 % ou plus, 28 le sont partiellement, 14 sont absentes ou quasi absentes (≤ 10 %).
- Le cœur de simulation (moteur, chimie, eau douce, sauvegardes, tests) est le plus solide. L'écosystème autour est large mais peu profond.
- Le catalogue graphique est riche (83 espèces avec modèle 3D, 13 coraux, décors, équipements) mais seulement validé artistiquement jusqu'au lot du 13 déc. ; le pack E (28 entrées) attend votre regard.
- Le plus gros écart avec la vision finale est scientifique : 0 fiche sur 83 est « vérifiée », presque tous les coefficients sont des paramètres de conception.
- Absents ou presque : génétique, photo/timelapse, assistant, concours, laboratoire, devis, généalogie, microscope, location, carnet naturaliste, FishSocial, application iPhone, synchronisation.
- Le jeu est jouable pour un essai, pas pour « plusieurs mois sans problème majeur » : cette durée n'a jamais été démontrée sur un vrai poste.
- Statut honnête : **alpha avancée**, pas bêta.
- Atteindre 100 % suppose des décisions de votre part (coût de synchronisation, fond d'écran natif, validations artistiques) et des mesures sur votre matériel que je ne peux pas faire seul.


## 1. Méthode de calcul

**Trois mesures par domaine**, chacune sur 100 :

- **D — développé** : part de ce que le cahier des charges (Master V2 + V3 + décisions) demande pour ce domaine qui existe réellement dans le code déployé. Une fonction décrite dans un document mais absente du jeu vaut 0 en D.
- **V — vérifié** : part de l'exigence **prouvée** par un test automatique, une observation dans le navigateur ou une mesure. V ne dépasse jamais D. Un test réussi prouve le calcul, pas le plaisir de jeu ni le réalisme.
- **Q — qualité et finition de ce qui existe** : sources, équilibrage, validation par Lucas, absence de défaut connu. Un modèle intégré mais non validé artistiquement a une Q basse. Une donnée biologique non sourcée ne monte pas Q.

**Avancement d'un domaine** : `A = 0,40 × D + 0,30 × V + 0,30 × (D × Q / 100)`. Le « développé » ne pèse que 40 % : 60 % de la note exigent preuve et finition. Un domaine entièrement codé mais ni vérifié ni fini plafonne donc à 40 %.

**Pondération entre domaines** : poids de 1 à 5 (somme 100) selon l'importance dans le Master Prompt V3. Les piliers que vous avez désignés pèsent le plus : réalisme scientifique (5), mode fond d'écran (4, « pilier majeur »), Internet fictif (4), modèles 3D (4), réalisme graphique (4), moteur/chimie/eau douce/poissons (4). Les extensions secondaires (iPhone, synchronisation, son) pèsent 1–2.

**Les cinq indicateurs** sont des moyennes pondérées de ces mêmes domaines, regroupés par nature (technique, gameplay, graphique/artistique, scientifique). Le cinquième indicateur est calculé à part : moyenne simple de (D + V) / 2 sur les 43 décisions du Master Prompt V3, ce qui donne une vérification croisée indépendante de la grille par domaine.

**Ce qui n'est pas dans le calcul** : l'effort de développement restant est estimé séparément (section 5) et n'entre pas dans les pourcentages.


## 2. Les cinq indicateurs et le global

| Indicateur | Valeur |
|---|---|
| Avancement technique global | 46 % |
| Avancement du gameplay | 41 % |
| Avancement graphique et artistique | 45 % |
| Avancement scientifique | 44 % |
| Avancement par rapport à l'intégralité du cahier des charges (43 décisions) | 30 % |
| **Pourcentage global pondéré (37 domaines)** | **44 %** |
| Même calcul sans pondération (moyenne simple des 37 domaines) | 43 % |
| Part moyenne développée (D) | 56 % |
| Part moyenne vérifiée (V) | 42 % |

Pourquoi le cinquième indicateur est bien plus bas que les autres : il compte chacune des 43 décisions à égalité, donc les douze propositions d'extension (marques, messagerie, FishSocial, microscope, location, carnet naturaliste…), pour la plupart absentes, pèsent autant que le moteur ; la grille par domaine, elle, donne plus de poids aux piliers que vous avez désignés. Les deux lectures sont vraies ; la seconde mesure la distance à la vision complète, la première la solidité du cœur du jeu.

Lecture : l'écart entre « développé » (56 %) et « avancement » (44 %) est le prix de ce qui n'est ni prouvé ni fini. C'est cet écart, pas le code manquant, qui sépare le jeu actuel d'une version terminée.


## 3. Bilan par domaine

Légende : **D** développé, **V** vérifié, **Q** qualité/finition de ce qui existe, **A** avancement (formule ci-dessus). Détail de chaque domaine en 3.2.


### 3.1 Tableau de synthèse

| Domaine | Poids | D | V | Q | A |
|---|---|---|---|---|---|
| Moteur de simulation | 4 | 80 | 62 | 65 | 66 |
| Chimie de l'eau | 4 | 78 | 66 | 68 | 67 |
| Aquariophilie d'eau douce | 4 | 72 | 55 | 60 | 58 |
| Aquariophilie marine | 3 | 55 | 38 | 45 | 41 |
| Coraux et récifal | 3 | 50 | 35 | 40 | 36 |
| Réalisme scientifique | 5 | 35 | 25 | 30 | 25 |
| Poissons et invertébrés | 4 | 80 | 45 | 55 | 59 |
| Plantes et croissance | 3 | 45 | 35 | 45 | 35 |
| Comportements des animaux | 3 | 45 | 35 | 45 | 35 |
| Alimentation | 2 | 55 | 45 | 50 | 44 |
| Reproduction et génétique | 3 | 40 | 38 | 40 | 32 |
| Maladies et traitements | 3 | 30 | 28 | 30 | 23 |
| Nuisibles et maturation | 2 | 55 | 42 | 45 | 42 |
| Équipements et maintenance | 3 | 70 | 50 | 55 | 55 |
| Automatisation | 2 | 55 | 40 | 45 | 41 |
| Économie et prix | 3 | 68 | 50 | 45 | 51 |
| Missions et progression | 2 | 65 | 50 | 45 | 50 |
| Expérience débutant | 3 | 55 | 35 | 40 | 39 |
| Animalerie | 2 | 75 | 60 | 60 | 62 |
| Internet fictif (global) | 4 | 40 | 35 | 35 | 31 |
| Encyclopédie WikiFish | 2 | 50 | 40 | 45 | 39 |
| Inventaire | 1 | 70 | 55 | 55 | 56 |
| Éditeur d'aquascaping | 3 | 30 | 25 | 35 | 23 |
| Gestion de plusieurs aquariums | 2 | 40 | 30 | 35 | 29 |
| Modèles 3D | 4 | 82 | 55 | 60 | 64 |
| Réalisme graphique | 4 | 70 | 50 | 55 | 55 |
| Animations | 2 | 65 | 45 | 55 | 50 |
| Interface utilisateur | 3 | 70 | 50 | 55 | 55 |
| Ambiance sonore | 1 | 15 | 10 | 25 | 10 |
| Mode aquarium de bureau (fond d'écran) | 4 | 55 | 25 | 40 | 36 |
| Performances et optimisation | 3 | 55 | 35 | 45 | 40 |
| Sauvegardes | 2 | 80 | 70 | 70 | 70 |
| Application compagnon iPhone | 2 | 3 | 0 | 10 | 1 |
| Synchronisation | 2 | 5 | 4 | 10 | 3 |
| Sécurité | 1 | 45 | 30 | 45 | 33 |
| Tests | 2 | 65 | 65 | 60 | 57 |
| Documentation | 1 | 80 | 70 | 65 | 69 |


### 3.2 Détail des 37 domaines


### 3.2.1 Moteur de simulation — D 80 · V 62 · Q 65 · A 66 %

- **Ce qui fonctionne :** Boucle de pas unique (`sim/step.ts`), 3 échelles de temps documentées (réel, hybride ×6, accéléré), rattrapage hors ligne déterministe, graine fixe, multi-bacs côté moteur.
- **Reste à faire :** Séparer Physiology/Behavior du moteur (référentiel §21), test « 24 h continues contre rattrapage » (C11), campagnes multi-graines systématiques.
- **Problèmes connus :** Échelle hybride encore « expérimentale » ; en mode accéléré 1 an réel = 60 ans biologiques ; fréquences d'incidents = paramètres de conception.
- **Preuves :** `long.test.ts` (52 semaines de rattrapage, 28 j à 1:1), `referentiel.test.ts`, `ECHELLES_DE_TEMPS.md`. 362 tests passent (16 déc.).


### 3.2.2 Chimie de l'eau — D 78 · V 66 · Q 68 · A 67 %

- **Ce qui fonctionne :** Cycle de l'azote, NH3/NO2/NO3, KH/pH/CO₂, O₂, salinité, Ca/Mg/alcalinité marins, évaporation, changements d'eau ; bilan d'azote conservé à 3–4 % près sur 72 h.
- **Reste à faire :** Unités à relire en dehors des coraux (C12), schéma de sources par coefficient, phosphates/silicates détaillés, bactéries en bouteille et pierres vivantes à vérifier (décision 5).
- **Problèmes connus :** Puits d'azote non conservatifs (dénitrification, algues) documentés mais non sourcés ; plusieurs constantes sont des paramètres de conception (ex. vieillissement du sol 6 000 h).
- **Preuves :** `referentiel.test.ts`, `sol_nutritif.test.ts`, `corals_nutriments.test.ts`, section « Bilan d'azote » de `ROADMAP.md`.


### 3.2.3 Aquariophilie d'eau douce — D 72 · V 55 · Q 60 · A 58 %

- **Ce qui fonctionne :** 50 espèces, 26 plantes, 5 sols, décors, CO₂, fertilisation, cyclage, nuisibles, reproduction par mode (vivipare, œufs collés, pondeurs en couple, incubation buccale).
- **Reste à faire :** Saumâtre absent, stolons/carences visibles, parcours « débutant → expert » testé de bout en bout, équilibrage des budgets (C24).
- **Problèmes connus :** Aucun bac peuplé par un joueur n'a été suivi sur plusieurs semaines réelles ; Ancistrus corrigé en jeu (C16) mais non retesté sur toutes les graines.
- **Preuves :** `long.test.ts`, `repro_modes.test.ts`, `broutage.test.ts`, `REGISTRE_PLAN_CHATGPT` (C01–C04, C16).


### 3.2.4 Aquariophilie marine — D 55 · V 38 · Q 45 · A 41 %

- **Ce qui fonctionne :** 33 espèces marines (poissons et invertébrés), sel, mélange d'eau de mer, écumeur, osmolateur, ReefLand, associations clown-anémone et gobie-crevette.
- **Reste à faire :** Microfaune, pierres vivantes réelles, dosage continu Ca/Mg, saumâtre, vérification en bac marin réel de toutes les nouvelles espèces E2–E4.
- **Problèmes connus :** Valeurs marines issues de guides et de revendeurs, pas de base scientifique ; aucun bac marin de joueur testé sur la durée ; hippocampe, chirurgien et clowns non observés nageant en bac salé.
- **Preuves :** `FICHES_E2_POISSONS_MARINS.md`, `packE.test.ts`, `partenaires.test.ts`.


### 3.2.5 Coraux et récifal — D 50 · V 35 · Q 40 · A 36 %

- **Ce qui fonctionne :** 13 espèces de corail (mous, LPS, SPS), croissance, polypes, blanchiment, perte de tissu, nutriments, bouturage, boutique ReefLand, shader dédié, 3 stades visuels.
- **Reste à faire :** Compétition spatiale, calcification chiffrée sourcée, brassage/lumière réels par espèce, anémones mobiles, microfaune, photosymbiose détaillée.
- **Problèmes connus :** Toutes les plages (lumière, courant, NO3, PO4, croissance) sont des paramètres de conception ; les 5 coraux du lot E4 n'ont pas été vus dans un vrai bac marin ; Seriatopora paraît trop grand.
- **Preuves :** `corals.test.ts`, `corals_nutriments.test.ts`, `coraux.test.ts`, en-tête de `data/corals.ts` (aveu explicite).


### 3.2.6 Réalisme scientifique — D 35 · V 25 · Q 30 · A 25 %

- **Ce qui fonctionne :** Couche de connaissances (`knowledge.ts`) avec statut/preuves/taxon, 83 fiches avec sources enregistrées, WikiFish affiche « source » vs « coefficient de simulation ».
- **Reste à faire :** Aucune fiche n'est `verified` (0/83) ; V4 (19 espèces), V5 maladies, V6 mer/coraux, V7 incidents, V8 alimentation/reproduction, V9 matériaux restent à livrer et à intégrer.
- **Problèmes connus :** La plupart des valeurs sont tirées de fiches de revendeurs (confiance faible) ; tailles SL/TL mélangées (C07) ; médicaments, incidents, vitesses de croissance = conception.
- **Preuves :** `SPECIES_META` : 83 provisoires, 0 vérifiée ; `VERIFICATION_FICHES.md` ; `FICHES_E1/E2/E3_E4`.


### 3.2.7 Poissons et invertébrés — D 80 · V 45 · Q 55 · A 59 %

- **Ce qui fonctionne :** 83 espèces jouables dont 66 poissons et 17 invertébrés, chacune avec un modèle GLB, une fiche et un comportement de base ; 120 clés de modèles (mâle/femelle/robes).
- **Reste à faire :** Validation artistique de Lucas du pack E (28 entrées), observation en bac de chaque espèce, 58 fiches V4 à reprendre, plusieurs espèces à tailles incertaines.
- **Problèmes connus :** Un modèle intégré n'est pas un modèle validé : seules les livraisons jusqu'au 13 déc. ont été validées par Lucas ; 8 formes du pack E dépassent 400 Ko en 3 LOD.
- **Preuves :** `stats` runtime : 83 espèces / 83 avec GLB ; `campagne3b.test.ts`, `packE.test.ts` (chargement et simulation).


### 3.2.8 Plantes et croissance — D 45 · V 35 · Q 45 · A 35 %

- **Ce qui fonctionne :** 26 plantes, biomasse, taille/bouture, absorption de nutriments, lumière/CO₂, modèles GLB pour une partie.
- **Reste à faire :** Stolons, racines, carences visibles, compétition pour la lumière, stades 3D de croissance, propagation, trois plantes suspendues jamais produites.
- **Problèmes connus :** La croissance visuelle (feuilles qui poussent) reste limitée ; non vérifiée sur la durée.
- **Preuves :** Décision 10 de `ETAT_43_DECISIONS.md` (« biomasse, stades 3D à vérifier »), `LISTE_MANQUANTS_3D.md`.


### 3.2.9 Comportements des animaux — D 45 · V 35 · Q 45 · A 35 %

- **Ce qui fonctionne :** Bancs, territorialité, zones, broutage, proies/prédateurs, associations, saut hors du bac, personnalité sur 3 espèces (néons d'abord).
- **Reste à faire :** Hiérarchie sociale, mémoire, relations individuelles, réaction aux vibrations/courants/nouveaux habitants, comportement nocturne spécifique, personnalité généralisée.
- **Problèmes connus :** `persona` n'existe que pour 3 espèces sur 83 ; comportements non observés sur la durée en bac peuplé.
- **Preuves :** `sim/behave.ts`, `sim/persona.ts`, `partenaires.test.ts`, REGISTRE A05.


### 3.2.10 Alimentation — D 55 · V 45 · Q 50 · A 44 %

- **Ce qui fonctionne :** 6 aliments, distributeurs, particules visibles en 3D, compétition, broutage, nourrissage manuel/auto.
- **Reste à faire :** Emplacement et vitesse d'immersion, péremption, digestion/réserves, nutrition individuelle, carences, pipette, composition (énergie/protéines/lipides).
- **Problèmes connus :** Champ `nut` = coefficient relatif non sourcé ; Ancistrus reste sensible à la graine.
- **Preuves :** `nourrir.test.ts`, `broutage.test.ts`, C16/C17 du registre.


### 3.2.11 Reproduction et génétique — D 40 · V 38 · Q 40 · A 32 %

- **Ce qui fonctionne :** 51 espèces avec reproduction implémentée ; modes vivipare, œufs collés, couple/garde, incubation buccale, portage (crevettes), éclosion, vente des nés.
- **Reste à faire :** Génétique entière : hérédité, lignées, variations de couleur transmises, consanguinité, sélection ; larves ; nourriture des alevins ; nids.
- **Problèmes connus :** Aucune génétique (0 %) ; reproduction ≈ 70 % ; 32 espèces sans reproduction.
- **Preuves :** `repro_modes.test.ts`, `SPECIES.repro`, REGISTRE C01–C04, A04, A06.


### 3.2.12 Maladies et traitements — D 30 · V 28 · Q 30 · A 23 %

- **Ce qui fonctionne :** Points blancs, cryptocaryon, infection bactérienne, velours (partiel), 2 produits à toxicité par substance, quarantaine, provenance sanitaire.
- **Reste à faire :** Bibliothèque complète (oodiniose, mycoses, vers, carences, blessures), diagnostic par symptômes, 2e génération de traitements, sources V5.
- **Problèmes connus :** Coefficients médicaments non sourcés ; 2 produits seulement.
- **Preuves :** `meds.test.ts`, `RECHERCHES_MEDICAMENTS.md`, décision 11.


### 3.2.13 Nuisibles et maturation — D 55 · V 42 · Q 45 · A 42 %

- **Ce qui fonctionne :** Algues vertes/diatomées/cyanobactéries, escargots, Aiptasia, cycle de maturation, suivi des tests.
- **Reste à faire :** Planaires, vers, organismes surprises à l'achat, algues spatialisées, suivi de maturation dédié.
- **Problèmes connus :** Cyanobactéries rendues moins sévères par un choix de conception (10 % de résidu) non vérifié en partie longue.
- **Preuves :** `aiptasia.test.ts`, `cyano.test.ts`, `ETAT_43` § Décisions prises.


### 3.2.14 Équipements et maintenance — D 70 · V 50 · Q 55 · A 55 %

- **Ce qui fonctionne :** 31 équipements, usure, pannes, SAV/garantie/pièces, entretien (siphon, vitres, filtres), modèles 3D branchés pour la plupart.
- **Reste à faire :** Câbles et tuyaux, colmatage/perte de débit détaillés, carnet de maintenance, plomberie, filtres du meuble sans modèle 3D, kits D3/D5 non branchés.
- **Problèmes connus :** Orientation du modèle de pompe incohérente avec l'angle de courant 2D ; appareils rangés dans le meuble invisibles.
- **Preuves :** `equip3d.ts`, `service.ts`, décision 40, tests `ato60`, `bulleur`.


### 3.2.15 Automatisation — D 55 · V 40 · Q 45 · A 41 %

- **Ce qui fonctionne :** Osmolateur (2 modèles), distributeurs, minuteries lumière, sondes, entretien automatique (moteur).
- **Reste à faire :** Pompes doseuses, changements d'eau automatiques, contrôleurs, batteries/onduleur, détecteurs de fuite, redondance, programmation fine.
- **Problèmes connus :** Aucun équipement de secours au catalogue (confirmé dans le panneau Vacances).
- **Preuves :** `ato60.test.ts`, panneau Vacances, décision 7.


### 3.2.16 Économie et prix — D 68 · V 50 · Q 45 · A 51 %

- **Ce qui fonctionne :** Capital et budgets, 4 fournisseurs et une place de vente, stocks, promotions, ruptures, port/express, commandes différées, revente, réputation, électricité, sel corrigé.
- **Reste à faire :** Équilibrage réel des budgets 1 200–10 000 € (C24), eau/factures détaillées, négociation, revenus réguliers.
- **Problèmes connus :** Prix « inspirés » des référentiels mais économie non simulée de bout en bout.
- **Preuves :** `commerce.test.ts`, `reputation.test.ts`, REGISTRE C21/C24.


### 3.2.17 Missions et progression — D 65 · V 50 · Q 45 · A 50 %

- **Ce qui fonctionne :** Missions de lancement, quotidiennes/hebdo/mensuelles, séries, objectifs avec XP, 9 leçons validées par des actions réelles.
- **Reste à faire :** Tutoriels, carnet de compétences, distinctions, missions marines/fertilisation, défis.
- **Problèmes connus :** Récompenses (15/60/180 €) non équilibrées ; une récompense gratuite sur bac vide a dû être corrigée.
- **Preuves :** `lessons.test.ts`, `quetes.ts`, REGISTRE C24.


### 3.2.18 Expérience débutant — D 55 · V 35 · Q 40 · A 39 %

- **Ce qui fonctionne :** Départ sans bac avec capital, guide en 11 étapes non bloquant, leçons, messages d'erreur du moteur, choix assistance/budget.
- **Reste à faire :** Conseiller aquariophile (assistant), tutoriels guidés, test avec un vrai débutant, accessibilité (A31), mobile.
- **Problèmes connus :** Jamais testé par un débutant réel ; beaucoup d'interface technique (11 panneaux) ; mobile « reporté ».
- **Preuves :** `guide.test.ts`, `newgame.test.ts`, `Mobile : reporté (10 déc.)`.


### 3.2.19 Animalerie — D 75 · V 60 · Q 60 · A 62 %

- **Ce qui fonctionne :** Catalogue commun, stocks, arrivages, promos, panier, frais de port, livraison temps réel y compris hors ligne, provenance sanitaire, acclimatation.
- **Reste à faire :** Matériel d'occasion avec défauts cachés, négociation, marques fictives, location.
- **Problèmes connus :** Boutique intégrée plus simple que les sites Internet ; équilibre non mesuré.
- **Preuves :** `commerce.test.ts`, `src/sim/commerce.ts`.


### 3.2.20 Internet fictif (global) — D 40 · V 35 · Q 35 · A 31 %

- **Ce qui fonctionne :** Navigateur interne avec 12 sites enregistrés dont 6 ouverts ; services centraux partagés (une seule économie et un seul inventaire).
- **Reste à faire :** Onglets, favoris, historique, moteur de recherche, messagerie, comptes clients, identités graphiques réellement distinctes par site, 6 sites à construire.
- **Problèmes connus :** Les sites ouverts utilisent presque le même moteur de rendu (`land()`), seule la couleur change : écart avec « sites développés par des entreprises différentes ».
- **Preuves :** `proto/internet.ts` (registre `SITES`, 6 ouverts / 6 `prevu`).


### 3.2.21 Encyclopédie WikiFish — D 50 · V 40 · Q 45 · A 39 %

- **Ce qui fonctionne :** Fiches d'espèces avec fiabilité (source / coefficient), tailles, eau, comportement ; liée au jeu.
- **Reste à faire :** Plantes, algues, maladies, matériaux, équipements, chimie, guides, comparateurs, filtres, liens entre fiches, microfaune, biotopes.
- **Problèmes connus :** Fiches presque toutes « provisoires » ; seule la partie espèces est complète.
- **Preuves :** `internet.ts` fonction `wiki()`, `SPECIES_META`.


### 3.2.22 Inventaire — D 70 · V 55 · Q 55 · A 56 %

- **Ce qui fonctionne :** Inventaire commun, dépôt des commandes, installation sans second paiement, transferts entre bacs côté moteur.
- **Reste à faire :** Usure/état par objet partout, tri/filtres, revente de matériel par l'interface 3D.
- **Problèmes connus :** Panneau 3D non revu en détail (revue d'écran du 12 déc.).
- **Preuves :** `game.ts`, `commerce.ts`, revue d'écrans (ETAT_43).


### 3.2.23 Éditeur d'aquascaping — D 30 · V 25 · Q 35 · A 23 %

- **Ce qui fonctionne :** Déplacer, retourner, retirer ; Maj+glisser et appui long ; pente et épaisseur du sol ; recalage sur le fond ; les coraux suivent leur roche.
- **Reste à faire :** Rotation sur axes, inclinaison, empilement stable, sculpture, duplication, annulation/rétablissement, sélection multiple, collisions/gravité, compositions sauvegardables.
- **Problèmes connus :** Pas d'annulation ; aucun contrôle de stabilité des structures.
- **Preuves :** REGISTRE A20, décision 13 de `ETAT_43`.


### 3.2.24 Gestion de plusieurs aquariums — D 40 · V 30 · Q 35 · A 29 %

- **Ce qui fonctionne :** Moteur multi-bacs, transferts d'organismes, achat de bac ; transfert d'un poisson porteur d'agent testé.
- **Reste à faire :** Interface 3D multi-bacs (aujourd'hui mono-bac), tableau de bord général, alertes par bac, rotation de caméra entre bacs.
- **Problèmes connus :** Proto 3D mono-bac (REGISTRE A22).
- **Preuves :** `transfer.test.ts`, `tanks.ts` (version pixel).


### 3.2.25 Modèles 3D — D 82 · V 55 · Q 60 · A 64 %

- **Ce qui fonctionne :** 83 espèces animales, 13 coraux, plantes, roches et bois (3 formes), 5 sols, équipements, fonds 3D, ≈ 588 Mo de modèles ; tous chargent sans erreur console dans les essais.
- **Reste à faire :** Revue artistique du pack E et des 13 coraux, retouches demandées à Codex (membranes, dents, couleurs pâles), œufs sous l'abdomen, câbles/tuyaux, plantes suspendues.
- **Problèmes connus :** Qualité artistique non validée pour le pack E ; 16 textures HD de test non intégrées ; poids total élevé.
- **Preuves :** `public/models/*/manifest.json`, `campagne3b.test.ts`, `contracts.test.ts`, `REGISTRE_ASSETS_CAMPAGNE_3.json`.


### 3.2.26 Réalisme graphique — D 70 · V 50 · Q 55 · A 55 %

- **Ce qui fonctionne :** Eau, caustiques, ombres, brume, jour/nuit, variations par individu, profils de rendu (Éco → Ultra 4K), fonds 3D en option, post-traitement.
- **Reste à faire :** Mesures GPU réelles, rendu de près de tous les sols/rampes, lisibilité de nuit, bacs > 240 cm, comparaison avec la vision « cinématographique ».
- **Problèmes connus :** Jugement uniquement sur le poste de Lucas et le navigateur intégré ; jamais mesuré en 4K réel.
- **Preuves :** `shading.ts`, `world.ts`, `post.ts`, `PROTOCOLE_PERFORMANCE.md`.


### 3.2.27 Animations — D 65 · V 45 · Q 55 · A 50 %

- **Ce qui fonctionne :** Squelettes (19 os) et clips par espèce, nage, nageoires, crevettes/escargots/crabe/bernard (échange de coquille vérifié en bac), polypes de corail par shader, plantes animées.
- **Reste à faire :** Nage propre à chaque espèce évaluée, hippocampe vertical, ouverture de bouche à la prise de nourriture, œufs, animations d'interaction.
- **Problèmes connus :** Beaucoup de clips existent sans avoir été regardés en bac ; inclinaison de l'hippocampe non testée.
- **Preuves :** `glbfish.ts`, `vie3d.ts`, `contracts.ts` (clips obligatoires), `INVERT_CLIPS`.


### 3.2.28 Interface utilisateur — D 70 · V 50 · Q 55 · A 55 %

- **Ce qui fonctionne :** Direction B « poste de commande » validée par Lucas, 11 panneaux, menu Vue, journal, raccourcis, Échap, panneau d'info.
- **Reste à faire :** Revue détaillée de l'Atelier/Entretien/Vacances/Réglages, écran d'accueil, contenus longs, très grands écrans, mobile/tactile, accessibilité.
- **Problèmes connus :** Aucun test d'interface automatisé ; mobile reporté ; cohérence avec « Rivière + Atelier » du Master Prompt V3 non tranchée.
- **Preuves :** `Revue des écrans (12 déc.)`, `Mobile : reporté (10 déc.)`.


### 3.2.29 Ambiance sonore — D 15 · V 10 · Q 25 · A 10 %

- **Ce qui fonctionne :** Bruit d'eau, souffle de filtre, bulles, éclaboussures synthétisés ; un volume maître et un interrupteur.
- **Reste à faire :** Catégories réglables indépendamment, brassage, ruissellement, vibrations d'équipements, interventions, nourriture, silence total de fond d'écran vérifié.
- **Problèmes connus :** 66 lignes de code ; sons jamais jugés ; un seul curseur de volume.
- **Preuves :** `src/audio/ambience.ts` (66 lignes).


### 3.2.30 Mode aquarium de bureau (fond d'écran) — D 55 · V 25 · Q 40 · A 36 %

- **Ce qui fonctionne :** Affichage « Fond d'écran » (interface masquée, plein écran, caméra ciné, lumière suivant l'heure, horloge discrète), caméras fixe/libre/ciné, second écran par BroadcastChannel, profils 30/60/Ultra, mode Éco.
- **Reste à faire :** Trois modes distincts (partie / autonome / créatif) avec sauvegarde indépendante, protection OLED, programmation horaire, rotation de bacs, mesure 4K et 24 h, mode sans bouton au repos validé, intégration native derrière les icônes.
- **Problèmes connus :** Jamais mesuré 24 h ni en 4K réel ; second écran = seulement le même navigateur ; l'intégration native est impossible avec le web seul (à décider).
- **Preuves :** `main.ts` (groupes Caméra/Affichage), `screen2.ts`, `soak.ts` (outil écrit, jamais exécuté sur le PC final).


### 3.2.31 Performances et optimisation — D 55 · V 35 · Q 45 · A 40 %

- **Ce qui fonctionne :** LOD 0/1/2, profils de rendu, diagnostic FPS/mémoire, mesures : 155 poissons à 60 i/s, 366 à 46 i/s sur un poste ; chargement par espèce présente ; service worker.
- **Reste à faire :** Profilage 4K et 24 h sur le PC final (Lucas), mémoire par scène (C27), appareils modestes, mobile.
- **Problèmes connus :** Un seul poste, petite fenêtre, GPU non mesuré ; dossier de production ≈ 600 Mo ; aucune promesse de performance tenable à ce stade.
- **Preuves :** `PROTOCOLE_PERFORMANCE.md`, section « Performance GLB (10 déc.) ».


### 3.2.32 Sauvegardes — D 80 · V 70 · Q 70 · A 70 %

- **Ce qui fonctionne :** Sauvegarde auto, copies de secours, export/import enveloppé avec somme de contrôle, migrations par révision, détection de conflit entre fenêtres, jamais d'écrasement avant validation.
- **Reste à faire :** Stockage asynchrone (IndexedDB), test deux onglets + double clic (C26), migration d'anciennes sauvegardes réelles, photos/journal dans la sauvegarde.
- **Problèmes connus :** `localStorage` n'est pas une sauvegarde externe garantie (Master V2 §10) ; aucune sauvegarde hors du navigateur.
- **Preuves :** `store.test.ts`, `store.nouvelle.test.ts`, `transfer.test.ts`.


### 3.2.33 Application compagnon iPhone — D 3 · V 0 · Q 10 · A 1 %

- **Ce qui fonctionne :** Rien d'utilisable : un code de transfert manuel existe ; une maquette mobile a été demandée à ChatGPT.
- **Reste à faire :** Application ou PWA mobile, consultation, nourrissage, alertes, achats, notifications, tests PC/iPhone.
- **Problèmes connus :** Mobile explicitement reporté ; notifications push impossibles sans infrastructure serveur (à décider).
- **Preuves :** `SYNC_STUDY.md`, `MESSAGE_CHATGPT_MAQUETTE_MOBILE.md`.


### 3.2.34 Synchronisation — D 5 · V 4 · Q 10 · A 3 %

- **Ce qui fonctionne :** Étude écrite (4 options, modèle de données) ; aucun service créé ; autorité unique pour le second écran local.
- **Reste à faire :** Choix d'une option par Lucas (coût), stockage asynchrone, journal d'actions avec identifiants, authentification, résolution de conflits entre appareils.
- **Problèmes connus :** Dépend d'une décision de coût (option B) ; sans elle, seule la synchro manuelle reste possible.
- **Preuves :** `SYNC_STUDY.md`, `screen2.ts`.


### 3.2.35 Sécurité — D 45 · V 30 · Q 45 · A 33 %

- **Ce qui fonctionne :** Aucun secret dans le dépôt, aucune API payante, imports validés et refusés si altérés, aucune donnée envoyée à un tiers.
- **Reste à faire :** Confidentialité du dépôt GitHub à vérifier (Master V2 §10), authentification (si synchro), revue de dépendances, en-têtes de sécurité, politique de données.
- **Problèmes connus :** Surface réduite parce que tout est local ; non auditée formellement.
- **Preuves :** `store.ts`, `vercel.json`, règles du Master V3 §60.


### 3.2.36 Tests — D 65 · V 65 · Q 60 · A 57 %

- **Ce qui fonctionne :** 64 fichiers, 362 tests passent : sim, sauvegardes, données, modèles, contrats, chimie, reproduction, corail, invertébrés ; build et type-check stricts.
- **Reste à faire :** Tests d'interface, campagnes multi-graines, test 24 h réel, tests PC/iPhone/PWA/hors ligne, mise à jour du service worker, tests de performance.
- **Problèmes connus :** Un test réussi ne prouve pas la qualité du gameplay ; un test (cyano) a déjà dépendu de l'heure réelle avant d'être figé.
- **Preuves :** `npx vitest run` : 362/362 (16 déc.) ; `npm run build`.


### 3.2.37 Documentation — D 80 · V 70 · Q 65 · A 69 %

- **Ce qui fonctionne :** ≈ 4 100 lignes de docs, état des 43 décisions, registre du plan ChatGPT, audit simulation, fiches sourcées, messages à Codex, échelles de temps.
- **Reste à faire :** Mise à jour de `ETAT_43` (dernière révision détaillée 13 déc.), doc unique de référence, manuel joueur, documentation d'architecture à jour.
- **Problèmes connus :** Docs dispersées ; certaines lignes datées (le registre ChatGPT date du 13 déc.).
- **Preuves :** `docs/` (plus de 40 fichiers).


### 3.3 Internet fictif : détail par site

Le navigateur interne n'a ni onglets, ni favoris, ni historique, ni moteur de recherche, ni messagerie, ni comptes clients (exigences V3 §35). Les six sites ouverts partagent le même squelette de rendu avec une teinte propre : l'exigence « identités graphiques distinctes » n'est pas atteinte. Les six autres sont des pages d'attente honnêtes.

| Site | D | V | Q | A | Contenu et manques |
|---|---|---|---|---|---|
| WikiFish | 55 | 40 | 45 | 41 | Fiches d'espèces, fiabilité, tailles, eau. Manque plantes, maladies, matériaux, chimie, recherche, comparateurs. |
| FishLand | 75 | 60 | 60 | 62 | Catalogue complet, panier, port/express, commandes, livraison hors ligne, provenance sanitaire. Manque suivi détaillé, comptes clients. |
| LeBonFish | 55 | 45 | 45 | 43 | Occasion, annonces, note de vendeur. Manque messagerie, négociation, photos, dons, aquariums abandonnés. |
| ReefLand | 70 | 55 | 55 | 56 | Catalogue marin et coraux avec boutures, même service central. Manque dosage, microfaune. |
| PlantFish | 70 | 55 | 55 | 56 | Plantes, décor, éclairage/CO₂, engrais, sols, prix et délais propres. Manque mousses, outils. |
| FishMarket | 55 | 45 | 45 | 43 | Vente des alevins nés dans le bac et des boutures. Manque enchères, bourses, valeur par variété/rareté. |
| FishForum | 0 | 0 | 0 | 0 | Page d'attente honnête. |
| FishLab | 0 | 0 | 0 | 0 | Page d'attente honnête. |
| FishDesign | 0 | 0 | 0 | 0 | Page d'attente honnête. |
| FishNews | 0 | 0 | 0 | 0 | Page d'attente honnête. |
| FishSocial | 0 | 0 | 0 | 0 | Page d'attente honnête. |
| AquaConnect | 0 | 0 | 0 | 0 | Page d'attente honnête (le réglage des appareils existe ailleurs, dans l'Atelier). |

Moyenne des 12 sites : A ≈ 25 % (la ligne « Internet fictif (global) » du tableau 3.1 la pondère avec le navigateur lui-même et les services centraux, qui sont plus avancés que les sites).


## 4. Le jeu est-il terminé ?


### Réponses directes

- **Jouable de manière satisfaisante ?** Pour une session de découverte, oui. Pour une expérience complète telle que décrite dans le Master Prompt, non : manquent l'assistant, la photo, les concours, la génétique, plusieurs sites, le multi-bacs 3D et le suivi des progrès pédagogiques.
- **Alpha, bêta ou finale ?** **Alpha avancée.** Une bêta exigerait que les fonctions soient toutes présentes et que le travail porte sur la correction ; ici 14 des 43 décisions du cahier des charges sont absentes ou quasi absentes.
- **Plusieurs mois sans problème majeur ?** **Non démontré.** Preuves existantes : 52 semaines simulées en test automatique, 28 jours réels à l'échelle 1:1 sur le bac de démonstration, absence de 15 jours testée. Preuves absentes : aucun test de 24 h ni de plusieurs semaines sur votre PC, aucun bac de joueur observé longtemps, mortalité de vieillesse en mode accéléré (1 an = 60 ans biologiques).
- **Suffisamment réaliste scientifiquement ?** **Non, pas encore.** Les bilans de matière sont cohérents et testés, mais 0 fiche d'espèce sur 83 est vérifiée et presque tous les coefficients biologiques, médicaux et récifaux sont des paramètres de conception. C'est honnêtement étiqueté dans le jeu, mais cela ne vaut pas validation.
- **Le mode fond d'écran correspond-il à la vision ?** **Partiellement.** Existent : interface masquée, plein écran, caméra cinématique, lumière suivant l'heure, horloge discrète, second écran local, profils de performance. Manquent : les trois modes distincts avec sauvegardes indépendantes, la protection OLED, la programmation horaire, la mesure 4K/24 h, et l'intégration derrière les icônes (impossible avec le web seul sans composant natif, à décider).


### Fonctionnalités superficielles ou incomplètes

- Personnalité des animaux : 3 espèces sur 83.
- Éditeur d'aquascaping : déplacer/retourner/retirer seulement, pas d'annulation ni de rotation.
- Ambiance sonore : 4 sons synthétisés, un seul volume.
- Internet : 6 sites sur 12, tous sur le même squelette ; pas de messagerie ni de recherche.
- Maladies : 4 maladies, 2 produits.
- Génétique : inexistante ; reproduction sans hérédité.
- Plantes : biomasse sans croissance visuelle détaillée.
- Multi-aquariums : moteur prêt, interface 3D mono-bac.
- Assistant : conseils statiques uniquement.
- Application iPhone et synchronisation : rien d'utilisable.


### Comptage des travaux restants

Comptage à partir des 43 décisions (statuts de la section 3) et du registre du plan ChatGPT du 13 déc. (29 corrections C, 27 améliorations A). Les nombres sont des ordres de grandeur : certaines lignes regroupent plusieurs tâches.

| Catégorie | Nombre | Détail |
|---|---|---|
| Fonctionnalités à développer (absentes, ≤ 10 %) | 14 | 21, 24, 25, 26, 28, 30, 32, 33, 34, 36, 38, 39, 41, 43 (numéros de décision) |
| Fonctionnalités à compléter (partielles, 11–79 %) | 28 | voir 3.1 et le tableau 43 décisions |
| Corrections ouvertes du registre C (à faire, partielles, à vérifier) | 15 | 6 à faire, 3 partielles, 6 à vérifier (état du 13 déc.) |
| Corrections nécessitant une décision de Lucas | 2 | C05 nom du corydoras, C22 volumes (+ C07, C08 déjà signalés) |
| Améliorations A absentes ou partielles | 24 | 5 absentes, 19 partielles ; 3 autres à vérifier |
| Éléments développés mais non vérifiés (D − V ≥ 15 points) | 7 | décisions : 1, 3, 6, 12, 20, 29, 40 |
| Validations artistiques/scientifiques par Lucas ou sources | ≥ 4 blocs | pack E (28 entrées), 13 coraux, 83 fiches « provisoires », tout rendu marin en bac |


## 5. Effort restant (estimation)

> Estimation à gros intervalle : le projet a avancé à un rythme inhabituel (274 commits en 9 jours, du 8 au 16 déc.), mais les travaux restants dépendent davantage de validations, de mesures sur votre matériel et de livraisons Codex/ChatGPT que de saisie de code. Ne comptez pas qu'ils aillent aussi vite.

| Palier | Travail d'implémentation restant (ordre de grandeur) | Dépendances humaines |
|---|---|---|
| Jusqu'à 75 % | ≈ 15 à 25 sessions de travail de Claude Code (stabilisation scientifique, assistant, éditeur, son, Internet minimal complété) | Validation artistique par Lucas, livraisons V4–V6 de ChatGPT |
| Jusqu'à 85 % | + 20 à 30 sessions (génétique, maladies, plantes/coraux approfondis, multi-bacs 3D, photo, laboratoire) | Arbitrages C05/C07/C08/C22, retouches Codex |
| Jusqu'à 90 % | + 15 à 25 sessions (6 sites restants, messagerie, équilibrage économique, mobile/tactile) | Mesures sur PC réel, tests avec un débutant |
| Jusqu'à 95 % | + 10 à 20 sessions (finition, performances, 24 h, accessibilité, documentation) | Profilage long, décisions de coût (synchronisation) |
| 100 % | Non planifiable honnêtement : dépend de décisions encore ouvertes (service de synchronisation payant ou non, fond d'écran natif, iPhone) | Lucas : coût et périmètre |

Ces estimations supposent un rythme de travail comparable à celui des 9 derniers jours et que Codex continue de livrer des modèles. Elles ne comprennent pas le temps de vos validations.


## 6. Feuille de route vers 75, 85, 90, 95 et 100 %

**Définition d'un palier** : le global pondéré atteint la valeur indiquée si tous les domaines « indispensables » ont au moins le niveau A du palier, les « importants » un niveau intermédiaire et les « facultatifs » un niveau minimal. Les valeurs ci-dessous sont le résultat du même calcul que la section 2, avec ces planchers.

| Palier | Indispensables ≥ | Importants ≥ | Facultatifs ≥ | Global obtenu |
|---|---|---|---|---|
| Aujourd'hui | — | — | — | 44 % |
| 75 % | 80 | 65 | — | 76 % |
| 85 % | 88 | 78 | 40 | 85 % |
| 90 % | 92 | 88 | 60 | 90 % |
| 95 % | 96 | 94 | 80 | 95 % |
| 100 % | 100 | 100 | 100 | 100 % |

Tiers : **indispensables** = moteur, chimie, eau douce/mer, coraux, réalisme scientifique, poissons/invertébrés, plantes, comportements, alimentation, reproduction, maladies, nuisibles, équipements, économie, missions, débutant, animalerie, Internet, WikiFish, modèles 3D, réalisme graphique, animations, interface, fond d'écran, performances, sauvegardes, sécurité, tests, documentation. **Importants** = automatisation, inventaire, éditeur, multi-bacs, son. **Facultatifs** = iPhone, synchronisation (secondaires dans le Master V3).


### Palier 75 % — Rendre le cœur crédible et finir ce qui est déjà là

- Faire valider par Lucas le pack E et les 13 coraux en bac réel (observation, pas seulement chargement).
- Intégrer les livraisons de recherche V4 (19 espèces) et V5 (maladies) ; passer les fiches ayant 2 sources concordantes à `verified`.
- Résoudre C05, C07, C08, C22 (décisions de Lucas) ; clore C11, C12, C13, C15, C18–C20 par tests.
- Observer sur le PC de Lucas : 24 h de fond d'écran (outil `soak.ts`), 4K, double écran ; consigner les mesures.
- Assistant aquariophile v1 (règles + état réel connu du joueur), carnet de compétences minimal, son par catégories.
- Éditeur : annulation/rétablissement, rotation, sélection multiple.

**Responsables :** Lucas (validations, mesures, arbitrages) ; Claude Code (intégration, tests) ; ChatGPT (V4/V5). **Preuves pour valider le palier :** Captures et notes signées par Lucas ; fiches `verified` avec sources ; rapport de profilage 24 h ; tests verts.


### Palier 85 % — Approfondir le vivant et ouvrir la boucle économique complète

- Génétique et hérédité (couleurs, lignées), larves et alevins, nids.
- Bibliothèque de maladies complète, diagnostics, quarantaine guidée, substances sourcées (V5).
- Plantes : stolons, carences, croissance visible ; coraux : compétition, calcification sourcée (V6).
- Multi-bacs en 3D (tableau de bord général, alertes par bac).
- Mode photo, album, timelapse ; laboratoire expérimental isolé de la partie.
- Équilibrage des budgets par simulation de parcours (C24).

**Responsables :** Claude Code ; Codex (retouches et nouveaux modèles) ; ChatGPT (V6–V8). **Preuves pour valider le palier :** Tests de parcours multi-graines ; sources par coefficient ; démonstration d'un cycle reproduction → vente.


### Palier 90 % — Complétude fonctionnelle de l'univers fictif

- Les 6 sites restants (FishForum, FishLab, FishDesign, FishNews, FishSocial, AquaConnect) avec identités graphiques propres.
- Navigateur : onglets, favoris, historique, recherche ; messagerie et facturation.
- Mobile/tactile utilisable ; accessibilité ; équipements de secours (onduleur, détecteurs de fuite).
- Marques fictives, occasion avancée, sauvetage d'aquariums, organismes surpris.

**Responsables :** Claude Code ; Lucas (direction artistique des sites). **Preuves pour valider le palier :** Chaque site relié aux services centraux, sans seconde économie ; test avec un débutant réel.


### Palier 95 % — Finition et fiabilité longue durée

- Profilage prolongé (24 h, plusieurs jours), mémoire, appareils modestes ; ajustement LOD.
- Mode fond d'écran complet (3 modes, OLED, programmation) ; décision sur l'intégration native.
- Audit de sécurité, confidentialité du dépôt, politique de données.
- Revue artistique globale, cohérence de l'interface, manuel du joueur.

**Responsables :** Lucas (matériel, validations) ; Claude Code. **Preuves pour valider le palier :** Rapports de mesure sur machines réelles ; aucune régression sur 2 semaines d'usage réel.


### Palier 100 % — Condition de fin

- Tout le cahier des charges V2+V3 soit livré, soit explicitement retiré par Lucas.
- Synchronisation et iPhone : option choisie par Lucas (avec son coût) puis réalisée et testée PC/iPhone, ou retirée du périmètre.
- Toutes les fiches vérifiées ou assumées « paramètre de conception » à l'écran.
- Validation finale par Lucas.

**Responsables :** Lucas (décisionnaire final). **Preuves pour valider le palier :** Décisions écrites ; tests PC/iPhone/PWA/hors ligne ; aucune fonction « présente en doc, absente du jeu ».

**Indispensable ou facultatif ?** Sont facultatifs au sens du Master V3 : iPhone et synchronisation (secondaires), FishSocial, location, microscope, carnet naturaliste, sauvetage, concours (« entièrement fictifs et facultatifs »), marques fictives. Les trois premiers paliers n'en dépendent pas.

**Dépendances principales :** la validation scientifique conditionne les fiches, qui conditionnent WikiFish, l'assistant et l'équilibrage économique ; les modèles Codex conditionnent la croissance visible des plantes et des coraux ; la synchronisation dépend d'une décision de coût ; la mesure de performance dépend de votre PC.


## 7. Les 43 décisions et propositions du Master Prompt V3

Chaque ligne : D = développé, V = vérifié (sur 100). Moyenne (D + V)/2 = **30 %** ; D moyen 34 %, V moyen 27 %.

| N° | Sujet | D | V | Statut (vocabulaire du Master V3 §59) |
|---|---|---|---|---|
| 1 | Commencement de partie | 80 | 60 | Développé mais non vérifié |
| 2 | Progression pédagogique | 45 | 40 | Partiellement développé |
| 3 | Temps hybride et absences | 75 | 55 | Développé mais non vérifié |
| 4 | Alimentation réaliste | 55 | 45 | Partiellement développé |
| 5 | Préparation et cyclage | 65 | 55 | Partiellement développé |
| 6 | Animalerie et économie | 70 | 55 | Développé mais non vérifié |
| 7 | Maintenance et automatisation | 62 | 48 | Partiellement développé |
| 8 | Comportements individuels | 40 | 32 | Partiellement développé |
| 9 | Reproduction et génétique | 40 | 38 | Partiellement développé |
| 10 | Croissance végétale | 45 | 35 | Partiellement développé |
| 11 | Maladies et traitements | 30 | 28 | Partiellement développé |
| 12 | Marin et récifal | 52 | 36 | Partiellement développé |
| 13 | Aquascaping libre | 30 | 25 | Partiellement développé |
| 14 | Courants | 45 | 40 | Partiellement développé |
| 15 | Événements et imprévus | 55 | 45 | Partiellement développé |
| 16 | Plusieurs aquariums | 40 | 30 | Partiellement développé |
| 17 | Journal du bac | 75 | 65 | Partiellement développé |
| 18 | Assistant aquariophile | 20 | 15 | Partiellement développé |
| 19 | Ambiance sonore | 15 | 10 | Partiellement développé |
| 20 | Mode vacances | 70 | 55 | Développé mais non vérifié |
| 21 | Photo, vidéo, timelapse | 2 | 0 | Absent |
| 22 | Marché de l'occasion | 55 | 45 | Partiellement développé |
| 23 | Bourse aquariophile | 40 | 35 | Partiellement développé |
| 24 | Concours et biotopes | 0 | 0 | Absent |
| 25 | Laboratoire expérimental | 0 | 0 | Absent |
| 26 | Conception prévisionnelle et devis | 10 | 8 | Absent |
| 27 | Personnalisation | 45 | 35 | Partiellement développé |
| 28 | Application compagnon iPhone | 3 | 0 | Absent |
| 29 | Mode fond d'écran | 55 | 25 | Partiellement développé |
| 30 | Généalogie et carnet de vie | 0 | 0 | Absent |
| 31 | Internet intégré | 40 | 35 | Partiellement développé |
| 32 | Marques fictives | 5 | 3 | Absent |
| 33 | Messagerie et facturation | 5 | 3 | Absent |
| 34 | Sauvetage d'aquariums | 0 | 0 | Absent |
| 35 | Organismes surpris | 25 | 20 | Partiellement développé |
| 36 | FishSocial | 0 | 0 | Absent |
| 37 | Activités professionnelles | 30 | 25 | Partiellement développé |
| 38 | Microscope et laboratoire | 0 | 0 | Absent |
| 39 | AquaConnect | 5 | 3 | Absent |
| 40 | Garanties, SAV, pièces | 75 | 60 | Développé mais non vérifié |
| 41 | Location de matériel | 0 | 0 | Absent |
| 42 | Réputation des vendeurs | 60 | 50 | Partiellement développé |
| 43 | Carnet naturaliste | 0 | 0 | Absent |

> Les propositions 32–43 ne devaient pas être développées massivement avant arbitrage (Master V3, partie III) ; leur faible avancement est conforme à cette consigne, mais compte tout de même dans le cahier des charges final.


## 8. Contradictions et écarts à connaître

- Master V2 : temps hybride ×6 ; rapport antérieur : 1 heure simulée = 60 heures de vie du poisson. Les deux existent aujourd'hui (hybride ×6 par défaut, accéléré ×60 pour la démonstration) ; le défaut n'est pas validé en bac peuplé.
- Master V3 « Rivière + Atelier » pour l'interface contre la direction « poste de commande » choisie ensuite par Lucas : le jeu suit votre choix le plus récent.
- Master V3 §4 : la pixelisation doit rester facultative et très fine ; c'est le réglage par défaut actuel (très fin), non vérifié par un test de rendu.
- Le registre ChatGPT du 13 déc. indique encore « LOD 1/2 non utilisés » ; le code a depuis une bascule de niveaux de détail pour les modèles animés, dont le coût mémoire n'est pas mesuré.
- `ETAT_43_DECISIONS` reste le journal le plus complet mais ses premières lignes (10 déc.) sont dépassées par ses dernières sections : lire de bas en haut.


## 9. Les dix principales tâches restantes

- **1. Validation artistique de Lucas** : pack E (20 poissons et invertébrés) et 13 coraux, observés dans un vrai bac, avec retouches à Codex.
- **2. Mesures sur le PC de Lucas** : 4K, 60 i/s, 24 h, double écran, mémoire ; sans elles aucune promesse de performance n'est permise.
- **3. Réalisme scientifique** : intégrer V4–V9, passer des fiches à `verified`, sourcer les coefficients ou les assumer à l'écran.
- **4. Génétique et reproduction approfondie** : hérédité, lignées, larves, nids (0 % aujourd'hui pour la génétique).
- **5. Assistant aquariophile et progression pédagogique** : conseiller, tutoriels, carnet de compétences, test avec un vrai débutant.
- **6. Maladies et traitements** : bibliothèque complète, diagnostic, substances sourcées.
- **7. Éditeur d'aquascaping** : annulation, rotation, sélection multiple, sauvegarde de compositions.
- **8. Internet fictif** : 6 sites à construire, identités distinctes, navigateur complet, messagerie.
- **9. Mode fond d'écran complet** : 3 modes, protection OLED, programmation, décision sur le natif.
- **10. Décisions de périmètre sur iPhone et synchronisation** : coût, option, ou retrait du cahier des charges.


## 10. Verdict sur la maturité actuelle

AquaScape est une **alpha avancée** à **44 % d'avancement global pondéré**. Le moteur, la chimie, les sauvegardes et les tests forment une base sérieuse, et le catalogue d'espèces, de modèles et de boutiques est large. Mais le jeu n'est ni validé scientifiquement, ni mesuré sur une machine réelle, ni terminé du point de vue de l'expérience (assistant, génétique, maladies, éditeur, Internet complet, fond d'écran complet). Le travail restant est surtout de la **preuve, de la finition et des décisions**, plus que du code : c'est pourquoi le pourcentage monte lentement même quand beaucoup de fonctions s'ajoutent. Il y a plus de la moitié du chemin à faire, et la partie la plus difficile à accélérer est celle qui dépend de vous.


## Annexe — preuves recueillies pour ce bilan

- Type-check TypeScript strict, `npm run build` et 362 tests (64 fichiers) : tous verts le 16 déc.
- Inventaire runtime des données : 83 espèces (66 poissons, 17 invertébrés ; 50 d'eau douce, 33 marines), 83 fiches `provisional`, 0 `verified`, 120 clés de modèles GLB, 26 plantes, 13 coraux, 31 équipements, 24 consommables, 6 aliments, 5 sols, 10 décors, 22 incidents, 5 modèles de bac.
- ≈ 12 600 lignes de TypeScript hors tests ; ≈ 4 100 lignes de documentation ; 274 commits entre le 8 et le 16 déc.
- Production : déploiement Vercel `READY` pour le commit 7bbac45 sur `main` ; modèles et textures du pack E servis en HTTP 200.
- Mesures de performance existantes : 155 poissons à 60 i/s, 366 à 46 i/s (un poste, petite fenêtre, 10 déc.).
- Documents consultés : Master Prompt V3.0 (intégral), V2.0 (sections clés), `ETAT_43_DECISIONS`, `REGISTRE_PLAN_CHATGPT_2026-12-13`, `ROADMAP`, `ECHELLES_DE_TEMPS`, `VERIFICATION_FICHES`, `SYNC_STUDY`, matrices de `docs/analyse-v3`, code des sites Internet, du son et du fond d'écran.
