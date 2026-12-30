/* Module Finances — tâche 2. Données : DB.liste('finances')
   Chaque opération : { id, date:'2027-01-15', type:'depense'|'revenu', montant, categorie, note } */
(function () {
  const CATS = { depense: ['Alimentation', 'Transport', 'Logement', 'Santé', 'Loisirs', 'Vêtements', 'Téléphone et internet', 'Tabac', 'Autre'],
                 revenu: ['Salaire', 'Autre revenu'] };
  let mois = aujourdhui().slice(0, 7);   // "2027-01"
  let type = 'depense';

  const decaler = (m, n) => { const [a, b] = m.split('-').map(Number); const d = new Date(a, b - 1 + n, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const libelleMois = m => { const [a, b] = m.split('-').map(Number); return new Date(a, b - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };
  const somme = l => l.reduce((s, t) => s + t.montant, 0);

  function afficher(el) {
    const dev = esc(DB.data.reglages.devise || 'DA');
    const fmt = n => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' ' + dev;
    const ops = DB.liste('finances').filter(t => t.date.startsWith(mois)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const deps = ops.filter(t => t.type === 'depense'), revs = ops.filter(t => t.type === 'revenu');
    const solde = somme(revs) - somme(deps);

    const parCat = {};
    deps.forEach(t => parCat[t.categorie] = (parCat[t.categorie] || 0) + t.montant);
    const cats = Object.entries(parCat).sort((a, b) => b[1] - a[1]);
    const totalDep = somme(deps);

    const dateDefaut = aujourdhui().startsWith(mois) ? aujourdhui() : mois + '-01';

    el.innerHTML = `
      <h1>Finances</h1>
      <div class="mois">
        <button id="m-prec" aria-label="Mois précédent">&lt;</button>
        <strong>${esc(libelleMois(mois))}</strong>
        <button id="m-suiv" aria-label="Mois suivant">&gt;</button>
      </div>
      <div class="bilan">
        <div class="carte"><small>Revenus</small><strong class="pos">${fmt(somme(revs))}</strong></div>
        <div class="carte"><small>Dépenses</small><strong>${fmt(totalDep)}</strong></div>
        <div class="carte"><small>Solde</small><strong class="${solde < 0 ? 'neg' : 'pos'}">${fmt(solde)}</strong></div>
      </div>

      <div class="carte">
        <div class="seg" role="group" aria-label="Type d'opération">
          <button type="button" data-type="depense" aria-pressed="${type === 'depense'}">Dépense</button>
          <button type="button" data-type="revenu" aria-pressed="${type === 'revenu'}">Revenu</button>
        </div>
        <label for="f-montant">Montant (${dev})</label>
        <input id="f-montant" type="number" inputmode="decimal" min="0" step="any">
        <label for="f-cat">Catégorie</label>
        <select id="f-cat">${CATS[type].map(c => `<option>${esc(c)}</option>`).join('')}</select>
        <label for="f-note">Note (facultatif)</label>
        <input id="f-note" autocomplete="off" maxlength="60">
        <label for="f-date">Date</label>
        <input id="f-date" type="date" value="${dateDefaut}">
        <button class="btn" id="f-ajouter">Ajouter</button>
      </div>

      <h2>Où part l'argent</h2>
      ${cats.length ? '<div class="carte">' + cats.map(([c, v]) => `
        <div class="cat-l"><span>${esc(c)}</span><span>${fmt(v)}</span></div>
        <div class="barre"><i style="width:${Math.max(2, Math.round(v / totalDep * 100))}%"></i></div>`).join('') + '</div>'
        : '<p>Aucune dépense ce mois-ci.</p>'}

      <h2>Opérations du mois</h2>
      ${ops.length ? '<div class="carte">' + ops.map(t => `
        <div class="ligne">
          <div><strong>${esc(t.categorie)}</strong><small>${esc(t.date.slice(8, 10) + '/' + t.date.slice(5, 7))}${t.note ? ' · ' + esc(t.note) : ''}</small></div>
          <div class="droite"><span class="${t.type === 'revenu' ? 'pos' : 'neg'}">${t.type === 'revenu' ? '+' : '−'}${fmt(t.montant)}</span>
          <button class="sup" data-id="${t.id}" aria-label="Supprimer cette opération">Supprimer</button></div>
        </div>`).join('') + '</div>'
        : '<p>Rien pour ce mois. Ajoute ta première opération ci-dessus.</p>'}`;

    el.querySelector('#m-prec').onclick = () => { mois = decaler(mois, -1); afficher(el); };
    el.querySelector('#m-suiv').onclick = () => { mois = decaler(mois, 1); afficher(el); };
    el.querySelectorAll('.seg button').forEach(b => b.onclick = () => { type = b.dataset.type; afficher(el); });
    el.querySelector('#f-ajouter').onclick = () => {
      const montant = parseFloat(el.querySelector('#f-montant').value);
      const date = el.querySelector('#f-date').value;
      if (!(montant > 0)) return message('Entre un montant supérieur à 0.');
      if (!date) return message('Choisis une date.');
      DB.liste('finances').push({ id: Date.now(), date, type, montant,
        categorie: el.querySelector('#f-cat').value, note: el.querySelector('#f-note').value.trim() });
      if (!DB.enregistrer()) return;
      mois = date.slice(0, 7);
      message(type === 'revenu' ? 'Revenu ajouté' : 'Dépense ajoutée');
      afficher(el);
    };
    el.querySelectorAll('.sup').forEach(b => b.onclick = () => {
      if (!confirm('Supprimer cette opération ?')) return;
      const l = DB.liste('finances'); l.splice(l.findIndex(t => t.id == b.dataset.id), 1);
      DB.enregistrer(); message('Supprimée'); afficher(el);
    });
  }

  registerModule({ id: 'finances', titre: 'Finances', ordre: 1, afficher });
})();
