/* Rubrique Bien-être : page-carrefour. Les sous-rubriques (sommeil, sport, repas) ont `parent: 'bienetre'`. */
registerModule({
  id: 'bienetre', titre: 'Bien-être', ordre: 2,
  afficher(el) {
    hub(el, 'Bien-être', 'Prendre soin de ton corps', [
      { id: 'sommeil', titre: 'Sommeil', sous: 'Heures et qualité de sommeil' },
      { id: 'repas', titre: 'Repas', sous: 'Ce que tu manges' },
      { id: 'sport', titre: 'Sport', sous: 'Tes séances' },
      { id: 'priere', titre: 'Prière', sous: 'Suivi des prières' },
      { id: 'habitude', titre: 'Habitude à réduire', sous: 'Compteur privé' }
    ]);
  }
});
