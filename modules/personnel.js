/* Rubrique Personnel : page-carrefour + sous-rubriques (à construire une par une, données dans DB.liste('priere'), etc.). */
registerModule({
  id: 'personnel', titre: 'Personnel', ordre: 3,
  afficher(el) {
    hub(el, 'Personnel', 'Travailler sur toi-même', [
      { id: 'taches', titre: 'Tâches', sous: 'Ce que tu fais aujourd’hui et demain' },
      { id: 'priere', titre: 'Prière', sous: 'Suivi des prières' },
      { id: 'jeux', titre: 'Jeux vidéo', sous: 'Temps de jeu' },
      { id: 'habitude', titre: 'Habitude à réduire', sous: 'Compteur privé' },
      { id: 'notes', titre: 'Notes', sous: 'Tes pense-bêtes' }
    ]);
  }
});
registerModule({ id: 'priere', titre: 'Prière', parent: 'personnel', ordre: 30,
  afficher(el) { el.innerHTML = ecranVide('Prière', 'Cette rubrique sera construite bientôt.'); } });
registerModule({ id: 'jeux', titre: 'Jeux vidéo', parent: 'personnel', ordre: 31,
  afficher(el) { el.innerHTML = ecranVide('Jeux vidéo', 'Cette rubrique sera construite bientôt.'); } });
registerModule({ id: 'habitude', titre: 'Habitude à réduire', parent: 'personnel', ordre: 32,
  afficher(el) { el.innerHTML = ecranVide('Habitude à réduire', 'Cette rubrique sera construite bientôt.'); } });
