/* Rubrique Jeux vidéo. Données : DB.liste('jeux') = {id, nom, info, support, photo} ; DB.liste('jeux_temps') = {id, jeu, date, min}. */
(function () {
  const SUPPORTS = ['PS5', 'PS4', 'PC', 'Switch', 'Xbox', 'Téléphone', 'Autre'];
  let mode = 'jour', forme = '', photo = '', ouvert = null, modif = null;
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
.jx textarea{width:100%;font:inherit;padding:12px 14px;border:1px solid var(--trait);border-radius:14px;color:var(--encre)}`;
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

  function afficher(el) {
    const auj = aujourdhui();
    const classes = [...jeux()].sort((a, b) => total(b.id) - total(a.id));
    el.innerHTML = `<div class="jx"><h1>Jeux vidéo</h1><p class="date">Ton temps de jeu</p>
      <div class="jx-stats"><div><small>Aujourd'hui</small><b>${duree(entre(auj, auj))}</b></div><div><small>7 jours</small><b>${duree(entre(ilYa(6), auj))}</b></div><div><small>30 jours</small><b>${duree(entre(ilYa(29), auj))}</b></div></div>
      <div class="carte"><div class="jx-modes">${[['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, t]) => `<button data-mode="${k}" aria-pressed="${mode === k}">${t}</button>`).join('')}</div>${barres()}</div>
      <button class="btn" data-forme="temps">+ Temps joué</button><button class="btn second" data-forme="jeu">+ Ajouter un jeu</button>
      ${forme === 'jeu' ? formeJeu() : forme === 'temps' ? formeTemps() : ''}
      <h2>Tes jeux les plus joués</h2>${classes.length ? '' : '<p>Aucun jeu pour le moment.</p>'}
      ${classes.map(j => `<button class="jx-jeu" data-jeu="${j.id}" aria-expanded="${ouvert === j.id}">${image(j)}<span class="jx-txt"><strong>${esc(j.nom)}</strong><small>${esc(j.support)}</small></span><strong>${duree(total(j.id))}</strong></button>
        ${ouvert === j.id ? `<div class="carte">${j.photo ? `<img class="jx-grande" src="${esc(j.photo)}" alt="">` : ''}<p style="white-space:pre-line">${esc(j.info || 'Aucune information.')}</p>
          ${temps().filter(t => t.jeu === j.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(t => `<div class="ligne"><span>${t.date.slice(8)}/${t.date.slice(5, 7)} · ${duree(t.min)}</span><button class="sup" data-suptemps="${t.id}">Retirer</button></div>`).join('')}
          <button class="btn second" data-modjeu="${j.id}">Modifier le jeu ou sa photo</button>
          <button class="sup" data-supjeu="${j.id}">Supprimer ce jeu</button></div>` : ''}`).join('')}</div>`;
    const tous = (s, f) => el.querySelectorAll(s).forEach(b => b.onclick = () => f(b.dataset));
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
  registerModule({ id: 'jeux', titre: 'Jeux vidéo', parent: 'personnel', ordre: 31, afficher });
})();
