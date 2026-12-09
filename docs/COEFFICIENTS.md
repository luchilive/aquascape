# Horloges et coefficients de simulation

Tous les coefficients sont des **approximations de jeu**, pas des données mesurées, sauf indication contraire.

## Horloges (`src/core/types.ts`, `TIME_SCALES`)
| Échelle | physique | biologie | métabolisme | bactéries | Usage |
|---|---|---|---|---|---|
| `fast` (défaut actuel) | ×8 | ×60 | ×2 | ×1 | 1 min réelle = 1 h d'aquarium. Plafond d'absence de 7 jours conservé. |
| `real` | ×1 | ×1 | ×1 | ×0,3 | Temps réel. Aucun plafond. |
| `hybrid` (expérimental) | ×6 | ×6 | ×2 | ×0,3 | Cible V2. Aucun plafond. |

- **physique** : chaleur, évaporation, échanges gazeux. **biologie** : croissance, vieillissement, plantes, algues, bactéries, reproduction. **métabolisme** : faim, digestion, excrétion. **bactéries** : facteur de croissance des nitrifiants.
- Le facteur ×2 du métabolisme (hybride et rapide) est un choix de gameplay : un nourrissage par jour réel doit suffire. La nourriture entre en temps réel, la matière excrétée suit la matière ingérée.
- Vérifié : sans poisson, le cycle de l'azote est identique en jours d'aquarium à ×1 et ×6 (20,7 j dans les deux cas, pic de nitrites 9,2). Non vérifié : cohérence du métabolisme, de la croissance et du vieillissement entre échelles.
- Pas de simulation : 1 s en ligne ; 60/120/240 s hors ligne (jusqu'à 600 s, au plus ~400 000 pas par rattrapage). Coût mesuré ~0,03 ms par pas et par bac.

## Coefficients principaux (`src/sim/step.ts`)
- Nitrification : AOB 0,075 et NOB 0,06 par heure de biologie × `bact` ; oxydation limitée par température, pH et O₂. Consommation d'O₂ 3,43 + 1,14 = 4,57 g O₂ par g N ; alcalinité 0,4 °dKH par mg N (7,14 g CaCO₃ par g N).
- Dénitrification : 0,0011 × `denitPot` par heure de biologie (export documenté NO₃ → N₂) ; alcalinité +0,2 °dKH par mg N.
- Algues vertes : stock d'azote 150 mg N par m² de paroi et de sol à 100 % de couverture (≈ 2 g de matière sèche à 7 % d'azote). Valeur de jeu.
- Détritus : 7 % d'azote ; phosphate 1,2 % × 3,07.
- Évaporation : 0,11 L/h par m² × (1 + 1,3 × agitation) × (T/25)² ; chaleur latente 675 W·h/L (valeur de jeu).
- Sol technique : capacité exp(−âge/6000 h), échange d'ions KH/Ca/Mg ; non validé contre des mesures.
- Dissolution des roches : formule de jeu fonction du pH, du CO₂ et de la surface ; stœchiométrie CaCO₃ respectée (`caco3Exchange`).
- Tests d'eau : biais persistant par appareil (σ de 3 à 8 % selon le kit, 0,04 pH) + résolution propre au kit.

## Approximations connues
Mélange parfait ; pH calculé par le système carbonate sans acides organiques détaillés ; dénitrification et algues non limitées par l'oxygène local ; autopilote du bac de démonstration (dosage KH/GH) non validé sans aide ; coefficient bactérien 0,3 réglé pour viser un cycle de plusieurs semaines, jamais confronté à des mesures.
