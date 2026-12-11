# Analyse du moteur au regard du « Référentiel Incidents, maladies et maturation » (11 décembre 2026)

Document de référence : [REFERENTIEL_INCIDENTS_EAU_DOUCE_MER.md](REFERENTIEL_INCIDENTS_EAU_DOUCE_MER.md) (statut du référentiel : **non validé scientifiquement**, aucune fréquence ni dose n'y est donnée).
Cette analyse **ne modifie pas le moteur**. Elle sépare ce qui a été **mesuré** (simulations lancées pour cette analyse), ce qui a été **lu dans le code**, et ce qui n'a **pas été vérifié**.

## 1. Mesures (graines fixes, bac de démonstration + soin automatique, temps de bac ×60)

| Mesure | Résultat |
|---|---|
| 16 bacs d'eau douce et 16 bacs de mer, bien entretenus, 6 mois de bac chacun (échantillonnage toutes les 15 jours de bac) | **0 maladie observée, 0 appareil en panne observé, 0 mort hors vieillesse.** Seule alerte : 4 coupures de courant en mer (aucune en eau douce) |
| Même mesure sur 45 jours réels (≈ 7 ans de bac) : morts | Presque uniquement « vieillesse » (effet de l'échelle ×60, déjà connu) ; en mer, quelques morts par asphyxie et prédation d'une demoiselle par un gramma (compatibilité, pas incident) |
| 30 achats de 8 cardinaux (espèce très sensible) dans un bac mûr, soin automatique, 8×6 h réelles (≈ 2 mois de bac) | **27 achats sur 30 contenaient au moins un porteur invisible** ; une seule épidémie (39 poissons malades sur 42 dans ce bac), 7 morts « points blancs » |
| 30 achats de 8 guppys | 13 achats avec porteur, **0 maladie** ; 75 morts, **toutes par prédation** (« dévoré ») : incompatibilité du bac de démonstration, pas un incident |
| 30 achats de 4 poissons-clowns en mer | 7 porteurs, 0 maladie, 0 mort |

Limites : bac de démonstration idéalisé (aucun achat pendant les 6 mois, soin automatique parfait), 16 à 30 répétitions, graines non indépendantes à 100 %. Ces mesures **soutiennent** « un bac mûr et entretenu reste stable » mais ne le **prouvent** pas pour un joueur réel (négligence, achats répétés, plusieurs bacs).

## 2. Les règles fondamentales demandées

| Règle | État | Preuve |
|---|---|---|
| Maladies et pannes pas constantes | **Tenue** pour un bac entretenu | mesure §1 |
| Bac mûr entretenu stable | **Tenue** (même réserve) | mesure §1 |
| Algues / biofilm au démarrage naturels | **Partielle** : algues vertes de surface et eau verte modélisées par lumière et nutriments ; ni biofilm, ni diatomées, ni succession | code `step.ts` (`algaeG`, `algaeW`) |
| Mer : passagers clandestins et nuisibles avec pierres vivantes et coraux | **Absent** | aucun organisme introduit par les pierres vivantes (`liveRock` ne compte que la capacité bactérienne et la dénitrification) ; aucun nuisible de corail |
| Chaque problème a une cause identifiable | **Partielle** | les morts portent une cause (asphyxie, ammoniac, famine, « points blancs », dévoré…) ; un agent parasitaire n'existe que dans l'eau d'un bac qui a eu un porteur ou un malade (pas de génération spontanée) ; la pourriture des nageoires apparaît sans agent, sous conditions (stress > 55 et nitrates > 55 mg/L ou détritus élevés) |
| Conséquences selon les actions du joueur | **Tenue en grande partie** | acclimatation (`acclimate`), traitements, entretien, matériel : effets calculés |
| Aucun coefficient scientifique inventé | **Partielle** | les médicaments sont marqués « paramètre de conception, confiance faible » (`meds.ts`) ; les coefficients de contamination et de maladie de `fish.ts` ne sont **ni marqués dans le code ni listés** dans `COEFFICIENTS.md` |

## 3. Chapitre par chapitre

Légende : ✅ couvert · 🟡 partiel · ❌ absent · ⚠ à corriger/examiner. « Lu » = vu dans le code ; je n'ai pas testé chaque ligne.

| § | Sujet | État | Constat |
|---|---|---|---|
| 01 | Équilibrage, pas d'infirmerie | ✅ | aucun quota ni tirage quotidien par poisson ; mesure §1 |
| 02 | Démarrage | 🟡 | cycle de l'azote modélisé et vérifié (≈ 20,7 jours, `COEFFICIENTS.md`) ; pas de voile bactérien, diatomées ni succession ; pierres vivantes sans ensemencement d'organismes ; pas de différence pierres sèches / vivantes autre que la capacité bactérienne |
| 03 | Qualité de l'eau | 🟡 | modélisés (lu) : NH3, nitrites, nitrates, phosphates, pH, KH, CO2, oxygène, chlore, température, salinité, tanins, choc à l'achat sans acclimatation. Non trouvés : sursaturation gazeuse, sulfure d'hydrogène, métaux lourds, silicates, cuivre hors médicaments, GH comme grandeur distincte de KH (non vérifié) |
| 04 | Signes visibles / rendu 3D | ❓ | eau verte liée à `algaeW` (lu) ; autres aspects (laiteuse, film, mousse, dépôts, vitres) non vérifiés dans le rendu |
| 05 | Algues | 🟡 | 2 variables (surface, eau) ; aucune typologie (diatomées, cyanobactéries, dinoflagellés, Bryopsis, Caulerpa, etc.) ; broutage pris en compte |
| 06–07 | Maladies | 🟡 ⚠ | **2 maladies seulement** : points blancs (nommés `ich` en eau douce, `cryptocaryon` en mer) et pourriture des nageoires. Aucune autre des 21 + 12 du référentiel (le référentiel demande de prioriser les plus pertinentes). Un agent parasitaire unique par milieu |
| 08 | Symptômes ≠ diagnostic | ❌ ⚠ | **contraire au référentiel** : la fiche du poisson et le tableau de bord affichent directement « Maladie : ich (gravité x %) » ; FishLab est « à venir » ; aucune hypothèse différentielle |
| 09 | Plantes, carences | 🟡 | croissance selon lumière, CO2, nutriments (lu) ; pas de carences spécifiques (fer, azote…), pas de fonte des Cryptocorynes |
| 10 | Coraux | ✅ | moteur de coraux fait cette session : blanchissement, rétraction, courant, lumière, nutriments, thermique ; **absents** : RTN/STN, brown jelly, agressions entre coraux, blessure de bouturage |
| 11 | Passagers clandestins | ❌ | aucun, en eau douce comme en mer |
| 12 | Invertébrés | 🟡 | coquilles du bernard-l'ermite, médicaments, choc à l'achat modélisés ; pas d'échec de mue, de dégradation de coquille ni d'aspiration par pompe. ⚠ le traitement antiparasitaire a une toxicité de 1 pour les invertébrés, avec dégâts proportionnels à la concentration (`400 × concentration × toxicité` dès 0,03) : mortalité quasi systématique si un invertébré est exposé ; le référentiel demande qu'elle ne le soit pas « dès qu'un médicament est utilisé » (l'antibactérien est à 0,12) |
| 13 | Pannes, usure | ✅ | durée de vie par type (`mtbf`), usure, colmatage, SAV, pièces, garantie, retours testés cette session ; pas de pannes séparées pour tous les appareils de la liste |
| 14 | Accidents, événements extérieurs | 🟡 | coupures de courant (une toutes les ≈ 30 jours en moyenne, durée tirée au hasard), retard et refus de livraison ; absents : canicule, fuite, rupture, tuyau débranché, poisson qui saute, produit ménager |
| 15 | Erreurs du joueur | ✅ | poissons trop tôt, surpopulation, suralimentation, acclimatation, incompatibilités : conséquences calculées (vérifié par les tests du moteur et les mesures) |
| 16 | Interventions | 🟡 | changement d'eau, conditionneur, médicaments (2), UV, SAV, réparation, quarantaine ; absents : charbon, résines, aquarium hôpital guidé, pièges, bouturage de sauvetage |
| 17 | Architecture du moteur | 🟡 | état évolutif de la maladie ✅ ; pas de génération spontanée de l'agent ✅ ; rattrapage hors ligne sans doubles tirages : testé cette session pour commandes et SAV, **non vérifié pour les maladies et pannes** ; regroupement des alertes par cause : **non vérifié** |
| 18 | Trois scénarios | 🟡 | absence de 15 jours : panneau « Mode vacances » + simulations (✅) ; corail ReefLand avec nuisible : ❌ (aucun nuisible) ; filtre d'occasion : ✅ (usure, panne, SAV, pièces) |
| 19 | Registre d'incidents | ❌ | pas de registre versionné et sourcé des incidents ; il existe un registre de savoir pour les espèces (`knowledge.ts`) |
| 20 | Validation | 🟡 | ce document en réalise une partie (bac mûr, achat contaminé) ; manquent les bacs jeunes de mer, l'absence de 15 jours préparée et non préparée, le multi-bacs |

## 4. Écarts à corriger, par priorité (aucun n'est encore touché)

1. **Contamination à l'achat** (`fish.ts`, `buyFish0`) : 9 % ou 22 % de porteurs par poisson, quel que soit le vendeur ; la quarantaine du bac n'a **aucun effet** (`t.quarantine ? 1 : 1`) ; les porteurs sont toujours invisibles. Mesuré : 90 % des achats de 8 cardinaux contiennent un porteur, mais une épidémie sur 30 seulement, car le stress faible d'un bac mûr la retient. Le référentiel veut une exposition liée à la provenance, une détection et une prévention possibles. Valeurs à marquer « gameplay ».
2. **Diagnostic** : remplacer l'affichage direct du nom de la maladie par des symptômes observables (points blancs, frottements, respiration rapide…) et des hypothèses, le nom exact n'apparaissant qu'après observation, test ou consultation (FishLab).
3. **Médicaments et invertébrés** : toxicité 1 avec dégâts quasi immédiats. À proportionner par produit et par taxon, sans mortalité systématique.
4. **Passagers clandestins** (mer d'abord) : vecteur obligatoire (pierres vivantes, bouture, plante), présence discrète, croissance seulement si conditions favorables, population faible possible, aucune infestation garantie.
5. **Algues de démarrage** : ajouter diatomées et biofilm (bacs jeunes), puis cyanobactéries ; chaque type lié à des causes de lumière, nutriments, temps.
6. **Maladies supplémentaires**, une par une et seulement pour les espèces jouables, avec agent, hôte, incubation « ND » si inconnue, et coefficients de jeu marqués.
7. **Marquage des coefficients** : lister dans `COEFFICIENTS.md` et commenter dans le code ceux de `fish.ts` (contamination, risque de maladie lié au stress, pourriture des nageoires), tous « paramètre de conception ».
8. **Événements extérieurs** manquants (canicule, fuite, poisson qui saute, produit ménager) : rares, tracés, jamais en cascade artificielle.

## 5. Ce qui reste à vérifier avant toute modification

- Rattrapage hors ligne pour maladies et pannes (pas de double comptage).
- Regroupement des alertes par cause (pas de spam), mode bureau.
- Aspects visuels du §04 dans le rendu 3D.
- GH, silicates, sulfure, sursaturation : présence ou non dans la chimie (non trouvés dans ma lecture, pas exclus).
- Efficacité réelle de la quarantaine (période de 21 jours suivie, mais sans effet sur la transmission).
