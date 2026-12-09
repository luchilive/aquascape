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
- **Coupure de courant** : rare (environ une tous les 50 jours en moyenne), 1 à 14 h, tout le matériel s'arrête (filtration, chauffage, éclairage, pompes, ATO, distributeur), le courant et la température évoluent en conséquence, journal au début et à la fin. Pas d'onduleur dans le jeu. 2 tests (`src/sim/outage.test.ts`).
- **Tableau de bord** : chaque alerte affiche maintenant une cause probable et un geste, déduits de l'état du bac (cycle non établi, filtre arrêté, matériel en panne, charge en poissons, nombre de plantes, chaleur, coupure en cours).
