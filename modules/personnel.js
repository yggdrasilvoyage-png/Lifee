/* Rubrique Personnel : page-carrefour + sous-rubriques (à construire une par une, données dans DB.liste('priere'), etc.). */
registerModule({
  id: 'personnel', titre: 'Personnel', ordre: 3,
  afficher(el) {
    hub(el, 'Personnel', 'Travailler sur toi-même', [
      { id: 'taches', titre: 'Tâches', sous: 'Ce que tu fais aujourd’hui et demain' },
      { id: 'jeux', titre: 'Jeux vidéo', sous: 'Temps de jeu' },
      { id: 'notes', titre: 'Notes', sous: 'Tes pense-bêtes' }
    ]);
  }
});
