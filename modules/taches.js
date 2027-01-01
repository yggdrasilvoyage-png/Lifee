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
  const basculer = id => { const t = liste().find(x => x.id == id); if (!t) return;
    t.fait = !t.fait;
    if (t.fait && t.rep && !t.suite) {
      const pas = t.rep === 'jour' ? 1 : 7, d = new Date(t.date + 'T12:00');
      do d.setDate(d.getDate() + pas); while (loc(d) < aujourdhui());
      t.suite = true;
      liste().push({ ...t, id: Date.now(), date: loc(d), fait: false, suite: false, sous: (t.sous || []).map(x => ({ t: x.t, ok: false })) });
    }
    DB.enregistrer(); };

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
  const CATS = { Travail: '#d6ecf7', Maison: '#fde3cc', Santé: '#e9f1c4', Routine: '#eadcf5', Autre: '#e6eaed' };
  let jour = null, ouvert = false;
  const decale = (j, n) => { const d = new Date(j + 'T12:00'); d.setDate(d.getDate() + n); return loc(d); };
  function carte(t) {
    const infos = [t.date < aujourdhui() && !t.fait ? 'En retard' : '', t.heure, t.rep ? (t.rep === 'jour' ? 'Chaque jour' : 'Chaque semaine') : ''].filter(Boolean).join(' · ');
    return `<div class="ta-ligne ${t.fait ? 'fait' : ''}"><button type="button" class="ta-chk" data-tid="${t.id}" aria-label="Cocher : ${esc(t.titre)}">${t.fait ? COCHE : ''}</button>
      <div class="ta-t"><strong>${esc(t.titre)}</strong><small>${esc(infos)}</small>
        ${(t.sous || []).map((x, k) => `<button type="button" class="ta-sous" data-sid="${t.id}" data-k="${k}" aria-pressed="${x.ok}">${x.ok ? '☑' : '☐'} ${esc(x.t)}</button>`).join('')}
        ${t.cat ? `<em style="background:${CATS[t.cat] || CATS.Autre}">${esc(t.cat)}</em>` : ''}</div>
      <button type="button" class="ta-x ${t.prio ? 'on' : ''}" data-pid="${t.id}" aria-label="Priorité du jour" aria-pressed="${!!t.prio}">★</button>
      <button type="button" class="ta-x" data-xid="${t.id}" aria-label="Supprimer : ${esc(t.titre)}">${CROIX}</button></div>`;
  }
  function afficher(el) {
    css();
    const h = aujourdhui();
    jour = jour || h;
    const l = liste().slice().sort(tri), duJour = l.filter(t => t.date === jour), faites = duJour.filter(t => t.fait).length;
    const retard = l.filter(t => !t.fait && t.date < h);
    const lundi = decale(jour, -((new Date(jour + 'T12:00').getDay() + 6) % 7));
    const bloc = (titre, arr) => arr.length ? `<h2>${titre}</h2>` + arr.map(carte).join('') : '';
    const reste = duJour.filter(t => !t.prio);
    el.innerHTML = `<div class="ta-page"><h1>Tâches</h1>
      <div class="carte"><div class="ta-mois"><button type="button" data-sem="-7" aria-label="Semaine précédente">‹</button><strong>${cap(new Date(jour + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</strong><button type="button" data-sem="7" aria-label="Semaine suivante">›</button></div>
        <div class="ta-sem">${[0, 1, 2, 3, 4, 5, 6].map(n => { const j = decale(lundi, n), d = new Date(j + 'T12:00'); return `<button type="button" data-j="${j}" aria-pressed="${j === jour}" class="${l.some(t => t.date === j && !t.fait) ? 'plein' : ''}"><small>${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b></button>`; }).join('')}</div></div>
      <div class="carte ta-prog"><div class="ta-rond" style="--p:${duJour.length ? faites / duJour.length * 100 : 0}%"><b>${faites}/${duJour.length}</b></div><div><strong>${esc(jourLib(jour))}</strong><small>${!duJour.length ? 'Rien de prévu' : faites === duJour.length ? 'Tout est fait, bravo !' : 'Encore ' + (duJour.length - faites) + ' à faire'}</small></div></div>
      ${jour === h && retard.length ? `<button type="button" class="btn second" id="ta-rep">Reporter ${retard.length} tâche(s) en retard à aujourd’hui</button>${retard.map(carte).join('')}` : ''}
      ${bloc('⭐ Priorité du jour', duJour.filter(t => t.prio))}
      ${bloc('Matin', reste.filter(t => t.heure && t.heure < '12:00'))}
      ${bloc('Après-midi et soir', reste.filter(t => t.heure >= '12:00'))}
      ${bloc('Dans la journée', reste.filter(t => !t.heure))}
      <details class="carte ta-ajout" ${ouvert ? 'open' : ''}><summary>＋ Nouvelle tâche</summary>
        <form><input name="titre" placeholder="Que faut-il faire ?" maxlength="80" required aria-label="Tâche">
        <input name="date" type="date" value="${jour}" required aria-label="Date"><input name="heure" type="time" aria-label="Heure (facultatif)">
        <select name="cat" aria-label="Catégorie"><option value="">Sans catégorie</option>${Object.keys(CATS).map(c => `<option>${c}</option>`).join('')}</select>
        <select name="rep" aria-label="Répétition"><option value="">Une seule fois</option><option value="jour">Chaque jour</option><option value="semaine">Chaque semaine</option></select>
        <input name="sous" placeholder="Sous-tâches, séparées par des virgules" aria-label="Sous-tâches">
        <label><input type="checkbox" name="prio"> Priorité du jour</label><button class="btn">Ajouter</button></form></details></div>`;

    const maj = () => { DB.enregistrer(); afficher(el); };
    const trouve = id => liste().find(t => t.id == id);
    const prioriser = t => liste().forEach(x => { if (x.date === t.date && x !== t) x.prio = false; });
    el.querySelector('.ta-ajout').ontoggle = e => { ouvert = e.target.open; };
    el.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements, titre = f.titre.value.trim();
      if (!titre) return message('Écris la tâche.');
      const t = { id: Date.now(), titre, date: f.date.value, heure: f.heure.value, cat: f.cat.value, rep: f.rep.value, prio: f.prio.checked, fait: false,
        sous: f.sous.value.split(',').map(x => x.trim()).filter(Boolean).map(x => ({ t: x, ok: false })) };
      liste().push(t); if (t.prio) prioriser(t);
      jour = t.date; ouvert = false; message('Tâche ajoutée'); maj();
    };
    el.firstElementChild.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.j) { jour = d.j; afficher(el); }
      else if (d.sem) { jour = decale(jour, +d.sem); afficher(el); }
      else if (d.tid) { basculer(d.tid); afficher(el); }
      else if (d.sid) { const x = trouve(d.sid).sous[d.k]; x.ok = !x.ok; maj(); }
      else if (d.pid) { const t = trouve(d.pid); t.prio = !t.prio; if (t.prio) prioriser(t); maj(); }
      else if (b.id === 'ta-rep') { retard.forEach(t => { trouve(t.id).date = h; }); maj(); }
      else if (d.xid) {
        const t = trouve(d.xid);
        if (!confirm(t.rep && !t.fait ? 'Supprimer et arrêter la répétition ?' : 'Supprimer cette tâche ?')) return;
        liste().splice(liste().indexOf(t), 1); maj();
      }
    };
  }

  function css() {
    if (document.getElementById('css-taches')) return;
    const s = document.createElement('style'); s.id = 'css-taches';
    s.textContent = `
.ta-ligne{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--trait);border-radius:20px;padding:10px 14px;margin-bottom:8px;box-shadow:0 2px 8px rgba(20,22,20,.04)}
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

.ta-page button{font-family:inherit;color:inherit}
.ta-page .ta-chk{color:#fff}
.ta-page .carte{margin-bottom:10px}
.ta-mois{display:flex;justify-content:space-between;align-items:center}.ta-mois button{border:0;border-radius:50%;width:36px;height:36px;background:#eef2f4}
.ta-sem{display:grid;grid-template-columns:repeat(7,1fr);margin-top:8px}.ta-sem button{border:0;background:none;padding:0;text-align:center}
.ta-sem small{display:block;color:var(--doux)}.ta-sem b{display:grid;place-items:center;width:34px;height:34px;margin:4px auto 0;border-radius:50%}
.ta-sem .plein b{background:#d3e58a}.ta-sem [aria-pressed=true] b{background:#93d3ea}
.ta-prog{display:flex;align-items:center;gap:14px}.ta-prog small{display:block;color:var(--doux)}
.ta-rond{width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#10cfb0 var(--p),#e6eaed 0)}
.ta-rond b{display:grid;place-items:center;width:50px;height:50px;border-radius:50%;background:#fff}
.ta-page .ta-sous{display:block;border:0;background:none;padding:4px 0;text-align:left}
.ta-t em{display:inline-block;font-style:normal;font-size:.75rem;border-radius:99px;padding:2px 10px;margin-top:4px}
.ta-page .ta-x.on{color:#e8a317}.ta-page #ta-rep{width:100%;margin-bottom:8px}
.ta-ajout summary{font-weight:700;cursor:pointer}.ta-ajout form{display:flex;flex-direction:column;gap:8px;margin-top:10px}
`;
    document.head.appendChild(s);
  }
  css();

  registerModule({ id: 'taches', titre: 'Tâches', parent: 'personnel', ordre: 29, afficher });
})();
