/* Tâches (sous-rubrique de Personnel) : ce qu'on prépare le soir pour le lendemain.
   Données : DB.liste('taches') = { id, titre, date:'2027-01-02', heure:'08:30' ou '', fait:true|false }
   Le bloc « À faire » du tableau de bord vient d'ici : tachesAccueil() et tachesAccueilBrancher(el), appelées par app.js. */
(function () {
  ICONES.taches = '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/>';
  const SV = (d, t = 16) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COCHE = SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), CROIX = SV('<path d="M6 6l12 12M18 6L6 18"/>'), CHEV = SV('<path d="M9 6l6 6-6 6"/>');

  const loc = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const plusJ = n => { const d = new Date(); d.setDate(d.getDate() + n); return loc(d); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const jourLib = s => {
    if (s === aujourdhui()) return 'Aujourd’hui';
    if (s === plusJ(1)) return 'Demain';
    return cap(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
  };
  const tri = (a, b) => a.date.localeCompare(b.date) || (a.heure || '99:99').localeCompare(b.heure || '99:99') || a.id - b.id;
  const liste = () => DB.liste('taches');
  const basculer = id => { const t = liste().find(x => x.id == id); if (t) { t.fait = !t.fait; DB.enregistrer(); } };

  function rangee(t, page) {
    const retard = !t.fait && t.date < aujourdhui();
    const sous = [retard ? 'En retard' : '', t.heure || ''].filter(Boolean).join(' · ');
    return `<div class="ta-ligne ${t.fait ? 'fait' : ''}">
      <button type="button" class="ta-chk" data-tid="${t.id}" aria-label="${t.fait ? 'Remettre à faire' : 'Marquer comme faite'} : ${esc(t.titre)}">${t.fait ? COCHE : ''}</button>
      <div class="ta-t"><strong>${esc(t.titre)}</strong>${sous ? `<small class="${retard ? 'ret' : ''}">${esc(sous)}</small>` : ''}</div>
      ${page ? `<button type="button" class="ta-x" data-xid="${t.id}" aria-label="Supprimer : ${esc(t.titre)}">${CROIX}</button>` : ''}</div>`;
  }

  /* --- bloc du tableau de bord --- */
  window.tachesAccueil = () => {
    css();
    const h = aujourdhui(), a = liste().filter(t => !t.fait).sort(tri);
    const dues = a.filter(t => t.date <= h), demain = a.filter(t => t.date === plusJ(1)).length;
    return `<section class="ta-bloc"><header><h2>À faire</h2><a href="#taches">Tout voir</a></header>
      ${dues.length ? dues.slice(0, 5).map(t => rangee(t, false)).join('') + (dues.length > 5 ? `<p class="ta-plus">+ ${dues.length - 5} de plus</p>` : '') : '<p class="ta-vide">Rien à faire pour aujourd’hui.</p>'}
      <a class="ta-demain" href="#taches"><span>${demain ? demain + ' tâche' + (demain > 1 ? 's' : '') + ' prévue' + (demain > 1 ? 's' : '') + ' pour demain' : 'Prépare ta journée de demain'}</span>${CHEV}</a></section>`;
  };
  window.tachesAccueilBrancher = el => el.querySelectorAll('.ta-bloc .ta-chk').forEach(b => b.onclick = () => { basculer(b.dataset.tid); naviguer(); });

  /* --- page Tâches --- */
  let quand = 'demain', brouillon = { titre: '', heure: '', date: '' };
  function afficher(el) {
    css();
    const h = aujourdhui(), l = liste().slice().sort(tri);
    const a = l.filter(t => !t.fait), faites = l.filter(t => t.fait).sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id).slice(0, 20);
    const bloc = (titre, arr) => arr.length ? `<h2>${esc(titre)} <small>${arr.length}</small></h2>` + arr.map(t => rangee(t, true)).join('') : '';
    let sections = bloc('En retard', a.filter(t => t.date < h)) + bloc('Aujourd’hui', a.filter(t => t.date === h)) + bloc('Demain', a.filter(t => t.date === plusJ(1)));
    const tard = a.filter(t => t.date > plusJ(1));
    [...new Set(tard.map(t => t.date))].forEach(d => { sections += bloc(jourLib(d), tard.filter(t => t.date === d)); });
    if (!a.length) sections = '<div class="carte vide"><p>Rien de prévu. Note ce que tu veux faire demain ci-dessus.</p></div>';
    el.innerHTML = `<div class="ta-page"><h1>Tâches</h1><p class="date">${esc(dateLongue(new Date()))}</p>
      <div class="carte ta-ajout">
        <input id="ta-titre" placeholder="Que faut-il faire ?" maxlength="80" autocomplete="off" value="${esc(brouillon.titre)}" aria-label="Nouvelle tâche">
        <div class="ta-quand" role="group" aria-label="Pour quand">${[['auj', 'Aujourd’hui'], ['demain', 'Demain'], ['autre', 'Autre date']].map(([v, t]) => `<button type="button" data-q="${v}" class="${quand === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${quand === 'autre' ? `<input type="date" id="ta-date" value="${esc(brouillon.date || plusJ(2))}" aria-label="Date">` : ''}
        <label for="ta-heure">Heure (facultatif)</label><input type="time" id="ta-heure" value="${esc(brouillon.heure)}">
        <button type="button" class="btn" id="ta-ajouter">Ajouter</button>
      </div>
      ${sections}
      ${faites.length ? `<details class="ta-faites"><summary>Terminées (${faites.length})</summary>${faites.map(t => rangee(t, true)).join('')}<button type="button" class="btn second" id="ta-eff">Effacer les terminées</button></details>` : ''}</div>`;

    const lire = () => { brouillon.titre = el.querySelector('#ta-titre').value; brouillon.heure = el.querySelector('#ta-heure').value; const d = el.querySelector('#ta-date'); if (d) brouillon.date = d.value; };
    el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { lire(); quand = b.dataset.q; afficher(el); });
    const ajouter = () => {
      lire();
      const titre = brouillon.titre.trim();
      if (!titre) return message('Écris la tâche.');
      const date = quand === 'auj' ? aujourdhui() : quand === 'demain' ? plusJ(1) : brouillon.date;
      if (!date) return message('Choisis une date.');
      liste().push({ id: Date.now(), titre, date, heure: brouillon.heure, fait: false });
      if (!DB.enregistrer()) return;
      brouillon = { titre: '', heure: '', date: '' };
      message('Tâche ajoutée');
      afficher(el);
      el.querySelector('#ta-titre').focus({ preventScroll: true });
    };
    el.querySelector('#ta-ajouter').onclick = ajouter;
    el.querySelector('#ta-titre').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ajouter(); } };
    el.querySelectorAll('.ta-chk').forEach(b => b.onclick = () => { basculer(b.dataset.tid); afficher(el); });
    el.querySelectorAll('.ta-x').forEach(b => b.onclick = () => {
      if (!confirm('Supprimer cette tâche ?')) return;
      const l2 = liste(); l2.splice(l2.findIndex(t => t.id == b.dataset.xid), 1); DB.enregistrer(); afficher(el);
    });
    el.querySelector('#ta-eff')?.addEventListener('click', () => {
      if (!confirm('Effacer toutes les tâches terminées ?')) return;
      DB.data.taches = liste().filter(t => !t.fait); DB.enregistrer(); afficher(el);
    });
  }

  function css() {
    if (document.getElementById('css-taches')) return;
    const s = document.createElement('style'); s.id = 'css-taches';
    s.textContent = `
.ta-ligne{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--trait);border-radius:20px;padding:10px 14px;margin-bottom:8px;box-shadow:0 2px 8px rgba(22,33,62,.04)}
.ta-chk{flex:none;display:grid;place-items:center;width:32px;height:32px;padding:0;border-radius:50%;border:2px solid #C3C7D2;background:#fff;color:#fff;cursor:pointer}
.ta-ligne.fait .ta-chk{background:var(--turquoise);border-color:var(--turquoise)}
.ta-ligne.fait strong{text-decoration:line-through;color:var(--doux);font-weight:500}
.ta-t{flex:1;min-width:0}.ta-t strong{display:block;font-weight:600;overflow-wrap:anywhere}
.ta-t small{color:var(--doux)}.ta-t small.ret{color:var(--alerte);font-weight:600}
.ta-x{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:none;color:var(--doux);cursor:pointer}
.ta-page h2 small{color:var(--doux);font-weight:500;margin-left:4px}
.ta-ajout input+.ta-quand,.ta-quand+input{margin-top:10px}
.ta-quand{display:flex;gap:8px;margin:10px 0 4px}
.ta-quand button{flex:1;padding:10px 0;border-radius:999px;border:1px solid var(--trait);background:#fff;color:var(--doux);font:inherit;font-weight:600;cursor:pointer}
.ta-quand button.on{background:var(--encre);border-color:var(--encre);color:#fff}
.ta-faites{margin-top:22px}.ta-faites summary{font-weight:600;color:var(--doux);margin-bottom:10px;cursor:pointer}
.ta-bloc{margin-top:18px}.ta-bloc header{display:flex;justify-content:space-between;align-items:baseline}
.ta-bloc h2{margin:0 0 8px}.ta-bloc header a{color:var(--doux);font-weight:600;font-size:.9rem;text-decoration:none}
.ta-vide,.ta-plus{padding:6px 4px}
.ta-demain{display:flex;justify-content:space-between;align-items:center;color:var(--doux);text-decoration:none;font-weight:600;padding:8px 4px}
`;
    document.head.appendChild(s);
  }
  css();

  registerModule({ id: 'taches', titre: 'Tâches', parent: 'personnel', ordre: 29, afficher });
})();
