# AquaScape — conception (2026-12-08)

## Décisions
- **Stack** : Vite + TS strict, DOM + Canvas 2D sans framework ; Vitest ; `sharp` pour les icônes ; service worker généré au build (précache versionné).
- **Direction artistique** : pixel art 3D. Le bac est rendu en basse résolution (1 pixel d'art = 3–4 px CSS) puis agrandi sans lissage ; profondeur par bandes z avec brouillard, décalage vertical, rayons, particules. UI à bords carrés, police monospace. Logos fournis par l'utilisateur = icône/favicon et splash.
- **Temps hybride** (`ACCEL`) : physique ×8, biologie ×60 (1 min réelle = 1 h de bac), métabolisme ×2. Rattrapage hors-ligne jusqu'à 7 jours (pas de 60/120/240 s). Jour/nuit sur l'horloge réelle.
- **Économie** : pas de monnaie premium ; 14 €/h réelle de revenu passif (aussi hors ligne) ; électricité facturée ; reventes partielles ; niveaux par XP débloquant espèces, matériel, bacs.
- **Son** : synthèse WebAudio (aucun fichier), désactivé par défaut.
- **Sauvegarde** : `localStorage` (`aquascape.save.v1`), autosave 15 s + `pagehide`, export/import JSON.

## Systèmes
- **Chimie** (`sim/chem.ts`, `sim/step.ts`) : système carbonate (pH = f(KH, CO2)), NH3/NH4 selon T et pH, GH, O2 selon T/salinité, échange gazeux, bilan thermique (chauffage, lampes, pompes, évaporation, thermostat), évaporation concentrant les sels.
- **Azote** : bactéries AOB/NOB logistiques sur surface colonisable, Monod avec facteurs T/pH/O2 ; chlore et traitements les tuent ; nitrification consomme KH et O2 ; dénitrification (sable profond, roche vivante). Nitrate/nitrite stockés en N, affichés en NO3/NO2.
- **Matériaux** : calcaire/aragonite/corail se dissolvent selon le pH, bois relâche des tanins, sols techniques tamponnent.
- **Plantes** : croissance limitée par lumière/CO2/nutriments, fonte ; **algues** sur vitres et eau verte.
- **Poissons** (`sim/fish.ts`, `sim/behave.ts`) : énergie intestin/réserve, croissance de von Bertalanffy, stress multi-facteurs, santé, maladies (points blancs, pourriture), vieillissement, reproduction (guppy), prédation et agressions statistiques (même résultat en ligne et hors ligne), comportement type boids 3D.
- **Courants** (`sim/flow.ts`) : grille 28×14 issue des jets, réflexions, obstacles, zones stagnantes ; vue technique pour les voir.
- **Tests d'eau** : kits à paliers + bruit ; valeurs exactes seulement avec sonde ou mode pédagogique.

## UI
Barre haute (bac, température/état, budget, niveau), dock : Nourrir, Aménager, Entretien, Eau, Boutique, Plus. Panneaux : boutique (poissons, plantes, substrats, roches, équipement, produits, nourriture), eau/tests/historique, entretien, réglages d'équipement, aquariums (achat, sur mesure, transfert), encyclopédie/succès/journal, guide « Mise en route », mode contemplation, rapport d'absence.
