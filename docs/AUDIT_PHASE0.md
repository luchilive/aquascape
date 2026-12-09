# Audit Phase 0 — Master Prompt V2.0 (9 décembre 2026)

Audit de l'existant au commit `2d8c6a4`, puis mesures de sécurisation. Rien n'a été supprimé.

## 1. Diagnostic
Application Vite + TypeScript strict, Canvas 2D, sans framework (~5,6 k lignes de `src`), 62 tests Vitest, build vérifié. Simulation chimique/biologique déjà détaillée, rendu pixel art, profils de performance, atlas de poissons et de roches/bois. Déploiement Vercel : les 12 derniers déploiements de production sont `READY`, dont `b1e275a`, `c0aa023`, `2d8c6a4` (vérifié via l'API Vercel). Plan Vercel (Pro ou non) : non vérifiable depuis ici.

## 2. Points solides
Moteur de simulation séparé du rendu et testable sans interface ; tests déterministes (graine fixe) ; bilan d'azote fermé sur un cas simplifié ; rattrapage hors ligne par tranches ; repli procédural si un atlas manque ; code de transfert de partie ; service worker versionné par empreinte du contenu, y compris les sprites.

## 3. Problèmes identifiés
- **Dépôt GitHub public** (`visibility: public`, vérifié par l'API). Action de Lucas : confirmer par email « Confirm access » dans l'onglet Chrome resté ouvert, ou Settings › Danger Zone › Change visibility › Private sur GitHub. Scan des 83 fichiers suivis et de l'historique : aucun secret ni jeton trouvé. Une adresse e-mail de contact figure comme auteur des commits dans l'historique git (visible tant que le dépôt est public).
- Sauvegarde : une seule clé `localStorage`, écrite toutes les 15 s, sans copie, sans protection entre deux fenêtres. **Corrigé en partie dans ce lot** (voir §11).
- Plafond de 7 jours d'absence (`MAX_OFFLINE_S`) : contraire à la décision 04. **Levé pour les échelles `real` et `hybrid`** ; conservé uniquement pour l'ancienne échelle `fast` (×60, où un mois d'absence vaudrait 5 ans d'aquarium).
- Démarrage : un aquarium pré-installé avec choix eau douce / eau de mer (décisions 02 et 03). À refondre en Phase 2.

## 4. Incohérences scientifiques
- Échelles de temps actuelles : physique ×8, biologie ×60, métabolisme ×2, bactéries ×1. La cible V2 est ×6 uniforme avec horloges documentées. Les facteurs actuels ne sont pas cohérents entre eux ; ils ont été réglés pour des résultats de test.
- **Le dosage automatique de KH/GH du bac de démonstration est une correction invisible et illimitée** (V2 §8.3). La stabilité sur 28 jours repose aussi sur le retrait des cardinaux et des scalaires. Ces résultats ne prouvent pas que le moteur tient un bac sans aide.
- Coefficient bactérien 0,3 en temps réel : choisi pour viser un cycle de 4 à 8 semaines, donc une cible documentée, mais jamais confronté à des données.
- Bilan d'azote fermé à 3–4 % près : **écart non expliqué**. Hypothèses non vérifiées : pas de temps et plafonds de conversion (98 %, 80 %), arrondis. Le test exclut la dénitrification et ne couvre ni poissons ni plantes. Phosphore, calcium, magnésium, alcalinité, biomasse : pas de registre.
- Matière captée par les filtres : 40 % retourne au fond, le reste est retenu sans jamais quitter le bac tant qu'on ne nettoie pas le filtre (aucun export au nettoyage du filtre). Le nettoyage des vitres transforme l'azote des algues en détritus dans l'eau : l'export réel passe ensuite par le filtre, le siphon ou le changement d'eau.
- Maladies : la pourriture des nageoires peut apparaître sous stress sans agent introduit (V2 §8.5 l'interdit). L'ichtyo exige déjà un agent.
- Fiches : néon et cardinal étaient « verified » sur la seule foi du référentiel. **Repassés en `provisional`** dans ce lot.
- Sol technique : capacité finie (`exp(-âge/6000)`) mais non validée contre des mesures.

## 5. Risques techniques
Pas de synchronisation (localStorage seul) ; fenêtres concurrentes (mitigé) ; 24 h de stabilité jamais mesurées ; aucune mesure sur iPhone, PWA installée, 4K ; maturité des tests de longue durée limitée à 28 jours en temps réel ; taille de sauvegarde non mesurée sur une partie bien remplie ; coût de simulation de plusieurs bacs non mesuré.

## 6. Décisions prises
Ne pas toucher aux équilibres du moteur en Phase 0 ; sécuriser les sauvegardes d'abord ; rétrograder les fiches non sourcées ; documenter les écarts plutôt que les masquer.

## 7. Modifications d'architecture nécessaires
Couche de stockage asynchrone et à révisions (IndexedDB) ; moteur de simulation exécutable sans interface avec journal d'actions rejouable ; horloges séparées et documentées ; registre de matière par élément ; état des interventions persistant ; catalogue et encyclopédie séparés des coefficients de jeu.

## 8. Existant à conserver
Moteur chimique et biologique, profils de performance, panneau `?debug`, atlas poissons et roches/bois avec repli, code de transfert (secours), tests de longue durée, couche de connaissances (statuts), bascule Jeu / Fond d'écran.

## 9. Dépendances entre les décisions
Temps ×6 (04) → absences (04) → missions dynamiques (01, 05) → interventions avec durée (19) → inventaire (18) → économie (06, 07). Départ vide et eau libre (02, 08) → conversion de bac, chimie marine. Synchronisation (15) dépend de l'architecture de sauvegarde et de l'autorité unique (14), donc du stockage à révisions. Éditeur (13) dépend du rendu pseudo-3D et des assets Codex. Encyclopédie (17) dépend de la validation donnée par donnée.

## 10. Ordre proposé
P0 audit et sauvegardes → P1 socle PC (plein écran, 4K, clavier/souris, double écran avec autorité unique, test 24 h) → P2 horloges ×6 et rattrapage sans plafond, départ vide, eau libre, interventions → P3 bilans de matière et récif → P4 gestion → P5 compagnon. Étude de synchronisation à lancer maintenant (section 12).

## 11. Réalisé dans ce lot
`src/core/store.ts` : écriture protégée par révision (une fenêtre en retard n'écrase plus une version plus récente, avec avertissement), deux sauvegardes tournantes (au plus une toutes les 10 min), instantané avant import et copie `.corrupt` d'une sauvegarde illisible, validation structurelle avant tout chargement ou import, restauration depuis Réglages › Sauvegarde. 9 tests ajoutés. Fiches néon/cardinal rétrogradées.

## 12. Synchronisation PC/iPhone (étude, sans implémentation)
Sans serveur, une synchronisation automatique est impossible. Pistes : (a) code de transfert manuel (existe, secours) ; (b) base hébergée avec authentification (Vercel Marketplace ou autre) : probablement un coût ou des quotas à vérifier, donc accord de Lucas requis ; (c) pair à pair WebRTC avec signalisation : fragile, les deux appareils doivent être allumés. Toute option sérieuse exige un journal d'actions appliqué une seule fois et une autorité unique pour la simulation. Notifications PWA fermée : iOS impose l'installation sur l'écran d'accueil et un service de push ; non promis.

## 13. Qui fait quoi
**Claude seul** : stockage, horloges, rattrapage, missions, interventions, inventaire, économie, interface PC, bilans de matière. **Codex** : lots B à H (plantes, sols, coraux, faune, équipements, fonds, poissons). **Lucas** : repo en privé, tests sur matériel (4K, double écran, iPhone, PWA, 24 h), accord pour tout service payant ou compte externe, sourçage des fiches si souhaité.

## 14. Tests à effectuer
24 h continu (mémoire, FPS), 4K, plein écran, double écran, reprise après fermeture, plusieurs bacs, absence de plusieurs mois, migrations de sauvegarde, installation et mise à jour PWA, hors ligne, campagnes multi-graines, bac sans dosage automatique, sols et volumes variés, récif indépendant.

## 15. Blocages
Dépôt public ; aucun test matériel possible depuis cette session ; pas de source scientifique primaire consultée ; synchronisation bloquée par le choix d'infrastructure.

## 16. Limites d'infrastructure et de budget
Aucun coût engagé. Vercel : plan non vérifié. Stockage navigateur limité (de l'ordre de quelques Mo en `localStorage`) : migration vers IndexedDB à prévoir avant l'ajout massif de contenu. Pas d'API d'IA.

## Suite Phase 1 : outil d'endurance (livré)
`src/core/soak.ts` + panneau `?debug=1&soak=1` : voir le README. 6 tests sur l'analyse (24 h stables, fuite de 20 Mo/h détectée, trop court, mémoire non mesurable, paliers/erreurs). Vérifié dans le navigateur : l'échantillon est bien enregistré (FPS non significatifs, volet masqué). **Aucune mesure de 24 h n'a été faite** ; une sauvegarde de partie bien remplie (bac de démonstration, 40 poissons) pèse 40 Ko.
Déjà présents et non refaits : plein écran (touche et bouton), molette/zoom, raccourcis clavier (`main.ts`).

## Lot « fais tout » (9 déc. 2026, suite)
- Scan de secrets : aucun trouvé (voir §3). Documentation ajoutée : `DECISIONS.md` (état des vingt décisions), `COEFFICIENTS.md` (horloges et coefficients, approximations), `SYNC_STUDY.md` (étude de synchronisation, décision attendue de Lucas).
- Échelle `hybrid` ×6 ajoutée, non défaut, étiquetée expérimentale. Plafond d'absence levé pour `real` et `hybrid` (90 jours réels rattrapés en 0,2 s ; bac sans soin : 0/40 survivants, pH 4,5, conséquence naturelle de 540 jours d'aquarium sans nourriture).
- **Résultat positif** : sans poisson, le cycle de l'azote est identique en jours d'aquarium à ×1 et ×6 (20,7 j ; pic de nitrites 9,2).
- **Résultat négatif, non corrigé** : bac de démonstration peuplé à ×6 sur 28 jours réels (168 jours d'aquarium) = 24 survivants sur 40 (25 morts, avec naissances), KH entre 0,5 et 1,9. Le sol technique consomme le KH six fois plus vite par jour réel que l'autopilote ne le dose. Aucun coefficient n'a été modifié pour faire passer le test (V2 §8.1) : le test enregistre le résultat et vérifie seulement la validité physique. Le passage de `hybrid` en défaut est bloqué tant que ce point n'est pas traité (modèle du sol et soins d'un joueur réaliste).
