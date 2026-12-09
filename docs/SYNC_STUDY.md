# Étude de synchronisation PC / iPhone (décision 15)

Rédigée le 9 décembre 2026. **Aucune implémentation, aucun service créé, aucun coût engagé.**

## Besoin
Même aquarium sur PC et iPhone, accès privé, authentification, sauvegardes fiables, pas de conflit, export indépendant du fournisseur, interventions de l'iPhone appliquées une seule fois, observation du même état (pas une vidéo), pas de moteur graphique côté serveur.

## Point de départ
La partie vit dans le navigateur de chaque appareil. Une partie bien remplie pèse environ 40 Ko (40 poissons). Un code de transfert manuel existe (secours). Les écritures sont protégées par révision entre fenêtres d'un même navigateur, pas entre appareils.

## Modèle de données recommandé, quel que soit le fournisseur
1. **Instantané versionné** de la partie (JSON compressé, ~10–40 Ko) + numéro de révision.
2. **Journal d'actions** (achat, nourrissage, intervention…) avec un identifiant unique par action : une action reçue deux fois n'est appliquée qu'une fois.
3. **Autorité unique** : un seul appareil fait avancer la simulation à un instant donné. L'autre lit l'état et envoie des actions. Le rattrapage hors ligne (déterministe, mesuré à ~4 s par an et par bac) permet à un appareil de reprendre un état ancien.
4. Conflits : révision attendue sur chaque écriture (déjà en place en local) ; en cas de divergence, l'utilisateur choisit entre les deux versions, jamais de fusion silencieuse.

## Options
| Option | Coût | Vie privée | Limites |
|---|---|---|---|
| A. Code de transfert manuel (existant) | 0 | totale | Manuel, pas de synchro continue. |
| B. Base hébergée avec authentification (par ex. une intégration du Marketplace Vercel, ou un autre service) | **À vérifier : offre gratuite ou payante, quotas, durée de rétention.** | Données chez un tiers, chiffrement de bout en bout possible | Compte à créer, secret à gérer hors dépôt, dépendance au fournisseur. Accord de Lucas requis avant toute création. |
| C. Pair à pair (WebRTC) avec signalisation | Faible ou nul | Bonne | Les deux appareils doivent être allumés ; NAT et iOS capricieux ; pas de reprise si le PC est éteint. |
| D. Fichier dans un stockage personnel de l'utilisateur (iCloud Drive, Dropbox) | 0 à l'utilisateur | Bonne | Pas d'écriture automatique depuis une PWA sans API dédiée ; synchro semi-manuelle. |

## Notifications quand l'application est fermée
Sur iPhone, les notifications push d'une PWA exigent : installation sur l'écran d'accueil, autorisation explicite, et un service d'envoi (donc une infrastructure serveur). Impossible sans l'option B. **Non promis.**

## Recommandation
Option B avec chiffrement côté client, **si et seulement si** Lucas accepte un service externe et son coût éventuel, après vérification des conditions actuelles du fournisseur (rien n'est supposé gratuit ou illimité). Sans cela : option A, éventuellement améliorée (lien de transfert, lecture de code par caméra).
Préalable technique, faisable sans service : stockage asynchrone (IndexedDB), journal d'actions rejouable, identifiants d'actions.

## Décision attendue de Lucas
Accepter ou non un service externe (et un budget maximum), pour que la Phase 5 puisse être planifiée.
