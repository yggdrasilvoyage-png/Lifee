/* Module Repas — tâche 5. Les données vont dans DB.liste('repas'). */
registerModule({
  id: 'repas', titre: 'Repas', parent: 'bienetre', ordre: 4,
  afficher(el) {
    el.innerHTML = ecranVide('Repas', 'Ce module sera construit à la tâche 5.');
  }
});
