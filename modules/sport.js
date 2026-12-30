/* Module Sport — tâche 4. Les données vont dans DB.liste('sport'). */
registerModule({
  id: 'sport', titre: 'Sport', parent: 'bienetre', ordre: 3,
  afficher(el) {
    el.innerHTML = ecranVide('Sport', 'Ce module sera construit à la tâche 4.');
  }
});
