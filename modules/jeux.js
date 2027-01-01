/* Rubrique Jeux vidéo. Données : DB.liste('jeux') = {id, nom, info, support, photo} ; DB.liste('jeux_temps') = {id, jeu, date, min}. */
(function () {
  const SUPPORTS = ['PS5', 'PS4', 'PC', 'Switch', 'Xbox', 'Téléphone', 'Autre'];
  let mode = 'jour', forme = '', photo = '', ouvert = null, modif = null, bibli = false, filtre = 'Tous', fiche = null;
  const STATUTS = ['Pas commencé', 'En cours', 'Terminé'];
  const st = document.createElement('style');
  st.textContent = `.jx-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.jx-stats div{background:#151715;color:#fff;border-radius:22px;padding:12px 4px;text-align:center}.jx-stats small{display:block;color:#C9CCC5;font-size:.75rem}.jx-stats b{font-size:1.35rem;color:#AEF20A}
.jx-modes{display:flex;background:#F1F3ED;border-radius:999px;padding:4px;margin-bottom:8px}
.jx-modes button{flex:1;font:inherit;font-weight:600;border:0;border-radius:999px;background:none;color:#151715;padding:8px;cursor:pointer}
.jx-modes button[aria-pressed="true"]{background:#151715;color:#fff}
.jx-barres{display:flex;align-items:flex-end;gap:6px;height:170px;text-align:center;font-size:.7rem;color:var(--doux)}
.jx-barres div{flex:1;min-width:0}.jx-barres i{display:block;width:70%;margin:3px auto;border-radius:8px;background:#151715}.jx-barres div:last-child i{background:#AEF20A}
.jx-jeu{display:flex;gap:12px;align-items:center;width:100%;font:inherit;text-align:left;border:0;background:#fff;color:#151715;border-radius:22px;padding:10px 14px 10px 10px;margin-bottom:8px;cursor:pointer}
.jx-jeu img,.jx-vide{width:54px;height:54px;border-radius:16px;object-fit:cover;flex:none;background:#EEFBC9;display:grid;place-items:center}
.jx-jeu span.jx-txt{flex:1;min-width:0;overflow-wrap:anywhere}.jx-jeu small{display:block;color:var(--doux)}
.jx-grande{display:block;width:100%;max-height:260px;object-fit:cover;border-radius:22px;margin-bottom:12px}
.jx textarea{width:100%;font:inherit;padding:12px 14px;border:1px solid var(--trait);border-radius:14px;color:var(--encre)}
body:has(.jx){background:#0B0B14;color:#fff}
.jx h1{font-size:2.3rem;font-weight:900;text-transform:uppercase;font-style:italic;color:#fff;text-shadow:3px 3px 0 #FF2BD6,-2px -2px 0 #19E3FF}
.jx h2{color:#AEF20A;text-transform:uppercase;letter-spacing:.06em;font-weight:900}.jx .date,.jx>p{color:#A9A9C2}body:has(.jx) .retour{color:#AEF20A}
.jx-stats div{background:#15152A;border:2px solid #19E3FF;box-shadow:0 0 14px #19E3FF66}.jx-stats div:nth-child(2){border-color:#FF2BD6;box-shadow:0 0 14px #FF2BD666}.jx-stats div:nth-child(3){border-color:#AEF20A;box-shadow:0 0 14px #AEF20A66}
.jx .carte{background:#15152A;border:1px solid #2E2E52;color:#fff}.jx .carte p{color:#A9A9C2}.jx-modes{background:#0B0B14}.jx-modes button{color:#fff}.jx-modes button[aria-pressed="true"]{background:#AEF20A;color:#000}
.jx-barres{color:#A9A9C2}.jx-barres i{background:linear-gradient(#FF2BD6,#6A3BFF)}.jx-barres div:last-child i{background:#AEF20A}
.jx .btn.second{background:transparent;border-color:#19E3FF;color:#19E3FF}.jx label{color:#fff}
.jx-grille{display:grid;grid-template-columns:1fr 1fr;gap:12px}.jx-grille>.carte{grid-column:1/-1}
.jx-jeu{display:block;position:relative;padding:0;margin:0;overflow:hidden;background:#15152A;color:#fff;border:2px solid #6A3BFF;border-radius:20px;box-shadow:0 0 16px #6A3BFF66}
.jx-jeu:first-child{grid-column:1/-1;border-color:#AEF20A;box-shadow:0 0 22px #AEF20A77}
.jx-jeu img,.jx-jeu .jx-vide{width:100%;height:130px;border-radius:0;object-fit:cover;background:linear-gradient(135deg,#6A3BFF,#FF2BD6);color:#fff}
.jx-jeu:first-child img,.jx-jeu:first-child .jx-vide{height:180px}.jx-jeu .jx-vide svg{width:64px;height:64px}
.jx-rang{position:absolute;left:8px;top:8px;background:#000;color:#AEF20A;font-weight:900;font-style:italic;border-radius:10px;padding:3px 10px}
.jx-jeu .jx-txt{display:block;padding:10px 12px 12px}.jx-jeu strong{font-size:1.05rem}.jx-jeu small{color:#A9A9C2}
.jx-xp{display:block;height:8px;margin-top:8px;background:#2E2E52;border-radius:99px;overflow:hidden}.jx-xp i{display:block;height:100%;background:linear-gradient(90deg,#19E3FF,#AEF20A)}
.jx-et{display:block;color:#FFD23F;letter-spacing:2px;margin-top:4px}.jx-notes{display:flex;justify-content:center;gap:4px}.jx-notes button{background:none;border:0;font-size:2.3rem;color:#FFD23F;cursor:pointer;padding:2px}
.jx .jx-jeu:first-child.jx-b{grid-column:auto;border-color:#6A3BFF;box-shadow:0 0 16px #6A3BFF66}.jx .jx-b:first-child img,.jx .jx-b:first-child .jx-vide{height:130px}`;
  document.head.appendChild(st);

  const jeux = () => DB.liste('jeux'), temps = () => DB.liste('jeux_temps');
  const duree = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
  const entre = (a, b) => temps().filter(t => t.date >= a && t.date <= b).reduce((s, t) => s + t.min, 0);
  const total = id => temps().filter(t => t.jeu === id).reduce((s, t) => s + t.min, 0);
  const image = j => j.photo ? `<img src="${esc(j.photo)}" alt="">` : `<span class="jx-vide">${icone('jeux')}</span>`;

  function barres() {
    let v;
    if (mode === 'jour') v = [...Array(7)].map((_, k) => { const d = ilYa(6 - k); return ['DLMMJVS'[new Date(d + 'T12:00').getDay()], entre(d, d)]; });
    else if (mode === 'semaine') v = [3, 2, 1, 0].map(k => [k ? 'S-' + k : '7 j', entre(ilYa(k * 7 + 6), ilYa(k * 7))]);
    else v = [5, 4, 3, 2, 1, 0].map(k => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); const m = ymd(d).slice(0, 7);
      return [d.toLocaleDateString('fr-FR', { month: 'short' }), entre(m + '-01', m + '-31')]; });
    const max = Math.max(...v.map(x => x[1]), 1);
    return `<div class="jx-barres">${v.map(([l, m]) => `<div>${m ? duree(m) : '0'}<i style="height:${Math.max(4, m / max * 120)}px"></i>${l}</div>`).join('')}</div>`;
  }

  function reduire(fichier, suite) {
    const url = URL.createObjectURL(fichier), img = new Image();
    img.onload = () => { const e = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * e; c.height = img.height * e; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); suite(c.toDataURL('image/jpeg', .7)); };
    img.onerror = () => { URL.revokeObjectURL(url); message("Cette image n'a pas pu être lue."); };
    img.src = url;
  }

  const formeJeu = () => { const j = jeux().find(x => x.id === modif) || {}; return `<div class="carte" id="jx-forme"><h2 style="margin-top:0">${j.id ? 'Modifier le jeu' : 'Nouveau jeu'}</h2>
    <label for="jx-photo">Photo du jeu</label><input id="jx-photo" type="file" accept="image/*">
    <img id="jx-apercu" class="jx-grande" alt="" ${photo ? `src="${photo}"` : 'hidden'}>
    <label for="jx-nom">Nom</label><input id="jx-nom" autocomplete="off" maxlength="60" value="${esc(j.nom || '')}">
    <label for="jx-info">Informations</label><textarea id="jx-info" rows="3" maxlength="500">${esc(j.info || '')}</textarea>
    <label for="jx-sup">Support</label><select id="jx-sup">${SUPPORTS.map(s => `<option ${s === j.support ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <button class="btn" id="jx-ok">${j.id ? 'Enregistrer les changements' : 'Enregistrer le jeu'}</button></div>`; };
  const formeTemps = () => `<div class="carte"><h2 style="margin-top:0">Temps joué</h2>
    <label for="jx-jeu">Jeu</label><select id="jx-jeu">${jeux().map(j => `<option value="${j.id}" ${j.id === ouvert ? 'selected' : ''}>${esc(j.nom)}</option>`).join('')}</select>
    <label for="jx-h">Heures</label><input id="jx-h" type="number" inputmode="numeric" min="0" max="24" value="1">
    <label for="jx-m">Minutes</label><input id="jx-m" type="number" inputmode="numeric" min="0" max="59" value="0">
    <label for="jx-date">Jour</label><input id="jx-date" type="date" value="${aujourdhui()}" max="${aujourdhui()}">
    <button class="btn" id="jx-ok">Ajouter</button></div>`;

  const etoiles = n => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
  function bibliotheque(el) {
    const j = jeux().find(x => x.id === fiche);
    const liste = jeux().filter(x => filtre === 'Tous' || (x.statut || STATUTS[0]) === filtre).sort((a, b) => a.nom.localeCompare(b.nom));
    el.innerHTML = j ? `<div class="jx"><button class="btn second" data-retour>‹ Bibliothèque</button><h1>${esc(j.nom)}</h1><p class="date">${esc(j.support)} · ${duree(total(j.id))} jouées</p>
      ${j.photo ? `<img class="jx-grande" src="${esc(j.photo)}" alt="">` : ''}
      <div class="carte"><div class="jx-notes">${[1, 2, 3, 4, 5].map(n => `<button data-note="${n}" aria-label="${n} sur 5">${n <= (j.note || 0) ? '★' : '☆'}</button>`).join('')}</div>
      <label for="jx-statut">État</label><select id="jx-statut">${STATUTS.map(t => `<option ${t === j.statut ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <label for="jx-avis">Mes notes</label><textarea id="jx-avis" rows="4" maxlength="500">${esc(j.avis || '')}</textarea>
      <button class="btn" data-garder>Enregistrer</button></div></div>`
      : `<div class="jx"><button class="btn second" data-retour>‹ Jeux vidéo</button><h1>Bibliothèque</h1><p class="date">${jeux().length} jeu(x) possédé(s)</p>
      <div class="jx-modes">${['Tous', ...STATUTS].map(t => `<button data-filtre="${t}" aria-pressed="${filtre === t}">${t}</button>`).join('')}</div>
      <button class="btn" data-nouveau>+ Ajouter un jeu</button>
      <div class="jx-grille" style="margin-top:12px">${liste.map(x => `<button class="jx-jeu jx-b" data-fiche="${x.id}">${image(x)}<span class="jx-txt"><strong>${esc(x.nom)}</strong><small>${esc(x.support)} · ${x.statut || STATUTS[0]}</small><span class="jx-et">${etoiles(x.note)}</span></span></button>`).join('')}</div>${liste.length ? '' : '<p>Aucun jeu ici.</p>'}</div>`;
    const tous = (q, f) => el.querySelectorAll(q).forEach(b => b.onclick = () => f(b.dataset));
    const changer = c => { const avant = DB.data.jeux; DB.data.jeux = avant.map(x => x.id === fiche ? { ...x, ...c } : x); if (!DB.enregistrer()) DB.data.jeux = avant; };
    const saisie = () => ({ statut: el.querySelector('#jx-statut').value, avis: el.querySelector('#jx-avis').value.trim() });
    tous('[data-retour]', () => { if (fiche) fiche = null; else bibli = false; afficher(el); });
    tous('[data-filtre]', d => { filtre = d.filtre; afficher(el); });
    tous('[data-fiche]', d => { fiche = +d.fiche; afficher(el); });
    tous('[data-note]', d => { changer({ note: +d.note, ...saisie() }); afficher(el); });
    tous('[data-garder]', () => { changer(saisie()); message('Enregistré'); });
    tous('[data-nouveau]', () => { bibli = false; forme = 'jeu'; modif = null; photo = ''; afficher(el); el.querySelector('#jx-forme').scrollIntoView(); });
  }

  function afficher(el) {
    if (bibli) return bibliotheque(el);
    const auj = aujourdhui();
    const classes = jeux().filter(j => total(j.id) > 0).sort((a, b) => total(b.id) - total(a.id));
    el.innerHTML = `<div class="jx"><h1>Jeux vidéo</h1><p class="date">Ton temps de jeu</p>
      <div class="jx-stats"><div><small>Aujourd'hui</small><b>${duree(entre(auj, auj))}</b></div><div><small>7 jours</small><b>${duree(entre(ilYa(6), auj))}</b></div><div><small>30 jours</small><b>${duree(entre(ilYa(29), auj))}</b></div></div>
      <div class="carte"><div class="jx-modes">${[['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, t]) => `<button data-mode="${k}" aria-pressed="${mode === k}">${t}</button>`).join('')}</div>${barres()}</div>
      <button class="btn" data-bibli>🎮 Bibliothèque (${jeux().length})</button>
      <button class="btn" data-forme="temps">+ Temps joué</button><button class="btn second" data-forme="jeu">+ Ajouter un jeu</button>
      ${forme === 'jeu' ? formeJeu() : forme === 'temps' ? formeTemps() : ''}
      <h2>Tes jeux les plus joués</h2>${classes.length ? '' : '<p>Aucun temps de jeu enregistré.</p>'}
      <div class="jx-grille">${classes.map((j, i) => `<button class="jx-jeu" data-jeu="${j.id}" aria-expanded="${ouvert === j.id}">${image(j)}<span class="jx-rang">#${i + 1}</span><span class="jx-txt"><strong>${esc(j.nom)}</strong><small>${esc(j.support)} · ${duree(total(j.id))}</small><span class="jx-xp"><i style="width:${total(j.id) / Math.max(1, total(classes[0].id)) * 100}%"></i></span></span></button>
        ${ouvert === j.id ? `<div class="carte">${j.photo ? `<img class="jx-grande" src="${esc(j.photo)}" alt="">` : ''}<p style="white-space:pre-line">${esc(j.info || 'Aucune information.')}</p>
          ${temps().filter(t => t.jeu === j.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(t => `<div class="ligne"><span>${t.date.slice(8)}/${t.date.slice(5, 7)} · ${duree(t.min)}</span><button class="sup" data-suptemps="${t.id}">Retirer</button></div>`).join('')}
          <button class="btn second" data-modjeu="${j.id}">Modifier le jeu ou sa photo</button>
          <button class="sup" data-supjeu="${j.id}">Supprimer ce jeu</button></div>` : ''}`).join('')}</div></div>`;
    const tous = (s, f) => el.querySelectorAll(s).forEach(b => b.onclick = () => f(b.dataset));
    tous('[data-bibli]', () => { bibli = true; fiche = null; forme = ''; afficher(el); });
    tous('[data-mode]', d => { mode = d.mode; afficher(el); });
    tous('[data-jeu]', d => { ouvert = ouvert === +d.jeu ? null : +d.jeu; afficher(el); });
    tous('[data-forme]', d => {
      if (d.forme === 'temps' && !jeux().length) { message("Ajoute d'abord un jeu."); forme = 'jeu'; }
      else forme = forme === d.forme ? '' : d.forme;
      modif = null; photo = ''; afficher(el);
    });
    tous('[data-modjeu]', d => { modif = +d.modjeu; forme = 'jeu'; photo = jeux().find(j => j.id === modif).photo; afficher(el); el.querySelector('#jx-forme').scrollIntoView(); });
    tous('[data-suptemps]', d => { if (!confirm('Retirer ce temps ?')) return; DB.data.jeux_temps = temps().filter(t => t.id !== +d.suptemps); DB.enregistrer(); afficher(el); });
    tous('[data-supjeu]', d => { if (!confirm('Supprimer ce jeu et tout son temps ?')) return;
      DB.data.jeux = jeux().filter(j => j.id !== +d.supjeu); DB.data.jeux_temps = temps().filter(t => t.jeu !== +d.supjeu); ouvert = null; DB.enregistrer(); afficher(el); });
    const q = s => el.querySelector(s);
    if (forme === 'jeu') {
      // L'aperçu est mis à jour sans redessiner la page, pour garder le texte déjà saisi.
      q('#jx-photo').onchange = e => e.target.files[0] && reduire(e.target.files[0], u => { photo = u; q('#jx-apercu').src = u; q('#jx-apercu').hidden = false; });
      q('#jx-ok').onclick = () => {
        const nom = q('#jx-nom').value.trim();
        if (!nom) return message('Écris le nom du jeu.');
        const avant = DB.data.jeux, saisi = { nom, info: q('#jx-info').value.trim(), support: q('#jx-sup').value, photo };
        DB.data.jeux = modif ? avant.map(j => j.id === modif ? { ...j, ...saisi } : j) : [...avant, { id: Date.now(), ...saisi }];
        if (!DB.enregistrer()) return void (DB.data.jeux = avant);
        message(modif ? 'Jeu modifié' : 'Jeu ajouté'); forme = ''; photo = ''; modif = null; afficher(el);
      };
    }
    if (forme === 'temps') q('#jx-ok').onclick = () => {
      const min = Math.round((+q('#jx-h').value || 0) * 60 + (+q('#jx-m').value || 0)), date = q('#jx-date').value;
      if (!(min > 0 && min <= 1440) || !date || date > aujourdhui()) return message('Vérifie la durée et le jour.');
      temps().push({ id: Date.now(), jeu: +q('#jx-jeu').value, date, min });
      DB.enregistrer(); forme = ''; afficher(el); message('Temps ajouté');
    };
  }
  registerModule({ id: 'jeux', titre: 'Jeux vidéo', parent: 'personnel', ordre: 31, afficher: el => { bibli = false; fiche = null; afficher(el); } });
})();
