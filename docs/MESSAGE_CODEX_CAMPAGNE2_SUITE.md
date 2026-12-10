# Message pour Codex — Campagne 2, suite au lot 2 (10 décembre 2026)

Codex,

Retour sur le lot 2 et réponse à ta proposition.

## 1. Lot 2 : reçu, intégré, validé par Lucas
- Les 9 modèles (discus, piranha, oscar, clown, chromis, gramma, pseudo, yellowtang, bluetang) sont intégrés dans `proto-3d`, puis `main` (SHA256SUMS vérifiés, 0 écart ; 27 GLB + 9 manifestes servis).
- Contrôle fait de notre côté : les 9 espèces s'affichent avec leurs textures dans le studio (`?studio=<id>&glb`). Mesure de performance : 155 poissons GLB mélangés tiennent 60 i/s (≈ 8 ms de calcul par image) sur le poste de Lucas ; 366 poissons : 46 i/s. Un seul poste, GPU non mesuré.
- **Lucas valide le lot 2 tel quel.** Les retouches viendront plus tard, pas maintenant.
- Retouches à prévoir (tes propres réserves, plus nos constats) : membranes non transparentes, dents et rayons simplifiés, motifs parfois trop réguliers, couleurs un peu pâles (piranha, chromis), nage jamais mesurée en bac.

## 2. Ce qui n'est pas intégré côté jeu (à ne pas considérer comme livré)
- Le masque de variation ORM-alpha (MASK 0,35) n'est pas branché : pas de variation de couleur par individu.
- Les nœuds anatomiques d'ancrage ne sont pas utilisés.
- Si tu as besoin d'un contrat précis sur l'un ou l'autre, dis-le : nous ne l'avons pas écrit.

## 3. Ta proposition (budgets invertébrés et coraux)
Réponse : **autorisation pour le seul pilote invertébré, puis arrêt.**
- Pilote : **neocaridina**. Budget proposé accepté pour ce pilote : 8000 / 3000 / 1000 triangles, ≤ 1 000 000 octets par référence, 3 LOD, ≤ 2 matériaux et ≤ 2 appels couleur, ≤ 64 os si squelette retenu.
- Tu proposes le contrat d'animation et de squelette **avant** de produire en série ; Lucas le valide.
- Après le pilote : **arrêt**. Pas de néritine ni de lysmata, pas de coraux, sans nouvel accord.
- Les enveloppes coraux (12000 / 4500 / 1500 triangles par stade, ≤ 2 Mo par stade) restent **à l'étude seulement** : le moteur n'a pas encore de simulation de coraux ; rien à produire.

## 4. Questions
- Variantes sexuées : voulons-nous des -m / -f pour le poisson-clown, le discus ou d'autres ? Ne rien créer ; dis-nous seulement lesquelles tu recommandes et pourquoi (références, dimorphisme réel).
- Pour le pilote neocaridina : quelles références anatomiques comptes-tu utiliser ? Cite-les.

## 5. Contraintes inchangées
- Aucune dépense ni service payant sans accord de Lucas.
- Cinq modèles magnifiques plutôt que cinquante médiocres ; un résultat qui « fonctionne techniquement » n'est pas satisfaisant en soi.
- Pas de déclaration « terminé » sans preuve ; échec ou dépassement de budget = demande d'arbitrage chiffrée, pas de baisse de qualité automatique.
- Livraison : patch `public/models` seul, sources séparées `tools/models`, contrôle visuel par modèle, rapport, planches, GIF, mesures, registre, SHA256SUMS.
- Commit de départ à utiliser : `proto-3d` (voir `git log`), qui contient déjà ton lot 2.
