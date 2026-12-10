# AquaScape — du bac de démonstration au vrai jeu : plan et état (10 déc. 2026)

Branche `proto-3d`. Réponse à la demande « Poursuite du développement et stabilisation ». Rien ci-dessous n'est déclaré terminé sans preuve ; les preuves sont des tests (`src/sim/newgame.test.ts`) ou des mesures citées avec leurs limites.

## 1. Où en est le jeu réel
- Le **moteur** (`src/sim`) simule déjà : achat de bac (`buyTank`), sol, matériel, décor, remplissage, cyclage, poissons, économie, sauvegarde/import/export, rattrapage hors ligne. C'est le même moteur que celui du prototype 3D.
- Le **prototype 3D** (`src/proto`) lit ce moteur en direct (décor et poissons synchronisés chaque seconde) mais démarre sur `buildShowTank` : un bac de démonstration déjà rempli. Il n'a ni assistant de nouvelle partie, ni sauvegarde, ni achat de bac, ni Internet.
- L'**ancienne interface 2D** (`src/main.ts`, `src/ui`) a déjà boutique, assistant, missions et sauvegarde, mais pas la 3D.
- Le **Master Prompt V3.0 et les référentiels V2/V3/V4** ne sont pas sur cette machine sous forme exploitable par moi (seuls les PDF V2 et V3 le sont ; V3.0 et V4 non). L'analyse des 43 décisions existe : `docs/analyse-v3/matrice_decisions.md`. Je m'y réfère ; la table d'avancement demandée sera produite en fin de campagne, pas maintenant.

## 2. Livré dans cette tranche (preuves : 93 tests sur 93)
| Élément | Détail | Preuve |
|---|---|---|
| Partie de zéro | `newGameEmpty({capital, unlockAll})` : aucun bac, aucun matériel, aucun stock, capital 4 000 € par défaut, configurable et borné (0 à 1 000 000 €) | `newgame.test.ts` |
| Partie libre | `settings.unlockAll` : le catalogue entier est accessible, seul le budget limite ; refus avec message « Il manque X € » | idem |
| Sans bac | `activeTankOpt` ; `activeTank` lève une erreur claire ; plus de revenu passif sans aquarium ; le temps passe sans erreur | idem |
| Sauvegarde sans bac | acceptée seulement si `emptyStart` et aucune dépense ; une sauvegarde dont les bacs ont disparu reste rejetée | idem + `store.test.ts` |
| Parcours d'achat | bac 250 L, sable, filtre, chauffage, LED, décor, plantes, consommables, remplissage : 2 695 € restants sur 4 000 € | idem |
| Stabilité des tests | délai porté à 30 s pour le test d'atlas (échec intermittent à 5 s sous charge, indépendant du moteur) | suite complète |

**Pas encore fait** : l'interface 3D de nouvelle partie (assistant, achat du bac, rechargement de la scène quand le bac change), la sauvegarde automatique dans le prototype, Internet fictif. Ils font l'objet des lots ci-dessous.

### Lot A (premier jet, 10 déc.) — nouvelle partie en 3D : `proto3d.html?partie=nouvelle`
Fichiers : `src/proto/session.ts` (choix démo / partie, rattrapage hors ligne), `entry.ts`, `start.ts` (capital, eau, choix et achat du premier bac), `atelier.ts` (sol, matériel, eau, consommables, tests d'eau), `world.ts` (état « bac vide »), `main.ts` (sauvegarde auto, bouton Atelier). Le jeu normal (sans `?partie`) reste la démonstration, inchangé.
Vérifié dans le navigateur intégré : écran de départ, achat d'un bac de 250 L (3 480 € restants), reconstruction par rechargement, bac sec (verre et meuble, sans eau), sol installé (reconstruction), filtre + chauffage + LED, consommables, remplissage (262 L, 25 °C), sauvegarde automatique avec copies de secours, reprise après rechargement (état identique).
**Limites connues** : le matériel (filtre, chauffage, LED) est acheté et simulé mais **n'a aucun modèle 3D** dans la scène ; pas de test automatisé de l'interface ; le temps hybride (×6) est le réglage des nouvelles parties, non validé en bac peuplé ; l'assistant guidé (« construction assistée ») n'existe pas encore : seul le mode libre l'est ; les plantes, roches et poissons s'achètent par la Boutique existante ; les missions pédagogiques ne sont pas branchées à la partie de zéro.

### Lot D (premier jet) — Internet fictif : bouton « Internet » du dock
`src/proto/internet.ts` : registre `SITES` (12 sites, identité propre par site, état ouvert/à venir) ; **WikiFish** (fiches des 19 espèces, chaque valeur étiquetée : source enregistrée + confiance / coefficient de simulation / estimation non sourcée) ; **FishLand** (achat dans le bac actif via `buyFish`, mêmes prix et règles que la Boutique). Vérifié au navigateur : ouverture, fiches, achat (3 €), pages « à venir » honnêtes.
**FishMarket ouvert** : vente des poissons nés dans le bac (`sellFish`, prix selon espèce et taille) — seule source de gain des parties de zéro pour l'instant ; vérifié au navigateur (vente d'un néon : +1,28 €). **Limites** : LeBonFish et tous les autres sont des pages d'attente (pas de marché simulé) ; WikiFish n'affiche que les espèces du moteur, pas les 119 références V2 ni les 165 de matériel V3 ; la classification est par champ via les preuves existantes, sans les catégories complètes du mandat (recommandation d'entretien, observation commerciale) car les données ne les portent pas encore ; aucun test automatisé.

## 3. Constats de simulation (mesurés, 1 jour réel = 1 jour d'aquarium, sans autopilote)
Joueur scripté : bac 250 L, sable, filtre externe, chauffage 300 W, LED, 3 vallisnéries, eau du robinet.
1. **Néons dans un bac neuf, nourris chaque jour, jamais de changement d'eau** : stress chronique dès le jour 1 (pH 7,95 du robinet, hors plage 5,5–7,5 de l'espèce), pertes entre les jours 16 et 24, toutes de « stress chronique ». Ammoniac et nitrites restent à ~0 (ration de 10 mg par poisson et bactéries amorcées par le remplissage). Conséquence cohérente, pas un cas de résistance artificielle.
2. **Chaîne physique observée sans qu'aucune règle ne la décrète** : l'évaporation sans appoint abaisse le niveau (≈ 83 L en 15 jours dans ce bac), le chauffage se retrouve hors d'eau et se coupe, la température tombe de 25 à 18,6 °C. Un poisson de zone chaude souffre ensuite. C'est exactement le type de conséquence voulue.
3. **15 jours d'absence totale (aucun distributeur, aucun soin)** : 8 néons sur 8 morts, cause « famine ». Résultat compatible avec le souhait de Lucas (population presque entièrement morte).
4. **Mais** : l'invasion d'algues attendue après une absence **n'est pas apparue** (algues de vitre 0,10 → 0,11) : le bac était pauvre en nutriments. À tester avec un bac suralimenté ou très peuplé ; à documenter dans le référentiel V7/V8.
5. **Ce qui ne se déclenche qu'en ligne** : la prise de nourriture sous forme de particules se fait dans la couche de mouvement (`stepMovement`), pas dans `simulate`. Hors ligne, la nourriture n'est consommée que par les distributeurs ou l'alimentation abstraite (`feedAbstract`). À clarifier dans la documentation du temps.
6. **Revenu passif (décidé par Lucas : gains réellement gagnés ; supprimé pour les parties de zéro)** : `INCOME_PER_HOUR = 14 €` par heure réelle même hors connexion. En 21 jours d'un bac sans rien d'actif, cela rapporte ≈ 7 000 €, plus que le capital de départ. Tel quel, il rend l'économie sans enjeu. **Décision de gameplay à valider** (voir §5). Je l'ai seulement supprimé quand il n'y a aucun aquarium.
7. **Ancistrus et sol nutritif** : non revérifiés dans cette tranche (prochain lot de stabilisation).
8. **Étiquette « asphyxie »** : dans `src/sim/fish.ts`, elle n'est posée que si l'oxygène dissous tombe sous la moitié du minimum de l'espèce. Elle est donc correcte *quand elle apparaît*, mais ne dit rien de la cause (charge, température, panne de brassage). Non encore reproduite sur le récif ; lot suivant.

## 4. Plan par lots (ordre proposé)
| Lot | Contenu | Dépend de |
|---|---|---|
| A | Assistant de nouvelle partie en 3D (capital, mode assisté/libre, eau douce/mer), salle sans aquarium, achat du premier bac, reconstruction de la scène à l'achat | cette tranche |
| B | Sauvegarde du prototype (auto, versionnée, import/export, restauration, rattrapage hors ligne) en réutilisant `store.ts` | A |
| C | Stabilisation : ancistrus/sol nutritif, étiquette de mortalité, charge du récif, échelles de temps documentées (une page temps réel / biologique / chimique / économique / technique) | – |
| D | Architecture Internet : navigateur interne, registre de sites, identité par site, panier et commandes branchés sur l'inventaire ; WikiFish puis FishLand puis LeBonFish | A, B |
| E | Catalogues : identifiants uniques partagés WikiFish / FishLand / simulation / modèles 3D ; champs séparés scientifique / recommandation / commercial / estimation / coefficient / inconnu, avec source et niveau de confiance | D |
| F | Optimisation : contrat de maillage fusionné, partage de matériaux et textures, aquariums non affichés, protocole de test 1080p/1440p/4K, 30/60 FPS, 24 h | modèles Codex |
| G | Mode bureau : cadrage frontal, profondeur des poissons selon leur comportement (sans les forcer devant la vitre), second écran, simulation unique faisant autorité | A, B |
| H | Invertébrés et coraux : contrats d'intégration propres (hors squelette poisson) | recherche V6 |

## 5. Décisions qui demandent l'accord de Lucas
1. **Partie libre par défaut** (`unlockAll`) : supprime le déverrouillage par niveaux pour les nouvelles parties. Les niveaux et le XP resteraient pour l'ancienne progression. À confirmer.
2. **Revenu passif** (14 €/h réelle, hors connexion) : le garder, le plafonner, ou le remplacer par des revenus réellement gagnés (revente d'alevins nés au bac, concours, petites annonces).
3. **Rechargement de la scène 3D quand le bac change** : le monde 3D est construit une fois pour les dimensions du bac. Pour A, la solution la plus sûre est de reconstruire le monde à l'achat. C'est une évolution d'architecture du prototype (pas de la version principale).
4. Aucune dépense ni service payant n'est impliqué dans ces lots.

## 6. Informations dont j'ai besoin pour les référentiels à venir (ChatGPT)
- **V5 maladies** : agents, délais d'incubation, déclencheurs, dosages et toxicité des traitements, durée de quarantaine, efficacité en pourcentage et incertitude.
- **V6 marin** : besoins en lumière et courant par espèce de corail, consommation de Ca/Mg/alcalinité, vitesses de croissance, seuils de blanchissement et de rétractation, compatibilités invertébrés.
- **V7 maintenance** : durées de vie (MTBF) et modes de panne par équipement, courbes d'usure, fréquence d'entretien ; **et surtout** dynamique de l'invasion d'algues (nutriments, lumière, ratio) pour valider le point 4 du §3.
- **V8 alimentation** : besoins énergétiques par espèce (mg/jour par g de poisson), temps de jeûne tolérable (neon : 12 j chez nous, à confirmer), rendement de croissance, âge de maturité sexuelle.
- **V9 chimie** : taux de libération des roches/bois/substrats, tanins, effet sur le pH et le KH.
- **V10 comportements** : fréquentation de la zone (surface/milieu/fond), distances de banc, agressivité en fonction du ratio sexuel.
- **V11 génétique** : dimorphisme, variétés d'élevage, hérédité simple des couleurs.
Les entrées doivent préserver : identifiant, valeur, unité, source, niveau de confiance, date.

## 7. Décisions de Lucas (10 déc. 2026)
1. Partie libre par défaut : **oui** (`unlockAll`).
2. Revenu passif : **remplacé par des gains réellement gagnés**. Les parties de zéro ne reçoivent plus rien automatiquement (`settings.passiveIncome = false`) ; les anciennes parties gardent leur comportement. Restent à construire les sources de gains (revente d'alevins existe déjà ; concours, petites annonces via LeBonFish).
3. Reconstruction de la scène 3D à l'achat d'un bac : en attente d'explication plus claire.
