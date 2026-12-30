/* Module Finances — tâche 2. Les données vont dans DB.liste('finances'). */
registerModule({
  id: 'finances', titre: 'Finances', ordre: 1,
  afficher(el) {
    el.innerHTML = ecranVide('Finances', 'Ce module sera construit à la tâche 2.');
  }
});
