# BRIEF CODEX — Pack D — Accessoires et environnement (lots 13 et 14)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
Outils d’entretien et éléments d’immersion : meuble modulaire, tuyauterie, câblage, pièces.

## Périmètre (extrait du registre, 28 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `tool_net_fine` | tool | Épuisette fine | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_net_coarse` | tool | Épuisette large | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_siphon_gravel` | tool | Siphon avec cloche de nettoyage du sol | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_scraper_blade` | tool | Raclette à lame | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_algae_magnet` | tool | Aimant nettoyeur (2 pièces) | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_tweezers_long` | tool | Pince d’aquascaping | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_scissors_curved` | tool | Ciseaux courbes | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_pipette` | tool | Pipette | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_bucket` | tool | Seau 10 L | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_hose` | tool | Tuyau | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_thermometer` | tool | Thermomètre | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_test_kit` | tool | Coffret de tests colorimétriques + éprouvettes | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_medicine_bottle` | tool | Flacon de traitement (3 étiquettes) | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `tool_transport_bag` | tool | Sac de transport (translucide) | 20 | 2500/1000/300 | 512² ou 1024² | P3 | E-OUTILS |
| `breeder_box` | equipment | Pondoir suspendu / boîte d’élevage | 20 | 3000/1200/400 | 1024² | P3 | E-PONDOIR |
| `snail_trap` | equipment | Piège à escargots | 10 | 1500/600/200 | 512² | P3 | E-PIEGE |
| `quarantine_tank_kit` | tank | Kit bac de quarantaine (bac nu, filtre à mousse, cache) | 40 | 3000/1200/400 | 1024² | P3 | E-CADRE |
| `env_tank_materials` | environment | Jeu de matériaux de bac (verre, silicone, cadres noir/blanc/inox, joints) | 0 | — | 4 jeux 1024² | P2 | E-BAC-PARAM |
| `env_tank_trim_kit` | environment | Kit de pièces de bac (renforts, coins, charnières, couvercles) | 0 | 8000/3000/1000 | 1024² | P2 | E-BAC-PARAM |
| `env_cabinet_chene` | environment | Meuble modulaire — chene | 0 | 12000/5000/1500 | 1024² partagée | P2 | E-MEUBLE |
| `env_cabinet_blanc_moderne` | environment | Meuble modulaire — blanc_moderne | 0 | 12000/5000/1500 | 1024² partagée | P2 | E-MEUBLE |
| `env_cabinet_acier` | environment | Meuble modulaire — acier | 0 | 12000/5000/1500 | 1024² partagée | P2 | E-MEUBLE |
| `env_cabinet_rack_fishroom` | environment | Meuble modulaire — rack_fishroom | 0 | 12000/5000/1500 | 1024² partagée | P2 | E-MEUBLE |
| `env_plumbing_kit` | environment | Kit de tuyauterie (PVC, coudes, tés, vannes, passe-cloisons, durite) | 0 | 6000/2500/800 | 512² | P3 | E-PLOMBERIE |
| `env_cable_kit` | environment | Câblage : prises, multiprise, fiches ; câbles générés par courbe | 0 | 3000/1200/400 | 512² | P3 | E-PLOMBERIE |
| `env_light_hardware` | environment | Fixations d’éclairage : câbles de suspension, rails, bras | 0 | 3000/1200/400 | 512² | P3 | E-PLOMBERIE |
| `env_room_salon` | room | Pièce — salon contemporain | 0 | 120000/60000/25000 | jeu de textures 2048² + cubemap 256² | P3 | E-PIECE |
| `env_room_fishroom` | room | Pièce — fishroom (racks, bacs multiples) | 0 | 120000/60000/25000 | jeu de textures 2048² + cubemap 256² | P3 | E-PIECE |

## Règles propres à ce pack
- **Pas de GLB de bac entier** (dimensions variables) : matériaux et pièces modulaires uniquement.
- Outils : origine à la poignée, 1 LOD, ≤ 2500 triangles.
- Meuble : pièces emboîtables aux dimensions standard (60/80/100/120/150 cm) ; portes avec pivot à la charnière.
- Pièces entières : P3, ≤ 12 Mo chacune ; ne démarrer qu’après accord sur le meuble.
- Les filtres, décantation et groupe froid existent déjà : **ne pas les refaire**.

## Ce que fait Claude Code
Claude Code fournit : animations d’action, bac paramétrique, affichage du matériel existant, vue extérieure.

## Règles communes (toutes obligatoires)
- Tu travailles **uniquement** dans `public/models/` (livraison) et `tools/models/` (sources). Tu ne touches ni à `src/`, ni à `docs/`.
- Contrats : `docs/CODEX_PROMPT_3D.md`, `docs/PROMPT_CODEX_CAMPAGNE_2.md`, `docs/CONTRAT_INVERTEBRES_CORAUX.md`, **`docs/CONTRATS_TECHNIQUES_CAMPAGNE_3.md`** (prioritaire pour les nouvelles familles).
- Format : GLB + Meshopt + KTX2, 1 unité = 1 cm, +Y haut, +Z avant, un fichier par LOD, `manifest.json` complet avec empreintes `sha256`.
- **Photos de référence** : cherche des références réelles pour chaque élément (photo, schéma scientifique) ; consigne la source (titre, auteur, licence) dans le manifeste (`provenance`). Ne copie aucune texture ni image protégée.
- **Aucun coefficient scientifique inventé.** Si une dimension, une couleur ou un comportement n'est pas sourcé, étiquette-le « paramètre de conception ».
- Les estimations de poids et de triangles du registre sont des **cibles** ; si tu les dépasses, signale-le dans le rapport au lieu de forcer.
- **Qualité avant quantité** : si un élément n'atteint pas la qualité attendue, livre moins et dis-le. Ne déclare rien « terminé » sans preuve : validation glTF, manifeste, planche de présentation (3 distances, vue de face/profil/dessus), rapport des écarts.
- Livraison : une archive par lot + `SHA256SUMS` + `LIVRAISON.md` listant ce qui est fait, ce qui ne l'est pas, les écarts au contrat, les points à vérifier par Claude Code dans le jeu.
- Tu n'inventes pas d'espèces ni d'identifiants : tu utilises exactement les `id` du registre `docs/REGISTRE_ASSETS_CAMPAGNE_3.json`.
- Rien n'est lancé tant que Lucas n'a pas validé le plan (`docs/PLAN_CAMPAGNE_3.md`).

## Ordre de livraison conseillé
1. Un **pilote** de 1 à 3 éléments P1 avec planche, pour validation avant le reste.
2. Le reste des P1 par lots de 5 à 10.
3. Les P2 puis P3 seulement si Lucas valide.
