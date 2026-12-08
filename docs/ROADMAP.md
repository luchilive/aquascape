# Limites, bugs connus et suite (2026-12-08)

## Limites du prototype v0.1
- 15 espèces (10 douce, 6 mer), reproduction réellement simulée pour le guppy seulement.
- Eau de mer : modèle simplifié (pas de coraux/invertébrés, pas de dosage Ca/Mg continu).
- Pas d'invertébrés, de maladies supplémentaires, ni d'événements météo/pannes de courant.
- Meuble technique peu détaillé ; fish sprites petits à basse résolution pixel.
- Audio minimal (ambiance, bulles, éclaboussures).

## Bugs / points à surveiller
- Réglage fin de l'équilibre pH eau douce (CO2 de fond) à valider sur de longues durées.
- Cadrage initial en portrait à affiner selon les tailles de bac.
- Pas encore de test automatisé de l'UI ; vérification manuelle sur Safari iPhone réel à faire.

## Suite proposée
1. Pixel art plus abouti : sprites poissons dessinés à la main, dithering du brouillard, palette limitée.
2. Plus d'espèces et de comportements (reproduction œufs/bouche), maladies, quarantaine guidée.
3. Récif complet : coraux, invertébrés, dosage, écumeur détaillé.
4. Tutoriel interactif, objectifs, mode défi.
5. Notifications push (PWA) pour alertes hors ligne.
