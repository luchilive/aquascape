# Vérification des fiches d'espèces — 9 décembre 2026

Méthode : recherche web ciblée sur Seriously Fish et FishBase (eau douce), FishBase et guides d'aquariophilie marine (mer). **Mise à jour (validation des sources)** : les 16 pages FishBase et les 10 pages Seriously Fish d'eau douce ont été téléchargées et lues ; les chiffres ci-dessous et dans `SPECIES_META` sont ceux des pages (confiance « high »). Les guides d'aquariophilie marine (confiance « low ») n'ont pas été ouverts. Les 16 fiches restent « provisional » car plusieurs champs n'ont aucune source (durée de vie, régime, comportement, reproduction). Les sources, URL et date sont enregistrées dans `SPECIES_META` (`src/data/knowledge.ts`) et visibles dans l'encyclopédie.

## Corrigé dans les données
| Espèce | Avant | Après | Raison |
|---|---|---|---|
| Néon bleu | 20–23–27 °C | 20–23–26 °C | max 25–26 °C selon les deux sources |
| Tétra cardinal | 24–27–30 °C | 23–26–29 °C | 23–29 °C (Seriously Fish), 23–27 °C (FishBase) |
| Ancistrus | 22–25–28 °C | 21–24–26 °C | 21–26 °C |
| Discus | 28–30–32 °C | 26–29–30 °C | 26–30 °C dans les deux sources |
| Piranha rouge | GH 2–15 | GH 2–12 | 2–12 dGH |
| Gramma royal | 24–26–28 °C | 22–25–27 °C | 22–26 °C (72–78 °F) |

## Écarts signalés, non modifiés (décision à prendre)
- **Tailles adultes** : néon 3,5 cm (sources 2,5–3,0 SL), cardinal 4,5 cm (3,0–3,5 SL), discus 17 cm (13,7–14 SL), piranha 25 cm (35 cm SL en aquarium, 50 cm max), clown 8 cm (≤ 11 TL). Les sources mélangent longueur standard (SL) et totale (TL) : à trancher avant de toucher aux masses.
- **Ancistrus** : les données d'aquarium concernent *Ancistrus* sp. « 3 » (ancistrus commun), pas *A. cirrhosus* (9,1 cm SL). Le nom scientifique est probablement à changer.
- **Durées de vie** non trouvées pour la plupart des poissons d'eau douce (néon 4 ans, cory 10 ans, rasbora 6 ans, etc.) ; confirmées seulement : oscar 10–20 ans, clown 12 ans, gramma 5–8 ans, tang bleu 8–20 ans. Tang jaune : 25 ans dans le jeu contre 10–20 ans en captivité.
- **Mer** : sources d'aquariophilie de qualité inégale ; salinité et pH marins viennent de guides, pas d'une base scientifique.
- **Reste non vérifié** : régime, comportement, agressivité, compatibilité, reproduction (nombre d'œufs, éclosion).

## Suite proposée
Ouvrir chaque page source et valider champ par champ pour passer des fiches en « verified » ; trancher SL/TL ; renommer l'ancistrus.

## Validation des pages (suite)
- Deux erreurs de ma première passe (issues des extraits de recherche) corrigées : taille du pseudochromis **6,3 cm TL** (et non 7,0 ; le jeu met 7) et température du gramma **22–27 °C** selon FishBase.
- Aucune durée de vie dans FishBase pour les poissons d'eau douce ; seul Seriously Fish donne l'oscar (10–20 ans). Clown : FishBase cite 12 ans en captivité (communication personnelle). Piranha et tang jaune : seulement des paramètres de croissance, pas de durée de vie.
- Pages non accessibles automatiquement : aucune pour les 26 pages lues ; les guides marins ne sont pas lus.
- Les 4 valeurs de salinité/pH marins du jeu (30–37 psu, pH 8,0–8,4) n'ont aucune source scientifique ici.
