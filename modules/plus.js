/* Eau, rappels, sauvegarde auto, objectifs 2027 et bilan de la semaine. */
{
const R = () => DB.data.reglages;
const butEau = () => Number(R().objectifEau) || 2;
const jourIl = k => { const d = new Date(); d.setDate(d.getDate() - k); return ymd(d); };
const litres = ml => virgule2(ml / 1000) + ' L';
const virgule2 = v => String(Math.round(v * 100) / 100).replace('.', ',');
const bu = () => totalDe(duJourDe('eau'), 'ml');
const tube = (p, c = '#AEF20A') => `<div class="lv-tube"><i style="width:${Math.max(0, Math.min(100, p))}%;background:${c}"></i></div>`;

/* --- Rappels : on envoie au téléphone la liste datée des 30 prochains jours --- */
const RAPPELS = { eau: ['Boire de l’eau', '10:00'], priere: ['Prières', ''], taches: ['Mes tâches', '09:00'], sommeil: ['Aller dormir', '22:30'] };
const reglage = id => ({ on: false, h: RAPPELS[id][1], ...(R().rappels || {})[id] });
function programmer() {
  if (!window.Android?.rappels) return;
  const liste = [], mois = DB.data.priereHoraires || {};
  for (let k = 0; k < 30; k++) {
    const j = jourIl(-k), ajouter = (h, titre, texte) => { const t = new Date(j + 'T' + h).getTime(); if (t > Date.now()) liste.push({ t, titre, texte }); };
    if (reglage('eau').on) ['10:00', '12:00', '14:00', '16:00', '18:00'].forEach(h => ajouter(h, 'Boire de l’eau', 'Un verre d’eau maintenant.'));
    if (reglage('taches').on) ajouter(reglage('taches').h, 'Mes tâches', 'Regarde ce que tu as à faire aujourd’hui.');
    if (reglage('sommeil').on) ajouter(reglage('sommeil').h, 'Aller dormir', 'Il est temps de préparer ta nuit.');
    if (reglage('priere').on) (mois[j.slice(0, 7)]?.[j] || []).forEach((h, i) => ajouter(h, ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'][i], 'C’est l’heure de la prière.'));
  }
  Android.rappels(JSON.stringify(liste));
}

/* --- Sauvegarde automatique (Téléchargements/Lifee, un fichier par jour de la semaine) --- */
function sauverAuto() {
  if (!window.Android?.autoSauver) return;
  if (!Object.values(DB.data).some(v => Array.isArray(v) && v.length) && !DB.data.profil) return;
  Android.autoSauver(JSON.stringify(DB.data));
}
document.addEventListener('visibilitychange', () => { sauverAuto(); programmer(); });
window.addEventListener('load', () => setTimeout(() => { sauverAuto(); programmer(); }, 1500));

/* --- Réglages : onglets Profil / Réglages --- */
let onglet = 'profil';
window.ongletsReglages = el => {
  const pf = el.querySelector('.pf'), feuille = el.querySelector('.pf-feuille'), titre = [...feuille.querySelectorAll('h2')].find(h => h.textContent === 'Réglages');
  if (!titre) return;
  pf.classList.add('esp');
  const zone = document.createElement('div');
  while (titre.nextSibling) zone.appendChild(titre.nextSibling);
  titre.remove();
  const resume = [...feuille.querySelectorAll('h2')].find(h => h.textContent === 'Mon résumé');
  resume?.nextElementSibling.remove(); resume?.remove();
  const poids = Number(R().poids), cible = Number(R().poidsCible);
  if (poids && !R().poidsDepart) { R().poidsDepart = poids; DB.enregistrer(); }
  if (poids && cible) {
    const dep = Number(R().poidsDepart), p = poids === cible ? 100 : dep === cible ? 0 : Math.round((dep - poids) / (dep - cible) * 100);
    feuille.querySelector('.pf-stats').insertAdjacentHTML('afterend', `<div class="pl-carte"><strong>Objectif de poids : ${virgule2(cible)} kg</strong><small>Départ ${virgule2(dep)} kg · actuel ${virgule2(poids)} kg</small>${tube(p)}<small>${Math.max(0, Math.min(100, p))} % du chemin</small></div>`);
  }
  const champ = (cle, nom, def, pas) => `<label class="pl-ligne">${nom}<input type="number" min="0" step="${pas}" inputmode="decimal" data-but="${cle}" value="${esc(R()[cle] || def)}"></label>`;
  const j = joursDepuisSauvegarde();
  zone.insertAdjacentHTML('afterbegin', `<div class="pl-carte pl-noir"><strong>Sauvegarde</strong><small>${window.Android ? 'Copie automatique dans Téléchargements/Lifee à chaque utilisation.' : 'Vos données restent sur cet appareil.'}${j === null ? '' : ' Dernière copie manuelle : il y a ' + j + ' j.'}</small></div>
    <h2>Mes objectifs</h2><div class="pl-carte">${champ('objectifKcal', '🔥 Calories par jour', 2000, 50)}${champ('objectifSommeil', '🌙 Heures de sommeil', 8, .5)}${champ('poidsCible', '⚖️ Poids à atteindre (kg)', '', .1)}${champ('objectifPas', '👟 Pas par jour', 8000, 500)}${champ('objectifEau', '💧 Eau par jour (litres)', 2, .1)}</div>
    <h2>Rappels</h2><div class="pl-carte">${Object.entries(RAPPELS).map(([id, [nom, h]]) => `<div class="pl-ligne"><label><input type="checkbox" data-rappel="${id}" ${reglage(id).on ? 'checked' : ''}> ${nom}</label>${h && id !== 'eau' ? `<input type="time" data-heure="${id}" value="${reglage(id).h}" aria-label="Heure : ${nom}">` : `<small>${id === 'eau' ? '10 h à 18 h' : 'à chaque prière'}</small>`}</div>`).join('')}</div>`);
  zone.addEventListener('change', e => {
    const d = e.target.dataset, id = d.rappel || d.heure;
    if (d.but) { R()[d.but] = e.target.value; DB.enregistrer(); message('Objectif enregistré'); return; }
    if (!id) return;
    R().rappels = { ...R().rappels, [id]: { ...reglage(id), ...(d.rappel ? { on: e.target.checked } : { h: e.target.value || RAPPELS[id][1] }) } };
    DB.enregistrer();
    if (e.target.checked) window.Android?.permission();
    programmer();
    if (id === 'priere' && !DB.data.priereHoraires) message('Ouvre la rubrique Prière pour charger les horaires.');
  });
  const profil = document.createElement('div');
  while (feuille.firstChild) profil.appendChild(feuille.firstChild);
  const barre = document.createElement('div'); barre.className = 'lv-onglets';
  const montrer = () => {
    barre.innerHTML = [['profil', 'Profil'], ['reglages', 'Réglages']].map(([id, t]) => `<button data-o="${id}" aria-pressed="${onglet === id}">${t}</button>`).join('');
    profil.hidden = onglet !== 'profil'; zone.hidden = !profil.hidden; el.querySelector('.pf-photo').hidden = profil.hidden;
  };
  barre.onclick = e => { if (e.target.dataset.o) { onglet = e.target.dataset.o; montrer(); } };
  feuille.append(barre, profil, zone); montrer();
};

const module_ = id => modules.find(m => m.id === id);
const envelopper = (id, apres) => { const m = module_(id); if (!m) return; const f = m.afficher.bind(m); m.afficher = el => { f(el); apres(el); }; };

/* --- Eau dans Sport --- */
const carteEau = () => `<small>💧 Eau aujourd’hui</small><strong>${litres(bu())} / ${virgule2(butEau())} L</strong>${tube(bu() / butEau() / 10, '#4DB8F0')}
  <div class="pl-boutons"><button data-eau="250">+ 250 ml</button><button data-eau="500">+ 500 ml</button><button data-eau="0">Annuler</button></div>`;
envelopper('sport', el => {
  const boite = el.querySelector('.sp') || el.firstElementChild;
  const carte = document.createElement('div'); carte.className = 'pl-carte pl-eau'; carte.innerHTML = carteEau();
  carte.onclick = e => {
    const v = e.target.dataset.eau; if (v === undefined) return; e.stopPropagation();
    if (+v) DB.liste('eau').push({ id: Date.now(), date: aujourdhui(), ml: +v });
    else { const d = duJourDe('eau').pop(); if (d) DB.data.eau = DB.liste('eau').filter(x => x !== d); }
    DB.enregistrer(); carte.innerHTML = carteEau();
  };
  // seulement dans l'onglet Accueil, sous les boutons Accueil / Séance
  const placer = () => { const o = boite.querySelector('.sp-onglets'); if (o && !carte.isConnected && o.querySelector('[data-o="accueil"][aria-pressed="true"]')) o.after(carte); };
  new MutationObserver(placer).observe(boite, { childList: true }); placer();
});

/* --- Accueil : rond de l'eau et accès au bilan --- */
envelopper('accueil', el => {
  const g = el.querySelector('.aj-grille'); if (!g) return;
  g.style.gridTemplateColumns = '1fr 1fr 1fr';
  g.insertAdjacentHTML('beforeend', `<a class="aj-carte" href="#sport"><span class="aj-rond" style="--p:${Math.min(100, bu() / butEau() / 10)}"><span aria-hidden="true">💧</span></span><p><b>${litres(bu())}</b></p><small>sur ${virgule2(butEau())} L</small></a>`);
  g.insertAdjacentHTML('beforebegin', '<a class="btn pl-bilan" href="#bilan">Voir le bilan de la semaine</a>');
});

/* --- Objectifs 2027 --- */
registerModule({
  id: 'objectifs', titre: 'Objectifs 2027', parent: 'personnel', ordre: 10,
  afficher(el) {
    const boite = document.createElement('div'); el.replaceChildren(boite);
    const dessiner = () => boite.innerHTML = `<h1>Objectifs 2027</h1><p class="date">Ta progression sur l’année</p>
      ${DB.liste('objectifs').map(o => { const p = Math.round(o.actuel / o.cible * 100); return `<div class="pl-carte"><strong>${esc(o.titre)}</strong>${tube(p)}<small>${fmtN(o.actuel)} sur ${fmtN(o.cible)} ${esc(o.unite)} · ${p} %</small>
        <label class="pl-ligne">Où j’en suis<input type="number" min="0" step="any" data-id="${o.id}" value="${o.actuel}"></label><button class="sup" data-sup="${o.id}">Supprimer</button></div>`; }).join('') || '<p class="date">Aucun objectif pour l’instant.</p>'}
      <h2>Nouvel objectif</h2><form class="pl-carte pl-form"><input name="titre" placeholder="Lire des livres" aria-label="Objectif" required maxlength="80"><input name="cible" type="number" min="0.01" step="any" placeholder="Cible (ex. 12)" aria-label="Cible" required><input name="unite" placeholder="Unité (livres, DA, km…)" aria-label="Unité" maxlength="20"><button class="btn">Ajouter</button></form>`;
    boite.onsubmit = e => { e.preventDefault(); const f = e.target.elements;
      DB.liste('objectifs').push({ id: Date.now(), titre: f.titre.value.trim(), cible: Number(f.cible.value), unite: f.unite.value.trim(), actuel: 0 }); DB.enregistrer(); dessiner(); };
    boite.onchange = e => { const o = DB.liste('objectifs').find(x => String(x.id) === e.target.dataset.id); if (o) { o.actuel = Math.max(0, Number(e.target.value) || 0); DB.enregistrer(); dessiner(); } };
    boite.onclick = e => { const id = e.target.dataset.sup; if (id && confirm('Supprimer cet objectif ?')) { DB.data.objectifs = DB.liste('objectifs').filter(x => String(x.id) !== id); DB.enregistrer(); dessiner(); } };
    dessiner();
  }
});

/* --- Bilan : 7 derniers jours comparés aux 7 précédents --- */
registerModule({
  id: 'bilan', titre: 'Bilan de la semaine', parent: 'accueil', ordre: 11,
  afficher(el) {
    const periode = d => Array.from({ length: 7 }, (_, k) => jourIl(k + d));
    const [a, b] = [periode(0), periode(7)];
    const dans = (nom, j) => DB.liste(nom).filter(x => j.includes(x.date));
    const moyenne = (nom, c, j) => { const l = dans(nom, j), n = new Set(l.map(x => x.date)).size; return n ? totalDe(l, c) / n : 0; };
    const lignes = [
      ['🏋️ Sport', j => totalDe(dans('sport', j), 'sec') / 60, enHeures],
      ['🌙 Sommeil par nuit', j => moyenne('sommeil', 'minutes', j), enHeures],
      ['💧 Eau par jour', j => moyenne('eau', 'ml', j), litres],
      ['🔥 Calories par jour noté', j => moyenne('repas', 'kcal', j), v => fmtN(Math.round(v))],
      ['💰 Dépenses', j => totalDe(dans('finances', j).filter(opPrincipale).filter(x => x.type === 'depense'), 'montant'), v => fmtN(v) + ' ' + esc(R().devise || 'DA')],
      ['🎮 Jeux vidéo', j => totalDe(dans('jeux_temps', j), 'min'), enHeures],
      ['✅ Tâches faites', j => dans('taches', j).filter(t => t.fait).length, v => String(v)]
    ];
    el.innerHTML = `<h1>Bilan de la semaine</h1><p class="date">7 derniers jours, comparés aux 7 précédents</p>` +
      lignes.map(([t, calc, f]) => `<div class="pl-carte pl-ligne"><span>${t}<small>avant : ${f(calc(b))}</small></span><strong>${f(calc(a))}</strong></div>`).join('');
  }
});
}
