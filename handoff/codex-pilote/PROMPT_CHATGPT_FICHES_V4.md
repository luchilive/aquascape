Tu vas vérifier et sourcer les fiches des 19 espèces déjà jouables dans AquaScape (simulateur d'aquariophilie réaliste). Pour chacune, je te donne les valeurs actuelles du jeu : ta mission est de les CONFIRMER, CORRIGER ou déclarer INCONNUES, avec des sources consultables. Je ne veux pas de nouvelles espèces.

## Valeurs actuelles du jeu (toutes « provisional », non sourcées pour la plupart)
| id | nom | espèce | eau | taille adulte cm | température °C [min, idéal, max] | pH | GH | salinité | durée de vie (ans) | volume min (L) |
|---|---|---|---|---|---|---|---|---|---|---|
| neon | Néon bleu | Paracheirodon innesi | fresh | 3.5 | [20, 23, 26] | [5.5, 7.5] | [1, 10] | ND | 4 | 60 |
| cardinal | Tétra cardinal | Paracheirodon axelrodi | fresh | 4.5 | [23, 26, 29] | [4.5, 6.8] | [1, 6] | ND | 4 | 100 |
| guppy | Guppy | Poecilia reticulata | fresh | 5 | [22, 25, 28] | [6.8, 8.2] | [8, 22] | ND | 3 | 40 |
| cory | Corydoras bronzé | Corydoras aeneus | fresh | 7 | [22, 25, 27] | [6.0, 7.8] | [2, 15] | ND | 10 | 80 |
| rasbora | Rasbora arlequin | Trigonostigma heteromorpha | fresh | 4.5 | [22, 25, 28] | [5.5, 7.5] | [2, 12] | ND | 6 | 100 |
| ancistrus | Ancistrus | Ancistrus cirrhosus | fresh | 12 | [21, 24, 26] | [6.0, 7.8] | [2, 15] | ND | 8 | 150 |
| angel | Scalaire | Pterophyllum scalare | fresh | 12 | [24, 27, 30] | [6.0, 7.5] | [3, 12] | ND | 10 | 250 |
| discus | Discus | Symphysodon aequifasciatus | fresh | 17 | [26, 29, 30] | [5.5, 7.0] | [1, 8] | ND | 12 | 300 |
| piranha | Piranha rouge | Pygocentrus nattereri | fresh | 25 | [24, 26, 28] | [5.5, 7.5] | [2, 12] | ND | 12 | 500 |
| oscar | Oscar | Astronotus ocellatus | fresh | 30 | [22, 25, 28] | [6.0, 7.8] | [4, 18] | ND | 12 | 400 |
| clown | Poisson-clown ocellaris | Amphiprion ocellaris | salt | 8 | [24, 26, 28] | [8.0, 8.4] | ND | [30, 36] | 12 | 150 |
| chromis | Demoiselle verte | Chromis viridis | salt | 8 | [24, 26, 28] | [8.0, 8.4] | ND | [30, 36] | 8 | 200 |
| gramma | Gramma royal | Gramma loreto | salt | 8 | [22, 25, 27] | [8.0, 8.4] | ND | [31, 36] | 6 | 150 |
| pseudo | Pseudochromis fridmani | Pseudochromis fridmani | salt | 7 | [24, 26, 28] | [8.1, 8.4] | ND | [33, 37] | 5 | 200 |
| yellowtang | Chirurgien jaune | Zebrasoma flavescens | salt | 20 | [24, 26, 28] | [8.1, 8.4] | ND | [33, 36] | 25 | 600 |
| bluetang | Chirurgien bleu (Dory) | Paracanthurus hepatus | salt | 30 | [24, 26, 28] | [8.1, 8.4] | ND | [33, 36] | 20 | 1000 |
| neocaridina | Crevette cerise | Neocaridina davidi | fresh | 3 | [18, 23, 28] | [6.5, 8.0] | [4, 14] | ND | 2 | 20 |
| neritina | Néritine | Neritina natalensis | fresh | 2.5 | [22, 26, 28] | [7.2, 8.4] | [8, 20] | ND | 2 | 40 |
| lysmata | Crevette nettoyeuse | Lysmata amboinensis | salt | 6 | [24, 26, 28] | [8.1, 8.4] | ND | [33, 36] | 3 | 100 |

## Pour chaque espèce, remplis exactement ces champs (JSON, un objet par espèce, clé = id ci-dessus)
- taxon_valide : nom scientifique accepté aujourd'hui (et synonymes courants du commerce). Signale tout changement de nom (ex. Corydoras → Hoplisoma) et toute ambiguïté (ex. Ancistrus spp., Symphysodon spp.).
- taille_adulte_cm : valeur et type de mesure (longueur standard SL ou totale TL), mâle/femelle si différent, taille réelle en aquarium vs milieu naturel.
- temperature_c : plage naturelle et plage d'élevage recommandée.
- ph, gh_dgh, kh_dkh (eau douce) ou salinite_ou_densite, ph, kh_dkh, calcium, magnesium (mer).
- duree_de_vie_ans : en aquarium et dans la nature, avec la source.
- regime : ce qu'il mange réellement (flocons, micro-granulés, granulés, surgelé, pastilles végétales, algues, proies vivantes), taille de bouche, fréquence des repas.
- comportement : banc (nombre minimum), territorialité, agressivité, prédation (sur quoi, quelle taille), zone du bac (surface, milieu, fond), besoin de cachettes, activité (jour/nuit).
- compatibilite : espèces compatibles et incompatibles dans le jeu (parmi les 19 ci-dessus) et pourquoi.
- volume_minimum_l : valeur courante des sources sérieuses et valeur « confortable ».
- reproduction : type (ovipare à ponte dispersée, collée, incubation buccale, vivipare, aucune en aquarium), maturité sexuelle (âge ou taille), nombre d'œufs/alevins, éclosion, soins parentaux, difficulté.
- sensibilites : ammoniac, nitrites, nitrates, oxygène, variations de paramètres, maladies fréquentes (ich, oodinium, etc.), médicaments à éviter (cuivre, etc.).
- ecart_avec_le_jeu : liste des valeurs du tableau ci-dessus qui diffèrent d'une source fiable, avec l'écart chiffré.
- sources : liste de références (URL réelle, date de consultation, type : base scientifique, institut, fabricant, site d'experts, forum). Une valeur importante = au moins une source ; deux sources indépendantes pour les valeurs critiques (température, pH, taille, durée de vie).
- confiance : haute / moyenne / basse pour chaque champ, et un champ global.
- verification : « non validé » tant que je n'ai pas relu.

## Règles strictes
- N'invente rien. Si tu ne trouves pas ou si les sources se contredisent : « ND » et explique le désaccord (cite les deux valeurs et leurs sources).
- Privilégie FishBase, Seriously Fish, Eschmeyer's Catalog of Fishes, WoRMS, IUCN, publications scientifiques, instituts. Les forums et blogs sont des sources faibles : à signaler comme telles.
- Distingue les valeurs de la NATURE de celles de l'ÉLEVAGE en aquarium.
- Pas de phrase de remplissage, pas de promesse : uniquement des données et leur source.
- Réponds en français. Unités : cm, °C, dGH/dKH, g/L ou ‰, litres, années.

## Format de livraison
1. AquaScape_Fiches_Especes_V4.json : { "project", "version", "date", "warning", "records": [19 objets], "sources": { ... }, "desaccords": [...], "manques": [...] }, même esprit que les versions précédentes.
2. AquaScape_Fiches_Especes_V4.pdf : une page par espèce (tableau des champs + sources), plus une page de synthèse « écarts avec le jeu » triée par gravité (un écart de température de 3 °C pèse plus qu'un écart de 0,5 cm).
3. À la fin : les 10 points les moins sûrs et ce que tu n'as pas pu vérifier.

Commence par les poissons d'eau douce (neon, cardinal, guppy, cory, rasbora, ancistrus, angel, discus, piranha, oscar), puis la mer (clown, chromis, gramma, pseudo, yellowtang, bluetang), puis les 3 invertébrés (neocaridina, neritina, lysmata). Si tu atteins une limite de longueur, livre par groupes et indique où tu t'arrêtes.
