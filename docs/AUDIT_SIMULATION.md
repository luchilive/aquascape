# Audit du moteur de simulation — 9 décembre 2026

Méthode : lecture du code (`src/sim`, `src/data`, 2 873 lignes) et recherches ciblées, sans exécuter de scénarios nouveaux. Les chiffres viennent du code ; les jugements de réalisme sont les miens et restent à confronter à des sources.

## 1. Déjà modélisé (solide)
| Domaine | Ce que le code fait |
|---|---|
| Chimie | Saturation en O₂ selon température et salinité, CO₂, pH calculé depuis KH/CO₂/tanins, fraction NH₃ toxique selon pH et température, GH, salinité, échanges gazeux, évaporation qui concentre l'eau |
| Cycle de l'azote | Bactéries (oxydation), dénitrification en zones anoxiques, décomposition des détritus, nourriture non mangée, capacité bactérienne dépendant du média filtrant |
| Plantes | Croissance limitée par lumière (avec absorption en profondeur), CO₂, azote, phosphate, température ; fonte si conditions mauvaises ; échanges O₂/CO₂ ; 9 espèces d'eau douce, 2 macro-algues marines |
| Algues | Stock d'azote conservé (rien créé ni perdu), croissance selon lumière et nutriments, broutage par les poissons |
| Matériel | Usure (MTBF), colmatage, débit réel, chauffage, refroidissement, UV, écumeur, osmoseur, CO₂, distributeur, 50 références ; champ de courant |
| Poissons | Métabolisme, croissance, estomac, réserves, stress, santé, âge ; traits individuels (hardiesse, sociabilité, agressivité) |
| Maladies | Ich, pourriture des nageoires, cryptocaryon ; porteurs sains, pathogènes dans l'eau, 2 traitements (anti-ich, antibactérien) |
| Comportement social | Prédation selon taille de bouche, agressivité et territorialité, stress de banc trop petit, abris |
| Gestion | Changements d'eau, siphonnage, vitre, taille des plantes, dosages, tests avec biais de kit, achat/vente, acclimatation, plusieurs bacs, déplacement entre bacs, quarantaine |
| Temps | Accélérations séparées physique / bio / métabolisme, simulation hors connexion jusqu'à 7 jours, sauvegarde avec migration |
| Tests | 46 tests de simulation et de données, dont 24 de référentiel |

## 2. Absent ou partiel
1. **Reproduction** : implémentée pour 1 espèce sur 16 (guppy, vivipare). 13 espèces se reproduisent dans la réalité mais le code les marque `implemented: false` (8 pontes en couple, 4 pontes dispersées, 1 incubation buccale). Pas d'alevins pour elles.
2. **Invertébrés et coraux** : aucun. Les 6 espèces marines sont des poissons ; pas de crevettes, escargots, coraux, anémones. Un récif n'est pas jouable.
3. **Catalogue** : 16 espèces jouables (10 eau douce, 6 mer) et 11 plantes. Un catalogue de travail de 50 espèces existe mais n'est pas branché.
4. **Données non vérifiées** : toutes les fiches sont « provisional » ; aucune n'est « verified ».
5. **Maladies** : 3 seulement. Pas de oodinium d'eau douce, mycose, vessie natatoire, vers, brûlure à l'ammoniaque nommée, ni de contagion modélisée comme suit de proximité (elle passe par un pool de pathogènes).
6. **Événements imprévus** : *correction* — des pannes aléatoires d'équipement existaient déjà (mort du matériel, chauffage bloqué en chauffe). Il manquait la coupure de courant générale : ajoutée le 9 déc. (voir §6).
7. **Plantes** : pas de forme de croissance individuelle (étalement, stolons, reproduction végétative).
8. **Génétique** : seulement une teinte héritée et des traits ; pas de lignées ni de variétés.
9. **Pédagogie** : le tableau de bord signale les écarts, mais il n'explique pas les causes (« pourquoi mes nitrites montent »).

## 3. Correction de mon message précédent
J'avais cité comme manquants les plantes selon la lumière et le CO₂, les maladies avec quarantaine, la compatibilité et la maintenance. Après lecture, ces points existent déjà, de façon crédible. Le manque réel est surtout : reproduction (13/16), invertébrés et coraux, données vérifiées, diversité du catalogue, événements.

## 4. Priorités proposées
1. Vérifier les 16 fiches avec sources et passer en « verified ».
2. Reproduction : pontes en couple et dispersées avec œufs, éclosion, alevins (concerne 12 espèces d'un coup).
3. Invertébrés : crevettes et escargots (nettoyeurs, sensibles au cuivre), puis coraux mous.
4. Événements : coupure de courant, chauffage bloqué, avec journal.
5. Explication des causes dans le tableau de bord.
6. Élargir le catalogue par lots validés.

## 5. Suivi — reproduction implémentée (9 déc. 2026)
Les 13 espèces à œufs pondent désormais : couple mature en bonne santé, eau dans la plage de l'espèce, nitrites et ammoniac bas, support/abri présent (selon l'espèce). Les œufs sont des pontes du bac (`Tank.clutches`) qui subissent la prédation des autres poissons (réduite par les abris), la moisissure si l'eau est dégradée, et la garde parentale pour les cichlidés, poissons-clowns et autres gardiens ; ils éclosent après une durée propre à l'espèce.
Limites : valeurs (nombre d'œufs, durée d'éclosion, fréquence) indicatives et non sourcées ; 60 alevins affichés au maximum par ponte (limite de simulation) ; fréquence de ponte volontairement basse ; pas de soins aux alevins ni de nourriture spécifique ; pas d'incubation buccale distincte (Pseudochromis traité comme gardien) ; pas encore d'œufs visibles dans la 3D ; les 2 chirurgiens (`none`) ne se reproduisent pas, ce qui est réaliste en bac.
Tests : 3 nouveaux (`src/sim/repro.test.ts`). Le test de déterminisme existant échoue environ 1 fois sur 4 (écart de 1e-9) : il dépend de l'heure réelle dans `buildShowTank`, indépendamment de ce changement.

## 6. Suivi — coupures de courant et explication des causes (9 déc. 2026)
- **Coupure de courant** : rare (environ une par mois réel), 15 min à ~3 h réelles, tout le matériel s'arrête (filtration, chauffage, éclairage, pompes, ATO, distributeur), le courant et la température évoluent en conséquence, journal au début et à la fin. Pas d'onduleur dans le jeu. 2 tests (`src/sim/outage.test.ts`).
- **Tableau de bord** : chaque alerte affiche maintenant une cause probable et un geste, déduits de l'état du bac (cycle non établi, filtre arrêté, matériel en panne, charge en poissons, nombre de plantes, chaleur, coupure en cours).

## 7. Suivi — invertébrés et réglage de la reproduction (9 déc. 2026)
- **3 invertébrés jouables** (valeurs indicatives, fiches « provisional », aucune source consultée) : crevette cerise (eau douce, se reproduit), néritine (eau douce, brouteuse d'algues, ne se reproduit pas), crevette nettoyeuse *Lysmata amboinensis* (mer, ne se reproduit pas). Ils broutent, sont mangés par les poissons à grande bouche, n'attrapent pas l'ich, meurent en quelques heures dans une eau traitée avec un médicament, et sont posés au fond à l'achat. Population de crevettes bornée (1 pour 12 L, 60 max ; 40 % de survie des larves). Modèles 3D : provisoires (silhouette de poisson), à produire par Codex.
- **Reproduction corrigée** : une première version faisait passer les néons de 16 à 61 en 2 jours. Désormais : survie des alevins 4 % (15 % avec garde), 20 alevins max par ponte, pas de ponte si le bac dépasse 0,2 g de poisson par litre.
- **Constat préexistant (non causé par ces changements, vérifié sur la version d'avant)** : sur 45 à 90 jours avec l'entretien automatique, la communauté du bac de démonstration est instable (néons, rasboras, ancistrus meurent de famine ou de stress, remplacés par l'autopilote) ; le guppy fait des pics de population suivis d'effondrements. À étudier séparément : c'est de l'équilibrage du moteur.
- Tests : 80 (invertébrés, coupures, pontes).

## 8. Enquête — instabilité de la communauté (9 déc. 2026)
Mesures sur 3 graines aléatoires, 40 jours simulés, entretien automatique.
- **Échelle de temps** : à l'échelle par défaut, 1 h simulée = 60 h de vie du poisson. Les « 120 jours » du premier constat représentaient plus de 15 ans : les morts de vieillesse des néons sont normales.
- **Famine des poissons de fond** : une ration fixe (0,15 g par repas) affame tous les corydoras d'un bac seul (8/8 morts) ; avec une ration 4× plus forte, 0 mort. Corrigé : l'autopilote dose maintenant à 5 % de la biomasse par jour en 4 repas (famine des corydoras : 3 à 7 → 0 dans le bac mixte). Une sélection de l'aliment par déficit en mg a été essayée puis abandonnée : elle affame les petits poissons.
- **Guppys** : l'aquasoil acidifie si vite que l'alcalinité retombe à ~0,1 dKH en une heure simulée même si l'autopilote la relève (pH 5,4–6). Un guppy (GH 8–22, pH ≥ 6,8) y meurt de stress. Le cardinal, plus sensible, y meurt aussi quand le KH est relevé. Le bac de démonstration ne contient plus de guppy : eau tendre, néons, corydoras, rasboras, ancistrus.
- **Reste** : l'ancistrus (2 individus) meurt encore de faim dans 2 graines sur 3 (concurrence des corydoras pour les pastilles, brouteur d'algues). Le sol acidifie trop vite à l'échelle rapide : à calibrer si on veut garder des poissons d'eau dure dans un bac à sol nutritif.
- **Tests** : 80 → 82 (ration, peuplement). Les tests de déterminisme et des crevettes figent l'horloge (`Date.now`) : ils étaient instables selon la milliseconde de lancement.

## 9. Récif de démonstration : effondrement et correctifs (9 déc. 2026)

**Constat** : sur 20 jours avec entretien automatique, 9 poissons sur 15 mouraient. Décomposition du stress : le pH (≈ 7,85) hors plage marine (8,0–8,4) dominait de très loin. Pénalité de pH trop abrupte (saut de 8 points dès la borne, échelle = demi-plage de 0,2 unité) et pH structurellement bas (CO₂ ≈ 1,2–1,5 mg/L pour une cible de 0,81).

**Correctifs** (`src/sim/fish.ts`, `src/sim/step.ts`) :
1. `rangeStress` continue à la borne et échelle du pH au moins égale à 0,5 unité (paramètre `minHalf`).
2. Source de CO₂ des bacs marins ramenée de 0,5 à 0,2 (calibrage de conception : le pH du récif passe de ≈ 7,82 à ≈ 7,92 ; ce n'est pas une valeur sourcée).
3. Éclosion des alevins modulée par la capacité d'accueil de l'espèce (volume / volume minimum × taille du banc) : plus d'explosion à 78 demoiselles.

**Résultat** (30 jours, 3 graines) : 2 graines sur 3 gardent 13 poissons sur 15 ; la graine 4242 perd encore 6 poissons.

**Reste ouvert** : famine des chirurgiens (herbivores sans algues dans le bac), chirurgien bleu sous son volume minimum (852 L pour 1 000 L), stress de fond encore à 30–35 pour les demoiselles, origine de l'excès de CO₂ non élucidée.

## 10. Famine des gros herbivores (ancistrus, chirurgiens) : cause et correctif (9 déc. 2026)

**Cause** : `feedAbstract` (`src/sim/step.ts`) répartissait la ration à parts égales par tête : un ancistrus de 13 g recevait autant qu'un néon de 0,5 g. De plus le plafond de dose de l'entretien automatique (8 unités ≈ 1,2 g de flocons) était très inférieur au besoin d'un récif (≈ 45 g/jour), et 4 repas par jour ne couvraient pas le métabolisme (≈ 2,4 remplissages digestifs par jour) quand l'aliment tournait sur 4 types dont la moitié n'était pas mangée par l'espèce.

**Correctifs** : parts proportionnelles à la capacité digestive × appétit ; plafond de dose 8 → 80 ; 6 repas par jour dans l'entretien automatique.

**Résultat** (30 jours) : ancistrus et cory à réserve 1,0 (l'ancistrus se reproduit : 9 individus) ; plus aucune mort par famine dans le récif sur les 3 graines testées.

**Nouveau problème constaté** : effondrement soudain d'O₂ (≈ 0 mg/L) avec pH ≈ 6,8, ammoniac et nitrites en pic, vers le jour 8 à 11 dans le récif (graines 7 et 4242) ; cause non identifiée (aucune panne programmée). Morts par infection bactérienne et stress chronique restantes.

## 11. Effondrement d'oxygène du récif : cause et correctif (9 déc. 2026)

**Cause** : la mort d'un gros poisson (chirurgien : 90 g de détritus pour 360 g de poisson) libère toute sa décomposition en ≈ 40 h de temps biologique, soit moins d'une heure réelle à ×60 : détritus ×70, ammoniac ≈ 10 mg/L, O₂ ≈ 0, pH ≈ 6,8, et tous les poissons voisins meurent. L'entretien automatique ne retirait la dépouille que toutes les 6 h simulées (donc 15 jours biologiques) lors du rattrapage hors ligne ; en ligne (toutes les 10 s) elle est retirée à temps.

**Correctifs** : `simulateWithCare` avance par pas de 10 min tant qu'il y a une dépouille ; la dose du nourrisseur ne compte que la biomasse des espèces qui mangent l'aliment du moment (le surplus pourrissait) ; rotation salée `flakes / nori / frozen / nori` (le chirurgien jaune ne mange que flocons et nori).

**Résultat** (rattrapage 30 jours, 3 graines) : plus aucun effondrement (ammoniac ≤ 0,02 mg/L sur 2 graines, pic 3,7 sur la 3e), mais le pseudochromis et le chirurgien bleu meurent encore (graines 99 et 4242 : jours 8 à 22 ; graine 7 : jour 29 avec 4 autres), vraisemblablement pH 7,9 pour une plage 8,1–8,4 et volume 852 L pour 1 000 L. Eau douce : aucune mort sauf néons de vieillesse.

**Reste ouvert** : pH structurellement bas du récif, volume du chirurgien bleu, remplacement automatique des néons morts de vieillesse.

## 12. Pertes résiduelles du récif : diagnostic (10 déc. 2026)

Mesure : récif de démonstration, 10 jours, pas de 10 min, part de chaque terme dans le stress cible (`fish.ts`), graine 7.

| Espèce | pH hors plage | charge > 1 g/L | autres |
|---|---|---|---|
| Demoiselle, clown | 48–51 % | ≈ 25 % | reste réparti |
| Pseudochromis | 60 % | 21 % | refuge 8 % |
| Chirurgien jaune | 62 % | 22 % | nitrites 9 % |
| Chirurgien bleu | 57 % | 20 % | nitrites 8 %, volume 7 % |

- Le pH est le premier facteur de stress de **toutes** les espèces du récif. Il vaut ≈ 7,9 (alcalinité 7,8 dKH, CO₂ 1,1 mg/L) pour des plages de 8,0–8,4 (8,1–8,4 pour le pseudochromis et les chirurgiens).
- À l'équilibre fixé par le code (`co2eq × 1,3` en eau salée, valeur antérieure aux correctifs) le CO₂ serait de 0,81 mg/L, soit un pH ≈ 8,04. La respiration et la source biologique de CO₂ le poussent à 1,1 mg/L, donc 7,9.
- Le volume (852 L pour 1 000 L requis) pèse 7 % du stress du chirurgien bleu : secondaire.
- La charge biologique dépasse 1 g/L : le récif de démonstration est trop peuplé selon la règle du jeu elle-même.
- Une expérience (plages de pH élargies ou volume ramené à 800 L) a bien supprimé les morts, mais le stress des survivants restait à 55–65, près du seuil de dégâts (65).
- Aucun paramètre modifié : le facteur 1,3 et les plages de pH n'ont pas de source dans le dépôt ; décision à prendre avec Lucas.

## 13. CO₂ de l'eau salée : recalage sur sources (10 déc. 2026)

- Solubilité du CO₂ (Weiss 1974, *Marine Chemistry* 2:203-215) : K₀ ≈ 0,028 mol/kg/atm à 35 ‰ et 25 °C (calcul à partir de l'équation de l'article, non relu dans une table). À 400–420 ppm d'air extérieur, cela donne ≈ 0,5 mg/L de CO₂ dissous.
- Le code utilise 0,62 mg/L à 25 °C (`co2eq`) et une cible de ×1,3 en eau salée, soit 0,81 mg/L : cohérent avec de l'air intérieur à environ 650 ppm. Aucun changement du facteur.
- pK₁ de l'eau de mer à 35 ‰ : le code donne 5,86 ; valeur usuelle ≈ 5,84–5,86. Cohérent.
- La source biologique de CO₂ que j'avais ajoutée au récif (commit ff4547b, 0,2 × (60 + 18 · surface)) n'avait pas de source : supprimée en eau salée (conservée en eau douce).
- Résultat (30 jours, pas de 10 min, 3 graines) : CO₂ 0,91–0,93 mg/L (avant 1,03–1,10), pH 7,98 (avant 7,91–7,94). Morts : 1 chirurgien bleu sur 3 graines (avant 4 morts sur 3 graines, dont pseudochromis et chirurgien jaune).
- Un récif d'appartement à pH ≈ 8,0 est réaliste ; les plages de pH des fiches (8,0–8,4 ; 8,1–8,4) restent à confirmer avec Lucas, ainsi que le volume du chirurgien bleu (852 L pour 1 000 L).
- Limite : la formule du pH utilise l'alcalinité totale comme HCO₃⁻ et ignore le borate et le carbonate ; l'écart réel est de l'ordre de −0,05 à −0,1 pH.

## 14. Tolérances du chirurgien bleu et du pseudochromis (10 déc. 2026)

Sources consultées (boutiques et sites d'aquariophilie, aucune revue scientifique ; plages conseillées, pas seuils de tolérance) :
- pH : 8,1–8,4 pour les deux espèces dans la majorité des fiches ; extrêmes 8,0–8,5 (chirurgien bleu) et 7,7–8,5 (pseudochromis). FishBase ne donne pas de pH.
- Volume du chirurgien bleu : 180 gallons (≈ 680 L) le plus cité (Quality Marine, LiveAquaria) ; 75 à 150 gallons ailleurs. Pseudochromis : 30 gallons (≈ 115 L).
- Changement appliqué : `bluetang.minL` 1 000 → 680 L. Plages de pH inchangées.
- Test (30 jours, 3 graines, pas de 10 min) : graines 7 et 99, aucun mort ; graine 4242, pseudochromis, chirurgien bleu et chirurgien jaune morts aux jours 14–16 (24 poissons, population de demoiselles plus dense). Le stress du chirurgien bleu reste à 56–58 : le volume n'était pas la cause principale.
- Surpopulation de demoiselles (graine 4242) : une seule ponte donnait 17 alevins d'un coup (8 adultes → 25 poissons) car le plafond d'éclosion ne regardait que le nombre actuel, pas celui à ajouter. Les alevins sont maintenant limités à la capacité d'accueil restante : 19 demoiselles au jour 30 (capacité 21). Le test de la graine 4242 montre toujours la mort du pseudochromis et des chirurgiens aux jours 14–16 (pic de nitrites, NO₃ 3 mg/L), non expliquée.
- Morts des jours 14–16 (graine 4242) : l'eau est saine jusqu'à la veille (O₂ 6,0–6,2 mg/L, TAN ≤ 0,03, NO₂ ≤ 0,03). Le pseudochromis (j14,3) puis le chirurgien bleu (j16,0) meurent de **stress chronique** (stress > 65 de façon durable) ; le pic de nitrites (NO₂ 2,4 mg/L, j16,1) est une **conséquence** de la dépouille de 32 cm, pas une cause. Le chirurgien jaune meurt 3 minutes après, étiqueté « asphyxie » alors que l'O₂ moyen reste ≥ 5 mg/L (étiquette de cause probablement trompeuse).
- Le stress de fond vient surtout du pH : à 7,94 contre une plage 8,1–8,4, `rangeStress(…, 0,5)` donne 7 + 43 × (0,16 / 0,5) ≈ 21 points, soit le tiers d'un stress de 60. Ce barème n'a pas de source ; décision à prendre avec Lucas.

## 15. pH du récif relevé par l'entretien automatique (10 déc. 2026)

- L'entretien automatique ramène l'alcalinité du récif vers 10 dKH par petites doses (déclenchement sous 9,5 dKH, 3 doses maximum par passage) : plage 8–12 dKH citée par les fiches du pseudochromis.
- Résultat (30 jours, pas de 10 min, graines 7, 99, 4242) : pH moyen 8,05–8,06 (avant 7,98), alcalinité ≈ 9,3 dKH, aucun mort (avant 1 à 3 morts). Stress du chirurgien bleu 47–64, du pseudochromis 50–65 : encore élevé sur la graine 4242.
- Non traité : la charge biologique du récif de démonstration (> 1 g/L) reste le deuxième facteur de stress.

## 16. Longueur adulte du discus (10 déc. 2026)

- Les sources citées par le jeu donnent 140 mm SL (Seriously Fish) et 13,7 cm SL (FishBase) ; le jeu avait 17 cm.
- `adult` ramené à 14 cm ; le coefficient de masse `ma` est recalé de 0,045 à 0,0805 pour conserver la masse adulte du jeu (≈ 221 g), donc la charge biologique et les rations ne changent pas. La masse de 221 g n'est elle-même pas sourcée.
- Test d'une sauvegarde existante : sans précaution, un discus adulte de 17 cm enregistré aurait pesé 0,0805 × 17³ ≈ 395 g au lieu de 221 g (+79 % de charge biologique) avec le nouveau coefficient.
- Correctif : champ `rev` dans la sauvegarde (absent = révision 1) ; `migrate` ramène la longueur et la longueur maximale des discus de 17 à 14 cm (×14/17), une seule fois, puis passe `rev` à 2. Masse conservée (≈ 221 g). Nouveau test `migrate.test.ts` ; 86 tests sur 86.

## 17. Coût de rendu mesuré avec les GLB du lot 1 (10 déc. 2026)

Mesure faite dans le navigateur intégré de l'app (fenêtre étroite 278×761, rendu 417×1141, pas un PC ni du 4K), sur le « Jardin de l'atelier » (34 poissons, 22 plantes), en comptant les appels et triangles d'une passe de scène (ombres comprises) via `renderer.info`. Les i/s de cette fenêtre (22–30) ne sont pas représentatifs.

| | GLB (`?glb` par défaut) | Procédural (`?glb=0`) |
|---|---|---|
| Appels de dessin | 495 | 155 |
| Triangles | 227 000 | 495 000 |
| Maillages visibles | 528 | 120 |
| Maillages skinnés | 310 | 0 |
| Squelettes distincts | 310 | 0 |
| Textures GPU | 655 | 5 |

- Les triangles baissent de moitié (décor GLB plus léger que le décor procédural), mais les appels triplent : un poisson GLB coûte 9 à 13 appels.
- 310 squelettes distincts pour 34 poissons (≈ 9 par poisson) : chaque maillage skinné reçoit son propre squelette au clonage. Ce sont probablement eux qui portent les ≈ 600 textures GPU supplémentaires (une texture d'os par squelette) ; je n'ai pas isolé la part exacte.
- Les textures de matière réellement différentes dans la scène sont au nombre de 40 : les clones partagent bien leurs cartes.
- **Essai (même jour)** : les maillages d'un même poisson partagent maintenant le premier squelette (`shareSkeleton` dans `glbfish.ts`, appliqué aussi aux plantes) : squelettes 310 → 46, textures GPU 655 → 127, appels inchangés (495), triangles inchangés. L'image reste correcte sur la capture (fenêtre étroite) ; je n'ai pas vérifié chaque espèce, ni la mesure du temps CPU, ni sur un PC.
- Piste d'optimisation restante à demander à Codex : un seul maillage skinné par poisson (corps, nageoires et yeux fusionnés), ou à moi : partager le squelette entre les maillages d'un même poisson. Rien n'est modifié.

### 17.bis Temps d'image mesuré (volet de prévisualisation Claude, pas un PC réel)

Mesure faite le 2026-12-10 dans le navigateur intégré (1600×900, dpr 2, profil `eco`, bac de démonstration d'eau douce, 34 poissons GLB), volet visible.

| Mesure | Résultat |
|---|---|
| Soumission CPU du rendu (`renderer.render`, 332 appels) | moyenne 2,6 ms, médiane 2,1 ms, p95 6 ms, max 6,8 ms |
| Intervalle entre images, profil `eco` | médiane 25 ms, p95 37 ms |
| Intervalle entre images, profil `std` | médiane 14 ms, p95 39 ms |
| Intervalle entre images, profil `high` | médiane 33 ms, p95 35 ms |
| Intervalle entre images, profil `ultra` | médiane 13 ms, p95 603 ms (arrêt à la bascule de profil, recompilation) |

Limites : l'ordre des profils n'est pas monotone (std plus rapide que eco), donc le bruit de mesure est de l'ordre des écarts ; une première série prise volet masqué donnait ~33 ms (animation bridée par le navigateur), ce qui montre la sensibilité de la mesure. Seule conclusion retenue : le CPU de soumission (~2,6 ms) n'est pas le goulot ; le coût restant est côté GPU/remplissage ou synchronisation d'affichage. Aucune mesure sur un vrai PC ni en 4K : à faire sur la machine cible avant toute promesse de performance.

## 18. Étiquettes de mortalité et abandon 15 jours (10 déc. 2026, lot C)

**Étiquettes (changement d'affichage, aucune résistance modifiée)** : la cause de mort n'est plus « la première posée dans le pas » mais la source qui a infligé le plus de dégâts sur la vie du poisson (`dmgBy`). Le stress chronique indique sa source dominante : `stress chronique (salinité)`, `(pH)`, `(faim)`, etc. Corrige l'ambiguïté « asphyxie » du chirurgien jaune : un bref manque d'oxygène ne masque plus un stress de fond.

**Abandon de 15 jours, démo, sans aucun soin (bacs de démonstration, une graine)** :

| Échelle | Eau douce | Récif |
|---|---|---|
| hybride ×6 | 34 → 3 vivants (famine : le distributeur se vide) | 15 → 0 au jour 4 |
| réelle 1:1 | 34 → 26 (famine) | 15 → 0 au jour 10 (nitrites + stress) |
| avec entretien automatique (hybride et réelle) | 34 → 34–36, pH ≈ 7,0 | non testé ici |

Le récif sans soin : l'évaporation n'étant pas compensée (volume 817 → 731 L en 3 jours en hybride), la salinité monte de 35 à 40 ‰ puis les poissons meurent de stress. Cela se calcule naturellement, sans pénalité d'absence. Avant ce changement l'étiquette aurait pu dire « stress chronique » sans la cause ; elle dit désormais la source dominante. **À valider** : le rythme d'évaporation (≈ 4 % du volume par jour simulé en hybride) et l'absence d'ATO fonctionnel dans la démo n'ont pas été comparés à des mesures réelles.

**Ancistrus / sol nutritif** : avec entretien automatique, les ancistrus survivent et se reproduisent (2 à 6 vivants sur 3 graines, échelle rapide), pH ≈ 7,3. Sans soin, le sol nutritif acidifie (pH 5,4–5,7 en 15 jours), ce qui est attendu pour un sol sans tampon, pas un défaut corrigé. Non revérifié : la graine défavorable (2 sur 3 morts de faim) dans la configuration d'origine.

Attention de lecture : à l'échelle rapide (×60), « 30 jours » de test = ≈ 5 ans biologiques ; les morts de « vieillesse » de ces essais sont attendues.
