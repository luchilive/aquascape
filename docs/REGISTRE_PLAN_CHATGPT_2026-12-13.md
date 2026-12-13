# Registre du plan de corrections et d'améliorations (ChatGPT, 13 déc. 2026)

Établi le 13 déc. 2026 à partir de `AquaScape_Plan_Corrections_Ameliorations_2026-12-13`, sur le commit **3bc4b11** (production = `main` = `proto-3d`). Méthode : relecture ciblée du code et des données (pas d'audit exhaustif). Légende : **Confirmé** = anomalie vue dans le code ou les données ; **Résolu** = déjà traité ; **Partiel** ; **À vérifier** = je n'ai pas contrôlé ; **Absent** ; **À arbitrer** = décision de Lucas. Aucune modification de code dans ce lot, uniquement ce registre.

## Corrections C01–C29

| Ticket | État | Preuve / remarque | Test d'acceptation à écrire |
|---|---|---|---|
| C01 rasbora, ponte | **Corrigé (lot 1)** | Mode `egg-adhesive`, `site: 'leaf'`, sans garde ; la ponte exige du couvert **de plantes** (`plantCover`), pas seulement des roches. Seuils d'abri inchangés (paramètres de conception). Test `repro_modes.test.ts`. | Fait |
| C02 pseudochromis | **Corrigé (lot 1)** | Mode `egg-pair`, `site: 'cave'`, `guardSex: 'm'` : le mâle garde la ponte (`by` = le mâle). Plus d'incubation buccale. Testé. Réserve : le test élargit temporairement pH et température de la fiche, le bac de mer de démonstration (pH ≈ 8,0 ; 24,7 °C) étant en dessous de la plage 8,1–8,4 / 24–28. | Fait |
| C03 labidochromis | **Corrigé (lot 1)** | Mode `mouth`, `carrier: 'f'` : œufs incubés en bouche, ils suivent la femelle, ne sont ni mangés ni moisis, sont perdus si elle meurt, éclosent en jeunes (survie 40 % : paramètre de conception). L'apogon de Banggai passe en `carrier: 'm'` (incubation par le mâle). Testé sur la logique des pontes ; la ponte spontanée en bac d'eau dure n'est pas testée. | Fait |
| C04 Neocaridina | **Corrigé (lot 1)** | Mode `egg-carry` : les femelles portent des œufs, puis des jeunes naissent ; le tableau de bord affiche « Œufs portés » et « éclosion ». **Non fait** : œufs visibles sous l'abdomen (demande un modèle 3D de Codex). Même minuterie qu'avant (paramètres de conception). | Fait, sauf rendu 3D |
| C05 nom du corydoras | **À arbitrer** | `cory` : *Corydoras aeneus*, id inchangé quoi qu'on décide ; risque faible. | Alias conservé, aucune sauvegarde ni GLB cassé. |
| C06 fiches V4 | **À faire** | 58 fiches `provisional` (test interdit `verified`). Rien n'a été repris de la V4. | Matrice des 58 identifiants, valeur / ND / source. |
| C07 contradictions | **À vérifier** | Chirurgien bleu : `life = 13` ; discus 14 cm, piranha 35 cm dans les fiches. Je ne tranche pas sans source. | Type de mesure (SL/TL) noté par fiche. |
| C08 niveaux et achats | **Résolu pour les nouvelles parties** | `newGameEmpty` met `unlockAll: true` par défaut ; `hasUnlocked` ne bloque qu'une ancienne sauvegarde sans ce réglage. L'étiquette « niveau N » reste affichée à titre informatif. | Achat d'une espèce de niveau 5 avec fonds suffisants, partie neuve. Vérifier les anciennes sauvegardes. |
| C09 sol nutritif | Vérifié (lot 2) | Déjà noté « non traité » (`ETAT_43`, correction 3). **Lot 2 :** test `sol_nutritif.test.ts` : sol neuf < sol vieux < sol inerte pour le KH ; sol de 30 000 h ≈ inerte ; pH ne s’effondre pas (> 5,4) avec un volume de sol réaliste. Constante de vieillissement 6 000 h = paramètre de conception. | Comparer sol inerte, neuf, épuisé. |
| C10 pierres et bois | Vérifié par calcul (lot 2) | Effets chimiques non sourcés, étiquetés ainsi. Stock fini non modélisé (à vérifier). **Lot 2 :** roche calcaire 10 kg à vitesse maximale ≈ 20 mg CaCO₃ par heure biologique pour un stock de 10⁷ mg (> 50 ans) : le stock fini ne limite pas à l’échelle du jeu, donc non modélisé. Le bois, lui, épuise ses tanins (`bio`). Bac sans matériau actif : seule l’eau de remplissage change le KH. | Bac sans matériau = aucun apport caché. |
| C11 horloges ×6 | **À vérifier** | `ECHELLES_DE_TEMPS.md` existe ; pas de test « 24 h continues contre rattrapage ». | Même graine : continu contre rattrapage, tolérances écrites. |
| C12 unités de chimie | **À vérifier** | Coraux : `no3max` en N, `po4max` en PO₄ (commentaire du code). Reste du moteur non relu. | Tests de conversion et de bilan de masse. |
| C13 causes de mort | **Partiel** | Cause dominante cumulée et stress chronique déjà tracés (lot C, 10 déc.). Vieillesse contre limite d'âge à contrôler. | Scénarios isolés puis combinés, plusieurs graines. |
| C14 nutriments coraux | Vérifié (lot 2) | Plafonds NO₃ / PO₄ = paramètres de conception ; règle « pire contrainte » (`corals.ts`). **Lot 2 :** la réponse était déjà progressive (aucune gêne sous le plafond, croissante au-dessus, saturée vers 4–5 × le plafond) et réversible ; test `corals_nutriments.test.ts`. Les plafonds restent des paramètres de conception. | Réponse progressive et réversible. |
| C15 physique récifale | **À vérifier** | Unités de lumière et de courant décrites comme échelles du moteur, pas des mesures. | Comparaison récif stable, carence, manque de brassage. |
| C16 ancistrus | Corrigé (lot 2) | Mort possible selon la graine (concurrence des corydoras). Aucune hausse de résistance. **Lot 2 :** les brouteurs (herb ≥ 0,5, graze > 0) ingèrent désormais une part de ce qu’ils broutent (max 30 % de l’entretien avec des algues, 25 % de ce maximum avec le biofilm de base) : `broutage.test.ts`. Résistance inchangée ; sans aucune nourriture ni algue, ils meurent encore de faim. La compétition physique pour les particules (cory contre ancistrus) n’est testable que dans la boucle 3D (`behave.ts`), pas dans le moteur sans rendu : non mesurée. | Plusieurs graines, nourriture atteignable contre ingérée. |
| C17 aliments | **Corrigé (lot 1)** | Champ `nut` documenté comme coefficient relatif (non une fraction 0–1) ; PDF corrigé. La séparation énergie / protéines / lipides reste à faire. | Fait (documentation) |
| C18 fréquences d'incidents | **Confirmé (connu)** | 22 incidents, fréquences = conception ; coupure ~1 par mois non réelle. | Test de stabilité sur 15 jours, plusieurs graines. |
| C19 traitements | **Confirmé** | 2 produits génériques (`med_ich`, `med_bact`). Velours distinct ; pas de substances séparées. | Substances, cibles et risques séparés. |
| C20 nuisibles | **À vérifier** | Retraits manuels non relus ici. | Accessibilité, repousse. |
| C21 prix du sel | **Corrigé (lot 1)** | 22 € pour 5 kg (4,4 €/kg), au lieu de 2,20 €. Conditionnement (5 kg) inchangé ; l'équilibre économique n'est pas re-simulé. | Fait |
| C22 volumes | **À arbitrer** | Dimensions brutes : 45 / 144 / 330 / 585 / 1 020 L contre 40 / 120 / 250 / 500 / 1 000 annoncés ; le moteur calcule un volume réel (`tankVolumes`). Afficher les deux. | Doses calculées sur le volume d'eau réel. |
| C23 sentinelles | **Corrigé (lot 1)** | Champ explicite `wearless` pour le couvercle et l'osmoseur (plus de milliard d'heures) ; usure, panne, tableau de bord et fiche produit l'utilisent. | Fait |
| C24 équilibrage | **À faire** | Missions 15 / 60 / 180 € non équilibrées ; budgets 1 200 à 4 000 € non simulés. | Simulation de parcours par budget. |
| C25 sauvegardes | **Partiel** | Copies de secours, validation, migrations par révision, export/import avec somme de contrôle, détection de conflit entre fenêtres (`core/store.ts`) ; testés. Restauration depuis un fichier corrompu : testée en partie. | Ancienne sauvegarde migrée, import corrompu rejeté. |
| C26 autorité unique | **Partiel** | Conflit de révision entre fenêtres ; second écran en lecture seule. Double clic sur un achat et deux onglets : non testés. | Deux fenêtres + double clic = une opération. |
| C27 chargement des modèles | **À vérifier** | Les poissons chargent leurs GLB par espèce présente (≈ 116 fichiers dans le bac de démonstration) ; mesures mémoire jamais faites. | Bac vide / 60 L / grand récif : réseau et mémoire. |
| C28 LOD 1 et 2 | **Confirmé** | Non utilisés (+≈ 320 Mo) ; seul le niveau 0 est chargé. | FPS et mémoire avec bascule. |
| C29 mesures réelles | **Confirmé** | Jamais mesuré sur un vrai PC 4K ni un téléphone. À faire par Lucas ou sur son matériel. | 1080p / 1440p / 4K, 30 et 60 i/s. |

## Améliorations A01–A32

| ID | État | Remarque |
|---|---|---|
| A01 ressources trophiques | Absent | Pas de biofilm ni de copépodes consommables. |
| A02 nourrissage ciblé | Partiel | Nourrissage en 3D avec particules ; pas de dépôt ciblé ni de pipette. |
| A03 stades de vie | Partiel | Jeune → adulte ; pas de sénescence distincte. |
| A04 reproduction approfondie | Partiel | Pontes, œufs, éclosion, garde ; pas de larves ni de nourriture des jeunes. |
| A05 personnalité | Partiel | Néon seulement (`persona`). |
| A06 généalogie | Absent | |
| A07 aquarium de bureau | Partiel | Mode fond d'écran 4K, second écran ; pas d'intégration derrière les icônes. |
| A08 projet et devis | Absent | |
| A09 à A11 installation et démarrages | Partiel | Guide en 11 étapes, cycle simulé ; remplissage partiel et préparation séparée à vérifier. |
| A12 réception et acclimatation | Partiel | Commandes livrées, provenance sanitaire ; acclimatation à vérifier. |
| A13 atelier de tests | Partiel | Réactifs consommables (`rg_*`) ; précision et étalonnage non modélisés. |
| A14 assistant débutant | Partiel | Guide non bloquant, conseils statiques. |
| A15 plantes | Partiel | Biomasse, taille ; stolons et carences visibles à vérifier. |
| A16 algues | Partiel | Vertes, diatomées, cyanobactéries ; pas de gradation spatiale. |
| A17 microfaune | Absent | |
| A18 coraux vivants | Partiel | Croissance, polypes, blanchiment, perte de tissu ; pas de compétition spatiale. |
| A19 associations | Partiel | Clown–anémone et gobie–pistolet (13 déc.) ; l'anémone ne se déplace pas. |
| A20 éditeur 3D | Partiel | Déplacer / retourner / retirer, Maj + glisser et appui long ; pas de rotation, d'annulation ni de couches. |
| A21 vues techniques | À vérifier | Le champ de courant existe ; pas de vue dédiée. |
| A22 plusieurs aquariums | Partiel | Moteur multi-bacs ; interface 3D mono-bac. |
| A23 messagerie et SAV | À vérifier | SAV et pièces détachées existent ; pas de boîte de messages. |
| A24 activités facultatives | Partiel | Vente d'alevins et de boutures, réputation. |
| A25 à A28 | Absent / Partiel | Journal annoté et export : partiel ; photos, carnet naturaliste, concours, laboratoire : absents (pages d'attente). |
| A29 maintenance avancée | Partiel | Usure, garantie, pièces ; planification à vérifier. |
| A30 secours et vacances | Partiel | Panneau Vacances avec prévision ; pas d'onduleur au catalogue. |
| A31 accessibilité | À vérifier | |
| A32 compagnon iPhone | Absent | Transfert par code seulement. |

## Lot 1 : réalisé le 13 déc. (310 tests passent)
C01 à C04, C17, C21 et C23 sont traités (voir lignes ci-dessus). Le texte suivant est le lot tel qu'il avait été proposé.

## Lot proposé en premier (petit, vérifiable, sans arbitrage artistique)
1. **C23** : remplacer les durées de vie sentinelles par un état explicite « sans usure ».
2. **C17** : documenter ou renommer le champ nutritif (je corrige aussi le PDF).
3. **C21** : prix du sel marin après vérification du conditionnement.
4. **C01 à C04** : modes de reproduction (sous-types de ponte), un test par espèce. Cela touche le moteur de reproduction : à faire avec des tests sur plusieurs graines.

Les points C05, C07, C22 et C08 pour les anciennes sauvegardes demandent une décision de Lucas.
