# Ma vie 2027

Application web installable (PWA), 100 % privée : les données restent dans le téléphone.

## Règles de travail à trois
- Un fichier par module dans `modules/`. Chacun travaille sur son module pour éviter les conflits.
- Le noyau (`app.js`) fournit `DB`, `registerModule`, `esc`, `aujourdhui`, `message`. Lire les commentaires en haut du fichier.
- Les données de chaque module : `DB.liste('nom')`, puis `DB.enregistrer()` après modification.
- À chaque mise à jour : changer `VERSION` dans `sw.js` (sinon le téléphone garde l'ancienne version).
- Nouveau fichier JS : l'ajouter dans `index.html` ET dans `FICHIERS` de `sw.js`.

## Tâches
1. Noyau, navigation, sauvegarde (fait)
2. Finances  3. Sommeil  4. Sport  5. Repas et tabac  6. Tableau de bord et graphiques

## Crédits
[Exercise data by RepDB (repdb.co)](https://repdb.co)
