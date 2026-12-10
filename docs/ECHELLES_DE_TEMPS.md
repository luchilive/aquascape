# Échelles de temps du jeu (10 déc. 2026)

Source de vérité : `TIME_SCALES` dans `src/core/types.ts`. Quatre notions distinctes ne doivent pas être confondues.

| Notion | Définition | Où |
|---|---|---|
| Temps réel | l'horloge de Lucas | `Date.now()` |
| Temps biologique | l'âge des poissons, la croissance, la digestion | `ACCEL.bio`, `ACCEL.metab` |
| Temps chimique / physique | évaporation, chauffage, échanges gazeux, diffusion | `ACCEL.phys` |
| Temps bactérien | maturation du filtre (cycle de l'azote) | `ACCEL.bact` |
| Temps économique | les gains ne dépendent plus du temps : aucun revenu passif dans les parties de zéro (vente d'animaux nés dans le bac, FishMarket) | `settings.passiveIncome` |
| Temps technique | pas de simulation (≤ 10 min simulées par pas), sauvegarde auto toutes les 20 s | `simulate`, `main.ts` |

## Les trois échelles

| Échelle | phys | bio | métabolisme | bactéries | Lecture |
|---|---|---|---|---|---|
| Temps réel (`real`) | 1 | 1 | 1 | 0,3 | 1 jour réel = 1 jour d'aquarium ; un cycle de l'azote dure des semaines |
| Hybride (`hybrid`) | 6 | 6 | 2 | 0,3 | 1 h réelle = 6 h d'aquarium. La faim et la digestion ne vont qu'à ×2 : un nourrissage quotidien suffit. **Défaut des nouvelles parties.** Expérimental. |
| Accéléré (`fast`) | 8 | 60 | 2 | 1 | 1 min réelle = 1 h biologique ; démonstration et fond d'écran |

## Conséquences à connaître

- **Évaporation, chauffage** suivent `phys` : en hybride, l'eau s'évapore 6× plus vite qu'en réel (en réel, c'est le rythme physique voulu).
- **Faim** suit `metab` (×2 en hybride) alors que la **croissance et le vieillissement** suivent `bio` (×6) : un poisson grandit et vieillit 3× plus vite par rapport à sa faim. C'est un choix de jouabilité, pas une mesure biologique.
- **Absence** : en `fast` et `hybrid` (`bio` > 10 seulement pour `fast`), le rattrapage hors ligne est plafonné à 7 jours (`MAX_OFFLINE_S`) ; en `real` et `hybrid` il n'y a pas de plafond d'absence. Aucune pénalité n'est ajoutée : un bac négligé se dégrade parce que la simulation le calcule (voir `AUDIT_SIMULATION.md` §18).
- **Reproductibilité** : un test à l'échelle rapide de « 30 jours » représente ≈ 5 ans biologiques.

## À valider avec Lucas

1. L'hybride ×6 comme défaut (vérifié seulement sur les bacs de démonstration, pas sur un bac de zéro).
2. L'écart faim ×2 / croissance ×6.
3. Le plafond d'absence de 7 jours pour l'échelle rapide.
