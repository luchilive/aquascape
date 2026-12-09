# Limites, bugs connus et suite (2026-12-08)

## Limites du prototype v0.1
- 15 espèces (10 douce, 6 mer), reproduction réellement simulée pour le guppy seulement.
- Eau de mer : modèle simplifié (pas de coraux/invertébrés, pas de dosage Ca/Mg continu).
- Pas d'invertébrés, de maladies supplémentaires, ni d'événements météo/pannes de courant.
- Meuble technique peu détaillé ; fish sprites petits à basse résolution pixel.
- Audio minimal (ambiance, bulles, éclaboussures).

## Bugs / points à surveiller
- Réglage fin de l'équilibre pH eau douce (CO2 de fond) à valider sur de longues durées.
- Cadrage initial en portrait à affiner selon les tailles de bac.
- Pas encore de test automatisé de l'UI ; vérification manuelle sur Safari iPhone réel à faire.

## Suite proposée
1. Pixel art plus abouti : sprites poissons dessinés à la main, dithering du brouillard, palette limitée.
2. Plus d'espèces et de comportements (reproduction œufs/bouche), maladies, quarantaine guidée.
3. Récif complet : coraux, invertébrés, dosage, écumeur détaillé.
4. Tutoriel interactif, objectifs, mode défi.
5. Notifications push (PWA) pour alertes hors ligne.

## Tests longue durée (2026-12-08, `src/sim/long.test.ts`)
Scénarios automatisés, sans navigateur : 52 semaines de rattrapage hors ligne (eau douce et récif) avec entretien automatique, absence de 30 jours plafonnée à 7 jours, bac sans entretien pendant 60 jours, déterminisme à graine fixe. Contrôle à chaque semaine : toutes les valeurs de l'eau, des bactéries et des poissons sont finies et dans des bornes physiques.
Trouvé et corrigé :
- Le bac d'eau douce de démonstration n'était jamais complété : le niveau tombait sous 40 % en 2 semaines, le chauffage sortait de l'eau et la température chutait à 17 °C. L'entretien automatique complète désormais le niveau.
- Le rattrapage hors ligne d'un bac autonome ne faisait passer l'entretien qu'à la fin : l'évaporation (temps physique ×8) concentrait le sel jusqu'à 93 ‰. Le rattrapage passe maintenant l'entretien toutes les 6 h simulées (`simulateWithCare`).
- Les tanins n'avaient pas de plafond (21 après 60 jours sans eau) : saturation à 8.
À savoir : 365 jours réels = 60 ans biologiques (×60) ; les poissons meurent donc naturellement de vieillesse sur un an, sans rempoissonnement. Une absence de 7 jours sans entretien tue tout le bac de démonstration (famine, évaporation) : choix de mortalité du mode jeu, à rediscuter. Reste à faire : 24 h en temps réel dans un navigateur, mesure mémoire.

## Échelle de temps « temps réel » (2026-12-08)
Réglages > Échelle de temps : `real` (1 jour réel = 1 jour d'aquarium, croissance des nitrifiants ×0,3) ou `fast` (par défaut, 1 min réelle = 1 h biologique). Test `long.test.ts` : fishless cycle à 1:1 avec 2 mg/L d'ammoniaque tous les 2 jours → pic de nitrites ≈ J15, nitrates > 5 mg/L à J20, cycle bouclé vers J30 (réel : 3 à 6 semaines).
Bac peuplé en 1:1 (réglé) : le bac d'eau douce de démonstration tient 28 jours réels avec 40/40 poissons, pH ≈ 7,0, KH ≈ 3,7, 25 °C (test `long.test.ts`, graine fixe). Causes trouvées puis corrigées : cardinaux en eau trop dure (retirés), scalaires qui dévorent les néons (retirés du bac de démonstration : un scalaire adulte mange les petits tétras), poissons de fond affamés (l'automate alterne flocons, micro-granulés, pastilles et surgelé), alcalinité et GH épuisées par l'aquasoil (l'automate dose KH+/GH+ comme un aquariophile), portage de maladie aléatoire à l'achat (bac de démonstration en quarantaine, sans maladie).
Limites connues : testé sur 28 jours seulement, en eau douce ; le récif en 1:1 n'est pas validé ; un bac que le joueur peuple lui-même en 1:1 n'a pas été testé de bout en bout.

## Audit du référentiel d'aquariophilie (9 déc. 2026)

`src/sim/referentiel.test.ts` reprend les critères de recette du référentiel : conversions N→NO3/NO2/NH3, fraction NH3, relation KH/pH, saturation O2, changement d'eau 20 % (100 → 80 mg/L), évaporation avec sel conservé, appoint sans ajout de sel, absence de NaN et de stock négatif sur 7 jours, rattrapage pas fins vs grand pas.

- Écart corrigé : l'appoint (manuel et osmolateur) à l'eau du robinet ajoutait Ca/Mg/KH mais pas NO3/PO4.
- Fait ensuite (lot 2 du référentiel) : voir « Bilan d'azote, appareils, exposition » ci-dessous. Reste non couvert : schéma Physiology/Behavior séparé du moteur, corail réel (le helper `caco3Exchange` est prêt, il n'y a pas encore de corail dans le jeu).

## Couche de connaissances (référentiel §21)

`src/data/knowledge.ts` (version 1) : statuts `verified` / `provisional` / `unknown`, preuves (`Evidence`), taxon accepté et synonymes par espèce jouable, et un **catalogue de travail** de 49 taxons du référentiel (poissons, invertébrés, groupes de coraux) non activés. `validateKnowledge()` + `knowledge.test.ts` vérifient : une fiche par espèce jouable, pas d'id dupliqué, taxon identique à `species.ts`, rien de `verified` sans preuve, aucun taxon du catalogue activé.
Seuls néon et cardinal sont `verified` (d'après le référentiel). Aucune fiche n'a de seuil létal inventé. Pour activer un taxon : compléter une `SpeciesDef`, créer sa fiche `SPECIES_META`, puis le retirer du catalogue.
Pas encore fait : import JSON versionné avec migrations, journal des modifications, fiches Physiology/Behavior séparées du moteur.

## Bilan d'azote, appareils, exposition (référentiel §5, §17, §23-24)

- **Azote** : sans poisson, plante ni lumière, TAN+NO2+NO3 (en mg N) est conservé à 3 % près sur 72 h réelles. Correctif : l'évaporation concentrait NO3 mais pas TAN/NO2 (perte de matière) ; elle concentre maintenant tous les solutés non volatils.
- **Puits d'azote identifiés, non conservatifs** : (1) la dénitrification (export documenté NO3 → N2, ~2 %/h réelle à l'échelle rapide avec `denitPot` 0,29) ; (2) l'absorption par les algues vertes, qui retire du nitrate en continu même à saturation sans stocker l'azote dans une biomasse. Le second est un écart au référentiel (« ne pas masquer les erreurs de conservation ») : à traiter avec une biomasse d'algues explicite et un export par nettoyage.
- **CaCO3** : `caco3Exchange(mg/L)` (chem.ts) applique 1 mol CaCO3 = 1 mol Ca + 2 éq d'alcalinité ; la dissolution des roches et du sol l'utilise. Calcification corallienne : à brancher quand les coraux existeront.
- **Appareils** : l'incertitude est un biais persistant par appareil (`g.calib`, tiré une fois par partie) plus la résolution propre à chaque kit. Plus de bruit tiré à chaque lecture : deux tests sur la même eau donnent le même résultat. Les anciennes sauvegardes tirent leur biais à la première mesure.
- **Exposition** : tests vérifiant qu'un bac sans agent ne tombe pas malade, que deux bacs isolés ne se contaminent pas, et qu'un poisson porteur transféré apporte l'agent.

## Lot A Codex intégré (roches et bois)

`props.png/json` (111 sprites) sont branchés dans `TankView.drawItems` via `drawHardscapeAtlas` ; repli sur le rendu procédural si le cadre manque. Vérifié dans le navigateur (`/?wallpaper=1`) : roche et racine pixelisées, aucune erreur console. Non vérifié : les 10 matériaux dans toutes les tailles et le retournement (`flip`) en jeu, sur iPhone. Lots B à H de `docs/CODEX_PROMPT_LOT2.md` non livrés.

## Algues : azote conservé (écart du référentiel fermé)

Le film d'algues vertes est un stock d'azote : `algaeG × ALGAE_N_PER_M2 (150 mg N/m²) × (parois + sol)`. La croissance prélève du TAN puis du NO3 (et du PO4 au rapport N:P 7:1) ; le broutage et la mort rendent du TAN ; `cleanGlass` convertit l'azote retiré en détritus (7 % N) au lieu de le faire disparaître. L'ancien prélèvement continu de nitrate, même à saturation, est supprimé.
Test : bac éclairé, azote dissous + algues + détritus conservé à 4 % près sur 72 h (hors dénitrification). Le bac de démonstration à 1:1 (28 j) et les rattrapages d'un an passent toujours.
Effet attendu : les algues exportent moins de nitrate qu'avant, donc les changements d'eau pèsent plus dans le contrôle des nitrates. Non vérifié sur de longues durées avec un bac que le joueur gère lui-même.
