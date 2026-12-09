# Corrections de fiches proposées — issues de la V4 de ChatGPT (9 déc. 2026)

**Statut (9 déc. 2026) : décision de Lucas « tout en A », appliquée partiellement dans `src/data/species.ts`.**

Appliqué (valeur de la source, statut toujours « provisional ») : piranha volume 500 → 1 300 L et taille 25 → 35 cm ; oscar volume 400 → 540 L ; chirurgien jaune volume 600 → 680 L ; scalaire volume 250 → 200 L ; chirurgien bleu durée de vie 20 → 13 ans ; guppy température min 22 → 20 °C ; lysmata température max 28 → 27 °C.

NON appliqué, car « A » désignerait un maximum ou une plage ambiguë, et la V4 elle-même interdit de les prendre pour une moyenne : tailles oscar et scalaire (plusieurs sources divergentes), durée de vie chirurgien jaune (41 = maximum sauvage), oscar, cardinal et guppy (maximum ou source unique), température du cory (sources en désaccord), néocaridine (12 °C = variété commerciale), règle pH/GH. Ces lignes restent à trancher.

Source : `AquaScape_Fiches_Especes_V4.json` (ChatGPT, « non validé », ND quand les sources divergent). Les valeurs proposées ne sont que des valeurs que les sources citées contiennent déjà : aucune n'est inventée. Quand les sources se contredisent, la proposition le dit.

Conséquence technique à connaître : `minL` (volume minimum) déclenche du stress si le bac est plus petit (`src/sim/fish.ts:122`, jusqu'à +25 de stress). Relever un `minL` rend l'espèce plus difficile à garder dans les bacs existants.

Légende : **A** = adopter la valeur de la source · **B** = garder la valeur du jeu · **C** = autre (voir note).

## 1. Écarts nets (une source claire)

| Espèce | Champ | Jeu | Source(s) | Proposition | Décision |
|---|---|---|---|---|---|
| Piranha rouge | volume minimum | 500 L | 1 296 L (Seriously Fish, base 240 × 90 cm, groupe) | **A** — 1 300 L. Rend le piranha réservé aux très grands bacs : à valider côté progression. | ☐ A ☐ B ☐ C |
| Oscar | volume minimum | 400 L | 540 L (Seriously Fish, 150 × 60 cm, adulte seul ; plus pour un couple) | **A** — 540 L | ☐ A ☐ B ☐ C |
| Chirurgien jaune | volume minimum | 600 L | 681 L (Saltcorner, 180 gal US) ; 300 L (OATA, individu < 20 cm, non transposable à l'adulte) | **A** — 680 L | ☐ A ☐ B ☐ C |
| Scalaire | volume minimum | 250 L | 200 L (Seriously Fish, 100 × 40 × 50 cm) ; hauteur ≥ 50 cm | **C** — 200 L minimum + noter la hauteur de bac 50 cm. 250 L reste valable comme « confortable ». | ☐ A ☐ B ☐ C |

## 2. Écarts à trancher par un choix de conception (sources en désaccord)

| Espèce | Champ | Jeu | Ce que disent les sources | Proposition |  Décision |
|---|---|---|---|---|---|
| Piranha | taille adulte | 25 cm | 35 cm (SF, maximum SL) ; 50 cm (FishBase, maximum SL). Aucune taille « habituelle en aquarium » n'est fournie. | **C** — passer à 30 cm : au-dessus du jeu actuel, sous les maxima. C'est une décision de conception, pas une valeur sourcée. | ☐ A (35) ☐ B ☐ C (30) |
| Oscar | taille adulte | 30 cm | 24 cm (FishBase, taille commune, hors captivité) ; 35 cm (SF, max SL) ; 45,7 cm (FishBase, max TL) | **B** — 30 cm est dans la fourchette ; préciser « longueur totale ». | ☐ A ☐ B ☐ C |
| Scalaire | taille du corps | 12 cm | 10,5 cm (FishBase, max TL indiqué) ; 15 cm (SF, max SL) ; hauteur avec nageoires ≥ 20 cm | **B** — 12 cm est entre les deux ; préciser « corps sans nageoires » et prévoir 20 cm de hauteur pour le modèle 3D. | ☐ A ☐ B ☐ C |
| Chirurgien bleu | durée de vie | 20 ans | Animal Diversity Web se contredit : typique captif 8–12, moyenne du tableau 12–14, plage 8–20, maximum sauvage > 30. | **C** — 13 ans, confiance basse (milieu de « 12–14 »). Ne pas toucher au volume (1 000 L) : aucune source spécifique fiable pour le réduire. | ☐ A (13) ☐ B ☐ C |
| Chirurgien jaune | durée de vie | 25 ans | 41 ans = maximum sauvage observé (Claisse et al.), pas une moyenne. | **B** — garder 25. | ☐ A ☐ B ☐ C |
| Oscar | durée de vie | 12 ans | 10–20 ans (une seule source) | **B** | ☐ A ☐ B ☐ C |
| Cardinal | durée de vie | 4 ans | 5 ans moyenne captive (une source) ; ≈ 1 an en nature ; 10 ans maximum captif | **B** | ☐ A ☐ B ☐ C |
| Guppy | durée de vie | 3 ans | 5 ans = maximum naturel (AnAge), pas une moyenne | **B** | ☐ A ☐ B ☐ C |

## 3. Températures et plages chimiques (maintenance, pas seuils de mort)

| Espèce | Jeu | Sources | Proposition | Décision |
|---|---|---|---|---|
| Cory | 22–27 (idéal 25) | 21–27 (SF), 25–28 (Fishipedia), 22–27 (OATA, groupe) | **B** — recoupement 25–27 compatible avec l'idéal 25 | ☐ A ☐ B ☐ C |
| Guppy | 22–28 | 17–28 (SF), 20–28 (OATA) | **C** — borne basse à 20 °C (OATA, groupe guppys/mollys) | ☐ A ☐ B ☐ C |
| Lysmata | 24–28 | 20–27 (Saltcorner) | **C** — borne haute à 27 °C | ☐ A ☐ B ☐ C |
| Néocaridine | 18–28 | 12–28 (variété commerciale) | **B** | ☐ A ☐ B ☐ C |
| pH et GH, autres espèces | voir V4 | écarts de 0,5 à 1 unité, « maintenance conseillée » | **B** pour l'instant : ne pas resserrer ni élargir sans règle commune (plage tolérée ou plage conseillée ?) | ☐ règle à choisir |

## 4. Salinité : pas un vrai écart

ChatGPT donne des densités (SG 1,020–1,026), le jeu des ‰ (30–37). Les « écarts de gravité haute » sur les 7 espèces marines viennent de la différence d'unité, pas d'une erreur du jeu. À faire : écrire l'unité du jeu et la température de référence dans les fiches. Aucune conversion n'est calculée ici.

## 5. Noms scientifiques

| Espèce | Nom du jeu | Nom signalé | Proposition |
|---|---|---|---|
| Cory | *Corydoras aeneus* | *Osteogaster aenea* (Catalog of Fishes, Seriously Fish) | garder l'ancien nom affiché, ajouter l'actuel comme synonyme |
| Néritine | *Neritina natalensis* | *Vittina natalensis* (OBIS) | idem |
| Ancistrus | *Ancistrus cirrhosus* | « cf. cirrhosus / sp. 3 » : forme commerciale non identifiée | afficher « Ancistrus sp. (cf. cirrhosus) » |

## 6. Ce qui reste hors de portée de la V4

- 18 fiches sur 19 sans taille, température ou pH tranchés : ChatGPT a répondu « ND » avec ses observations. Pour passer une fiche en « vérifié », il faudra des règles de choix (maximum ou taille habituelle ? SL ou TL ? maintenance ou tolérance ?).
- Les 74 sources n'ont pas été rouvertes une à une par Claude. Les URL et les extraits sont ceux de ChatGPT.
- Les compatibilités de la V4 sont des inférences de conception selon ChatGPT lui-même.

## Prochaine étape après tes décisions

1. Appliquer les lignes cochées dans `species.ts` (valeurs) et `knowledge.ts` (provenance + statut `provisional`, jamais `verified`).
2. Relancer les tests (`npm test`) et vérifier que la communauté de démonstration reste stable.
3. Ajouter les règles de mesure (SL/TL, plage conseillée) à la documentation.
