/* Rubrique Personnel : cartes photo avec l'info du jour. */
registerModule({
  id: 'personnel', titre: 'Personnel', ordre: 3,
  afficher(el) {
    const taches = duJourDe('taches'), faites = taches.filter(t => t.fait).length;
    const notes = [...DB.liste('notes')].sort((a, b) => (b.maj || '').localeCompare(a.maj || ''));
    const livres = DB.liste('livres'), lus = livres.filter(l => l.page >= l.pages).length, encours = livres.length - lus;
    hubPhotos(el, 'Personnel', 'Travailler sur toi-même', [
      { id: 'taches', titre: 'Tâches', valeur: faites + ' sur ' + taches.length, sous: 'faites aujourd’hui', image: 'banniere-taches' },
      { id: 'jeux', titre: 'Jeux vidéo', valeur: enHeures(totalDe(duJourDe('jeux_temps'), 'min')), sous: 'de jeu aujourd’hui', image: 'banniere-jeux' },
      { id: 'notes', titre: 'Notes', valeur: notes.length + (notes.length > 1 ? ' notes' : ' note'), sous: notes[0]?.titre ? 'dernière : ' + notes[0].titre : 'tes pense-bêtes', image: 'banniere-notes' },
      { id: 'livres', titre: 'Livres', valeur: encours + ' en cours', sous: lus + (lus > 1 ? ' livres lus' : ' livre lu'), image: 'banniere-livres' },
      { id: 'objectifs', titre: 'Objectifs 2027', valeur: DB.liste('objectifs').filter(o => valeurObjectif(o) >= o.cible).length + ' sur ' + DB.liste('objectifs').length, sous: 'atteints', image: 'banniere-seance' }
    ]);
  }
});
