/* Module Sommeil — tâche 3. Les données vont dans DB.liste('sommeil'). */
registerModule({
  id: 'sommeil', titre: 'Sommeil', parent: 'bienetre', ordre: 2,
  afficher(el) {
    el.innerHTML = ecranVide('Sommeil', 'Ce module sera construit à la tâche 3.');
  }
});
