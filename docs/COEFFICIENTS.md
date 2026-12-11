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

## Maladies, contamination et agents (`src/sim/fish.ts`, `game.ts`, `step.ts`) — tous des paramètres de conception
Aucune valeur de cette section n'est une donnée scientifique ni une fréquence réelle : le référentiel des incidents (§17, §19) les déclare « ND ». Ils sont à régler par essais de jeu, pas à citer comme faits. Commentés dans le code au même endroit.

| Coefficient | Valeur | Où | Rôle |
|---|---|---|---|
| Porteur à l'achat, espèce très sensible (sensibilité > 0,7) | 22 % par poisson | `buyFish0` | contamination à l'achat, identique pour tous les vendeurs ; la quarantaine n'agit pas sur ce tirage mais sur le transfert (ligne ci-dessous) |
| Porteur à l'achat, autre espèce | 9 % par poisson | `buyFish0` | idem |
| Agent apporté par un transfert de malade ou de porteur | +0,25 | transfert entre bacs (`game.ts`) | dans l'eau du bac d'arrivée |
| Risque résiduel d'un porteur sain ayant fini 21 jours de quarantaine sans maladie | 30 % de ces +0,25 (`QUARANTINE_RESIDUAL`) | `game.ts` | la quarantaine réduit le risque sans l'annuler ; un malade visible apporte toujours 100 % |
| Poids de base de la contagion | 0,03 | `fish.ts` | risque minimal même sans stress, proportionnel à l'agent présent |
| Poids du stress dans la contagion | 0,55 × stress / 100 | `fish.ts` | le stress augmente le risque, ne crée pas l'agent |
| Multiplicateur d'un porteur | × 4 | `fish.ts` | un porteur tombe plus facilement malade |
| Gravité initiale | 0,08 (parasitaire), 0,1 (bactérienne) | `fish.ts` | |
| Pourriture des nageoires spontanée | stress > 55 et (nitrates > 55 mg/L ou détritus de sol par litre > 4), probabilité 0,015 par heure de biologie × sensibilité | `fish.ts` | syndrome multifactoriel sans agent désigné |
| Évolution de la gravité | +0,05 à +0,10 par heure de biologie selon le stress (×0,8 bactérienne) | `fish.ts` | |
| Guérison naturelle | −0,012 par heure de biologie si stress < 22 et gravité < 0,35 | `fish.ts` | |
| Dégâts de la maladie | à partir de gravité 0,4 : (gravité − 0,3) × 2,6 | `fish.ts` | |
| Agent relâché par un malade | +0,02 × gravité par heure de biologie | `fish.ts` | |
| Agent relâché par un porteur sain | +0,004 par heure de biologie | `fish.ts` | |
| Disparition de l'agent | −0,012 par heure de biologie (+ UV), −0,05 de plus sans poisson vivant | `step.ts` | |
| Toxicité des médicaments pour les invertébrés | 1 (antiparasitaire), 0,12 (antibactérien) | `data/meds.ts` | « paramètre de conception, confiance faible » ; l'antiparasitaire est jugé trop brutal (voir l'analyse) |

## Diatomées de démarrage (`src/sim/step.ts`) — paramètres de conception
Phénomène naturel des bacs jeunes (référentiel des incidents §02, §05), jamais obligatoire ni alarmant. Aucune valeur sourcée.
| Coefficient | Valeur | Rôle |
|---|---|---|
| Croissance | 0,004 × (PAR/70)^1,2 × nutriments × jeunesse × (1 − dépôt) par heure de biologie | lumière et nutriments, comme les algues vertes mais plus lent |
| Jeunesse du bac | exp(−âge / 720 h de biologie) | le dépôt s'efface avec la maturité (≈ 30 jours de bac) ; `bio.ageH` compte depuis la mise en eau |
| Pertes | 0,0015 par heure + 0,0036 × broutage | |
| Stock d'azote | 25 % de celui des algues vertes | prélevé sur TAN puis nitrates, rendu en TAN quand il disparaît ; le nettoyage des vitres le convertit en détritus |

## Aiptasia, premier passager clandestin marin (`game.ts`, `step.ts`) — paramètres de conception
Référentiel des incidents §11 : vecteur obligatoire, jamais garanti, population possiblement faible et stable. Aucune valeur sourcée.
| Coefficient | Valeur | Rôle |
|---|---|---|
| `AIPTASIA_INTRO_P` | 15 % par roche vivante posée | seul vecteur : roche vivante en eau de mer (jamais roche sèche, jamais eau douce) |
| `AIPTASIA_SEED` | 0,02 | population initiale |
| Croissance | 0,0035 × nutriments × (1 − pop) par heure de biologie | même indice de nutriments que les algues |
| Mortalité | 0,0012 par heure de biologie | l'équilibre dépend des nutriments : eau pauvre → extinction, eau moyenne → ≈ 0,38, eau riche → ≈ 0,58 (mesuré, no3 = 5 mg/L) |
| Gêne des coraux | −0,0004 de tissu vivant par heure à 100 %, au-delà de 30 % de population | compétition/irritation |
| Retrait manuel | −70 % | `removeAiptasia` |

## Canicule (`game.ts` : `HEATWAVE`, `heatwaveAt`) — paramètres de conception
Référentiel des incidents §14. Aucune valeur sourcée ; à ajuster ou à remplacer par une série climatique réelle si Lucas le décide.
| Coefficient | Valeur | Rôle |
|---|---|---|
| `yearP` | 35 % des étés (mesuré sur 200 ans : 20 à 55 % exigé par le test) | une canicule dans l'année |
| Début | jour 165 à 234 de l'année | été |
| Durée | 4 à 9 jours | |
| `add` | +5 °C sur la température de la pièce | bac d'eau douce de démonstration : +≈ 3 °C d'eau, aucun mort (une seule mesure) |
| Détermination | hachage de l'année : même résultat à chaque lecture | pas de double tirage au rattrapage hors ligne |

## Cyanobactéries (`src/sim/step.ts`, `game.ts` : `siphon`) — paramètres de conception
Référentiel des incidents §05. Relations **qualitatives** (déchets, lumière, eau peu brassée), aucune valeur sourcée.
| Coefficient | Valeur | Rôle |
|---|---|---|
| Croissance | 0,003 × (PAR/70)^1,2 × détritus × stagnation × (1 − pop) par heure de biologie | |
| Détritus | (détritus de sol par litre − 1,5) / 4, borné à 0..1 | aucun tapis sous 1,5 (unité du moteur) |
| Stagnation | 0,3 + 0,7 × part d'eau à moins de 2 cm/s (`flow.stagnant`) | l'eau brassée en réduit la croissance, sans l'annuler |
| Pertes | 0,0012 par heure de biologie | |
| Stock d'azote | 20 % de celui des algues vertes, prélevé sur le détritus du sol (7 % N), rendu à la disparition | |
| Siphonnage | −70 % du tapis | matière retirée du bac |
Mesuré (10 graines par milieu, 6 mois de bac, soin automatique) : eau douce 0 ; mer pic ≤ 0,025, sous le seuil de découverte (0,05).

## Escargots de plantes (eau douce) et vers plats (mer) — passagers clandestins (`game.ts`, `step.ts`) — paramètres de conception
Aucune valeur n'est sourcée ; ce sont des réglages de jeu. Les populations sont des fractions 0..1 d'une capacité sans unité.
| Paramètre | Valeur | Où |
| --- | --- | --- |
| Probabilité qu'une plante apporte des escargots | 12 % par plante, population initiale 0,02 | `SNAIL_INTRO_P`, `SNAIL_SEED` |
| Croissance des escargots | 0,004 × nourriture × (1 − pop) par heure de biologie | `step.ts` |
| Mortalité des escargots | 0,0008 par heure de biologie | `step.ts` |
| Nourriture des escargots | 0,25 + détritus au sol par litre / 12, plafonnée à 1 | `step.ts` |
| Broutage des algues | 0,5 × population, ajouté au broutage des poissons (le meilleur brouteur du catalogue ≈ 0,6) | `step.ts` |
| Retrait manuel des escargots | −70 % | `removeSnails` |
| Probabilité qu'une roche vivante / une bouture apporte des vers plats | 8 % / 10 %, population initiale 0,02 | `FLAT_INTRO_P_ROCK`, `FLAT_INTRO_P_CORAL`, `FLAT_SEED` |
| Croissance des vers plats | 0,005 × nutriments × (1 − pop) − 0,0015, le tout × pop, par heure de biologie | `step.ts` |
| Gêne des coraux | −0,0003 de tissu par heure à 100 %, au-delà de 30 % de population | `step.ts` |
| Retrait manuel / siphon | −60 % / −30 % | `removeFlatworms`, `siphon` |

## Échange de coquille du bernard-l'ermite (paramètres de conception, aucune donnée sourcée)
- Condition : au moins une coquille vide de rechange dans le bac (`t.shells`) ; le stock ne diminue pas (l'ancienne coquille reste sur place).
- Déclencheurs : croissance de 8 % depuis le dernier échange, ou probabilité 0,004 par heure de biologie (intervalle moyen ≈ 250 h de biologie, soit ≈ 42 h réelles en mode hybride).
- Sans coquille de rechange : aucun échange ; le comportement « tuer un gastéropode pour sa coquille » existant est inchangé.

## Roche par litre en eau de mer (conseil de construction assistée, pas un effet moteur)
- Règle empirique des aquariophiles marins : ≈ 1 à 2 livres de roche par gallon US, soit ≈ 0,12 à 0,24 kg/L ; décors aérés actuels : moins ; minimum cité ≈ 0,5 lb/gal ≈ 0,06 kg/L. Sources : forums et boutiques d'aquariophilie (reefbuilders.com, reef2reef.com, reefcentral.com), pas de données scientifiques ; conversion en kg/L faite par nous.
- Utilisation : étape « Poser de la roche » du guide (conseil, jamais bloquant ; fait dès 0,06 kg/L). Le moteur n'applique aucun coefficient de plus : la dénitrification et la surface biologique dépendent déjà de la masse de roche posée (`denitPot`, `bioSA`).

### Effet moteur : rendements décroissants de la roche vivante (paramètre de conception)
- `liveRock` et la part « roche vivante » de `denitPot` (`src/sim/tank.ts`, `derive`) passent par une saturation exponentielle : `eff = K·(1 − exp(−live/K))` avec `K = 0,24 kg/L × litres d'eau nets` (`ROCK_SAT_KG_L`). Presque linéaire loin du seuil (1 kg de plus = presque 1 kg de plus d'effet), plafonnée à K.
- **Origine du seuil** : haut de la règle empirique (2 lb/gal). **La forme de la courbe est de nous, sans donnée sourcée.** Ne touche pas à la roche morte ni à la surface bactérienne (`bioSA`).

## Vague de froid (référentiel des incidents §14) — paramètres de conception
- `COLDWAVE` dans `src/sim/game.ts` : 25 % des hivers en ont une, début entre le jour 10 et le jour 70 de l'année, durée 3 à 7 jours, −5 °C sur la température de la pièce. Déterminée par l'année (hachage), donc identique à chaque lecture et sans double tirage au rattrapage hors ligne, comme la canicule. **Aucune donnée sourcée.**
