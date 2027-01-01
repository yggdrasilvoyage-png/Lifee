/* Première ouverture : bienvenue, « faisons connaissance », envies, premier geste.
   N'apparaît qu'à une personne qui n'a encore rien saisi. Le tableau de bord n'est pas modifié :
   les rubriques choisies qui n'y figurent pas y sont seulement ajoutées, dans le même style. */
(function () {
  const ENVIES = [['finances', '💰', 'Argent'], ['taches', '✅', 'Tâches'], ['objectifs', '🎯', 'Objectifs'], ['livres', '📚', 'Lecture'], ['priere', '🕌', 'Prière'], ['sommeil', '🌙', 'Sommeil'],
    ['sport', '🏃', 'Sport'], ['repas', '🥗', 'Repas'], ['jeux', '🎮', 'Jeux vidéo'], ['notes', '📝', 'Notes'], ['habitude', '🚭', 'Arrêter une habitude']];
  const GENRES = ['Femme', 'Homme', 'Non binaire', 'Je préfère ne pas dire'];
  const VIES = ['Étudiant(e)', 'Salarié(e)', 'Indépendant(e)', 'À la maison', 'Autre'];
  let boite, r = {}, envies = [];
  /* Une question par rubrique choisie ; la réponse est gardée dans DB.data.reglages.objectifs */
  const BUTS = { finances: ['Argent', ['Suivre mes dépenses', 'Épargner chaque mois', 'Financer un projet précis']], taches: ['Tâches', ['Mieux m’organiser', 'Arrêter de remettre à plus tard']],
    objectifs: ['Objectifs', ['Un grand projet', 'Plusieurs petits progrès']], livres: ['Lecture', ['Commencer à lire', 'Lire plus régulièrement', 'Lire beaucoup', 'Découvrir des livres']],
    priere: ['Prière', ['Être plus régulier', 'Suivre mes prières']], sommeil: ['Sommeil', ['Régler mes horaires', 'Dormir plus']], sport: ['Sport', ['Maigrir', 'Prendre du volume', 'Faire de la musculation', 'Rester en forme']],
    repas: ['Repas', ['Manger plus équilibré', 'Suivre mes calories']], jeux: ['Jeux vidéo', ['Limiter mon temps', 'Suivre ma bibliothèque']], notes: ['Notes', ['Garder mes idées', 'Faire des listes']], habitude: ['Habitude', ['Réduire peu à peu', 'Arrêter']] };

  document.head.insertAdjacentHTML('beforeend', `<style>
  #ob{position:fixed;inset:0;z-index:1000;overflow:auto;background:#F3F4EF;color:#141821;--c:#fff;--d:#6B7281;--t:#D8DBD2}
  [data-theme="sombre"] #ob{background:#0B0D17;color:#fff;--c:#1D202B;--d:#9CA2B2;--t:#2A2E3B}
  #ob .ecran{min-height:100%;max-width:480px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 20px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column}
  #ob h1{font-size:2.1rem;line-height:1.15;margin:0} #ob h2{font-size:1.45rem;margin:22px 0 4px;line-height:1.25} #ob p{color:var(--d);margin:6px 0}
  #ob .milieu{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:14px}
  #ob .logo{width:104px;height:104px;border-radius:28px}
  #ob button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}
  #ob .go{display:block;width:100%;margin-top:18px;background:#C2FB1F;color:#10140A;font-weight:700;padding:15px;border-radius:99px}
  #ob .bas{margin-top:auto} #ob .petit{font-size:.8rem;text-align:center}
  #ob .haut{display:flex;justify-content:space-between;align-items:center;color:var(--d)} #ob .haut button{color:var(--d);padding:6px 2px;min-width:52px}
  #ob .pas{display:flex;gap:6px} #ob .pas i{width:30px;height:5px;border-radius:9px;background:var(--t)} #ob .pas i.on{background:#8CC800}
  #ob label{display:block;color:var(--d);font-size:.82rem;margin:16px 0 7px}
  #ob input{width:100%;box-sizing:border-box;border:0;border-radius:16px;padding:13px 15px;font:inherit;background:var(--c);color:inherit}
  #ob .choix{display:flex;flex-wrap:wrap;gap:7px} #ob .choix button{background:var(--c);border-radius:99px;padding:10px 14px}
  #ob .grille{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:10px}
  #ob .grille button{background:var(--c);border-radius:18px;min-height:82px;padding:8px 4px;font-size:.8rem;line-height:1.2} #ob .grille b{display:block;font-size:1.4rem;margin-bottom:3px}
  #ob button[aria-pressed="true"]{background:#C2FB1F;color:#10140A;font-weight:700}
  #ob .ligne{display:flex;justify-content:space-between;width:100%;box-sizing:border-box;background:var(--c);border-radius:16px;padding:12px 16px}
  #ob .ok{width:96px;height:96px;border-radius:50%;background:#C2FB1F;color:#10140A;display:grid;place-items:center;font-size:48px;font-weight:700}
  #ob .bloc{background:var(--c);border-radius:22px;padding:16px;width:100%;box-sizing:border-box;text-align:left}
  </style>`);

  const $ = s => boite.querySelector(s);
  function ecran(html) { boite.innerHTML = `<div class="ecran">${html}</div>`; boite.scrollTop = 0; }
  const haut = (n, retour) => `<div class="haut"><button id="ob-retour" aria-label="Retour">←</button><span class="pas">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span><button id="ob-passer">Passer</button></div>`;
  const puces = (id, liste, val) => `<div class="choix" id="${id}">${liste.map(x => `<button aria-pressed="${x === val}">${x}</button>`).join('')}</div>`;

  function bienvenue() {
    ecran(`<div class="milieu"><img class="logo" src="img/logo.png" alt=""><h1>Ton année,<br>à ta façon.</h1><p>Argent, sport, lecture, prière, objectifs…<br>Garde ce qui compte pour toi.</p></div>
      <button class="go" id="ob-go">Commencer</button><p class="petit">Moins d'une minute · tes données restent sur ton téléphone</p>`);
    $('#ob-go').onclick = toi;
  }
  function toi() {
    ecran(`${haut(1)}<h2>Faisons connaissance</h2><p>Pour que l'appli te parle à toi.</p>
      <label for="ob-prenom">Prénom</label><input id="ob-prenom" maxlength="30" value="${esc(r.prenom || '')}">
      <label for="ob-nom">Nom (facultatif)</label><input id="ob-nom" maxlength="30" value="${esc(r.nom || '')}">
      <label for="ob-ne">Date de naissance (facultatif)</label><input id="ob-ne" type="date" max="${aujourdhui()}" value="${esc(r.naissance || '')}">
      <label>Tu es (facultatif)</label>${puces('ob-genre', GENRES, r.genre)}
      <label>Dans la vie, tu es…</label>${puces('ob-vie', VIES, r.situation)}
      <div class="bas"><button class="go" id="ob-go">Continuer</button></div>`);
    const garder = () => { r.prenom = $('#ob-prenom').value.trim(); r.nom = $('#ob-nom').value.trim(); r.naissance = $('#ob-ne').value; };
    for (const [id, cle] of [['ob-genre', 'genre'], ['ob-vie', 'situation']]) $('#' + id).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      r[cle] = r[cle] === b.textContent ? '' : b.textContent;
      $('#' + id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === r[cle]));
    };
    $('#ob-retour').onclick = () => { garder(); bienvenue(); };
    $('#ob-passer').onclick = choisir;
    $('#ob-go').onclick = () => { garder(); choisir(); };
  }
  function choisir() {
    ecran(`${haut(2)}<h2>Qu'est-ce qui t'intéresse${r.prenom ? ', ' + esc(r.prenom) : ''} ?</h2><p>Choisis-en autant que tu veux.</p>
      <div class="grille">${ENVIES.map(([id, e, n]) => `<button data-id="${id}" aria-pressed="${envies.includes(id)}"><b>${e}</b>${n}</button>`).join('')}</div>
      <div class="bas"><p class="petit">Toutes les rubriques restent accessibles à tout moment.</p><button class="go" id="ob-go"></button></div>`);
    const titre = () => $('#ob-go').textContent = 'Créer mon espace' + (envies.length ? ' (' + envies.length + ')' : '');
    titre();
    $('.grille').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.id;
      envies = envies.includes(id) ? envies.filter(x => x !== id) : [...envies, id];
      b.setAttribute('aria-pressed', envies.includes(id)); titre();
    };
    $('#ob-retour').onclick = toi;
    $('#ob-passer').onclick = () => { envies = []; enregistrerProfil(); fermer(); };
    $('#ob-go').onclick = objectifs;
  }
  function objectifs() {
    const choisies = envies.filter(id => BUTS[id]);
    if (!choisies.length) return preparer();
    r.objectifs = r.objectifs || {};
    ecran(`${haut(3)}<h2>Tes objectifs</h2><p>Réponds à ce que tu veux.</p>${choisies.map(id => `<label>${BUTS[id][0]}</label>${puces('ob-b-' + id, BUTS[id][1], r.objectifs[id])}`).join('')}
      ${envies.includes('sport') ? `<label for="ob-taille">Taille en cm (facultatif)</label><input id="ob-taille" type="number" min="80" max="250" value="${esc(r.taille || '')}"><label for="ob-poids">Poids en kg (facultatif)</label><input id="ob-poids" type="number" min="25" max="300" step="0.1" value="${esc(r.poids || '')}">` : ''}
      <div class="bas"><button class="go" id="ob-go">Créer mon espace</button></div>`);
    const garder = () => { if (envies.includes('sport')) { r.taille = $('#ob-taille').value; r.poids = $('#ob-poids').value; } };
    choisies.forEach(id => $('#ob-b-' + id).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      r.objectifs[id] = r.objectifs[id] === b.textContent ? '' : b.textContent;
      $('#ob-b-' + id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === r.objectifs[id]));
    });
    $('#ob-retour').onclick = () => { garder(); choisir(); };
    $('#ob-passer').onclick = () => { garder(); preparer(); };
    $('#ob-go').onclick = () => { garder(); preparer(); };
  }
  function enregistrerProfil() {
    if (+r.poids > 0 && !DB.liste('poids').length) DB.liste('poids').push({ date: aujourdhui(), kg: +r.poids });
    Object.assign(DB.data.reglages, Object.fromEntries(Object.entries(r).filter(([, v]) => v)));
    DB.data.interets = envies; DB.data.accueilFait = true; DB.enregistrer();
  }
  function preparer() {
    enregistrerProfil();
    ecran(`<div class="milieu"><img class="logo" src="img/logo.png" alt=""><h2>Ton espace se prépare…</h2>${ENVIES.filter(x => envies.includes(x[0])).slice(0, 5).map(([, e, n]) => `<div class="ligne"><span>${e} ${n}</span><span>✓</span></div>`).join('')}</div>`);
    setTimeout(premierGeste, 1500);
  }
  function premierGeste() {
    const quoi = ['taches', 'finances', 'livres'].find(x => envies.includes(x));
    if (!quoi) return bravo('');
    const F = {
      taches: ["Qu'as-tu à faire aujourd'hui ?", '<label for="g1">Ta première tâche</label><input id="g1" maxlength="80">'],
      finances: ['Ta première dépense', '<label for="g1">Montant</label><input id="g1" type="number" inputmode="decimal" min="0"><label for="g2">Pour quoi ? (facultatif)</label><input id="g2" maxlength="60">'],
      livres: ['Le livre que tu lis', '<label for="g1">Titre</label><input id="g1" maxlength="80"><label for="g2">Nombre de pages</label><input id="g2" type="number" inputmode="numeric" min="1">']
    }[quoi];
    ecran(`${haut(3)}<h2>${F[0]}</h2><p>Un premier pas, tout simple.</p>${F[1]}<div class="bas"><button class="go" id="ob-go">Ajouter</button><button class="go" style="background:none;color:var(--d)" id="ob-tard">Plus tard</button></div>`);
    $('#ob-retour').onclick = choisir;
    $('#ob-passer').onclick = $('#ob-tard').onclick = () => bravo('');
    $('#ob-go').onclick = () => {
      const a = $('#g1').value.trim(), b = $('#g2') ? $('#g2').value.trim() : '', id = Date.now();
      if (quoi === 'taches') { if (!a) return message('Écris ta tâche.'); DB.liste('taches').push({ id, titre: a, date: aujourdhui(), heure: '', fait: false }); }
      if (quoi === 'finances') { if (!(Number(a) > 0)) return message('Entre un montant.'); DB.liste('finances').push({ id, date: aujourdhui(), type: 'depense', montant: Number(a), categorie: 'Autres', note: b }); }
      if (quoi === 'livres') { if (!a || !(Number(b) > 0)) return message('Titre et nombre de pages.'); DB.liste('livres').push({ id, titre: a, auteur: '', info: '', pages: Math.round(Number(b)), page: 0, photo: '' }); }
      if (DB.enregistrer()) bravo(quoi);
    };
  }
  function bravo(quoi) {
    const texte = { taches: 'Ta première tâche est notée.', finances: 'Ta première dépense est notée.', livres: 'Ton livre est ajouté.' }[quoi] || 'Ton espace est prêt.';
    const rappel = quoi === 'taches' && window.Android?.rappels;   // les rappels n'existent que dans l'appli Android
    ecran(`<div class="milieu"><div class="ok">✓</div><h2>Bravo${r.prenom ? ' ' + esc(r.prenom) : ''} !</h2><p>${texte}</p>
      ${rappel ? `<div class="bloc"><b>🔔 Un rappel chaque jour ?</b><p>Pour ne rien oublier. Tu pourras le couper dans les Réglages.</p><div class="choix"><button id="ob-oui" aria-pressed="true">Oui, à 9 h</button><button id="ob-non" style="background:var(--t)">Pas maintenant</button></div></div>` : ''}</div>
      <button class="go" id="ob-go">Voir mon espace</button>`);
    $('#ob-go').onclick = fermer;
    if (!rappel) return;
    $('#ob-oui').onclick = () => {
      DB.data.reglages.rappels = { ...DB.data.reglages.rappels, taches: { on: true, h: '09:00' } }; DB.enregistrer();
      window.Android.permission?.(); if (typeof programmer === 'function') programmer();
      message('Rappel activé'); fermer();
    };
    $('#ob-non').onclick = fermer;
  }
  function ouvrir() {
    const g = DB.data.reglages; r = { prenom: g.prenom, nom: g.nom, genre: g.genre, situation: g.situation }; envies = [...(DB.data.interets || [])];
    boite = document.createElement('div'); boite.id = 'ob'; boite.setAttribute('role', 'dialog'); boite.setAttribute('aria-modal', 'true');
    document.body.appendChild(boite); document.body.style.overflow = 'hidden';
    bienvenue();
  }
  function fermer() {
    boite.remove(); document.body.style.overflow = '';
    if (location.hash && location.hash !== '#accueil') location.hash = 'accueil'; else naviguer();
  }

  /* Tableau de bord : inchangé, on ajoute seulement les rubriques choisies qui n'y sont pas */
  const acc = modules.find(x => x.id === 'accueil'), dessiner = acc.afficher;
  acc.afficher = el => {
    dessiner.call(acc, el);
    const choix = DB.data.interets || [], grilles = el.querySelectorAll('.aj-grille'), grille = grilles[grilles.length - 1];
    if (!grille) return;
    const livre = DB.liste('livres').find(l => l.page < l.pages), notes = DB.liste('notes').length, buts = DB.liste('objectifs').length;
    const plus = { livres: ['Lecture', livre ? esc(livre.titre) : 'Ajoute un livre'], priere: ['Prière', 'Horaires du jour'], objectifs: ['Objectifs', buts ? buts + ' en cours' : 'Fixe ton premier'], notes: ['Notes', notes ? notes + (notes > 1 ? ' notes' : ' note') : 'Écris la première'] };
    grille.insertAdjacentHTML('beforeend', choix.filter(id => plus[id]).map(id => `<a class="aj-carte" href="#${id}"><small>${plus[id][0]}</small><p><b style="font-size:1rem">${plus[id][1]}</b></p></a>`).join(''));
  };

  /* Bouton pour revoir cet accueil, dans les Réglages */
  const reg = modules.find(x => x.id === 'reglages'), avant = reg.afficher;
  reg.afficher = el => {
    avant.call(reg, el);
    const b = document.createElement('button'); b.className = 'btn second'; b.textContent = 'Choisir mes centres d’intérêt';
    b.onclick = ouvrir;
    const repere = el.querySelector('.pl-noir');
    repere ? repere.insertAdjacentElement('beforebegin', b) : el.append(b);
  };

  window.addEventListener('load', () => {
    const d = DB.data, dejaUtilisee = d.reglages.prenom || Object.values(d).some(v => Array.isArray(v) && v.length);
    if (!d.accueilFait && !dejaUtilisee) ouvrir();
  });
})();
