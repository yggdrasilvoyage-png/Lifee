/* ===== NOYAU : base de données, navigation, sauvegarde, accueil, réglages ===== */

const CLE = 'vie2027';

/* --- Base de données (stockée uniquement dans le téléphone) ---
   DB.liste('depenses') renvoie un tableau (créé s'il n'existe pas).
   Après toute modification : DB.enregistrer(). */
const DB = {
  data: { version: 1, reglages: { prenom: '', poids: '', devise: 'DA' }, derniereSauvegarde: null },
  charger() {
    try {
      const brut = localStorage.getItem(CLE);
      if (brut) { const d = JSON.parse(brut); this.data = { ...this.data, ...d, reglages: { ...this.data.reglages, ...d.reglages } }; }
    } catch (e) { console.error(e); }
  },
  enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(this.data)); return true; }
    catch (e) { message("Enregistrement impossible : l'espace est plein ou bloqué."); return false; }
  },
  liste(nom) { return this.data[nom] || (this.data[nom] = []); }
};

/* --- Outils partagés par tous les modules --- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aujourdhui = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; // "2027-01-01"
const dateLongue = d => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function message(texte) {
  const t = document.getElementById('toast'); t.textContent = texte; t.classList.add('on');
  clearTimeout(message.t); message.t = setTimeout(() => t.classList.remove('on'), 2600);
}
const ecranVide = (titre, texte) => `<div class="carte vide"><h1>${esc(titre)}</h1><p>${esc(texte)}</p></div>`;

/* --- Modules : chaque fichier de modules/ appelle registerModule({...}) ---
   { id, titre, ordre, afficher(element) } */
const modules = [];
function registerModule(m) { modules.push(m); }

/* --- Icônes de la barre de navigation (une par rubrique, id du module -> tracé SVG) --- */
const ICONES = {
  accueil: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M12 16.2s-2.6-1.6-2.6-3.2a1.5 1.5 0 0 1 2.6-.9 1.5 1.5 0 0 1 2.6.9c0 1.6-2.6 3.2-2.6 3.2z"/>',
  finances: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5z"/><circle cx="16" cy="13.5" r="1"/>',
  sommeil: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sport: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  repas: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8a2 2 0 0 1-2 2M9 3v6"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  bienetre: '<path d="M12 20c-5 0-8-3.5-8-8 5 0 8 3 8 8zm0 0c0-6 3-9 8-9 0 5-3 9-8 9z"/><path d="M12 20v-5"/>',
  personnel: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  priere: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M5 19h14"/>',
  jeux: '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4M15.5 12.5h.01M18 14.5h.01"/>',
  habitude: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
const icone = id => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[id] || '<circle cx="12" cy="12" r="6"/>'}</svg>`;

function naviguer() {
  const id = location.hash.slice(1) || 'accueil';
  const m = modules.find(x => x.id === id) || modules.find(x => x.id === 'accueil');
  const vue = document.getElementById('vue');
  vue.innerHTML = '';
  vue.dataset.page = m.id;                      // sert aux bannières photo (style.css)
  m.afficher(vue);
  const parent = m.parent && modules.find(x => x.id === m.parent);
  if (parent && !m.sansRetour) vue.insertAdjacentHTML('afterbegin', `<a class="retour" href="#${parent.id}">← ${esc(parent.titre)}</a>`);
  const actif = m.parent || m.id;
  document.querySelectorAll('#nav a').forEach(a => a.removeAttribute('aria-current'));
  document.querySelector('#nav a[data-id="' + actif + '"]')?.setAttribute('aria-current', 'page');
  window.scrollTo(0, 0);
}

function démarrer() {
  DB.charger();
  modules.sort((a, b) => a.ordre - b.ordre);
  document.getElementById('nav').innerHTML = modules.filter(m => !m.parent).map(m => `<a href="#${m.id}" data-id="${m.id}"><span class="ico">${icone(m.id)}</span><span>${esc(m.titre)}</span></a>`).join('');
  window.addEventListener('hashchange', naviguer);
  naviguer();
  navigator.storage?.persist?.();               // demande au téléphone de ne pas effacer les données
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
}

/* --- Sauvegarde et restauration --- */
function exporter() {
  DB.data.derniereSauvegarde = new Date().toISOString();
  DB.enregistrer();
  const blob = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'vie2027-sauvegarde-' + aujourdhui() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  message('Sauvegarde téléchargée');
}
function importer(fichier) {
  const lecteur = new FileReader();
  lecteur.onload = () => {
    try {
      const d = JSON.parse(lecteur.result);
      if (!d || typeof d !== 'object' || !d.version) throw new Error('format');
      if (!confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
      DB.data = d; DB.enregistrer(); message('Données restaurées'); naviguer();
    } catch (e) { message("Ce fichier n'est pas une sauvegarde valide."); }
  };
  lecteur.readAsText(fichier);
}
function joursDepuisSauvegarde() {
  const s = DB.data.derniereSauvegarde;
  return s ? Math.floor((Date.now() - new Date(s)) / 86400000) : null;
}

/* --- Page-carrefour d'une rubrique : liste de sous-rubriques ({id, titre, sous}) --- */
function hub(el, titre, intro, items) {
  el.innerHTML = `<h1>${esc(titre)}</h1><p class="date">${esc(intro)}</p>` + items.map(i =>
    `<a class="tuile large" href="#${i.id}"><span class="rond">${icone(i.id)}</span><div class="txt"><strong>${esc(i.titre)}</strong><small>${esc(i.sous)}</small></div>${CHEVRON}</a>`).join('');
}

/* --- Page-carrefour en grandes cartes photo ({id, titre, valeur, sous, image}) --- */
function hubPhotos(el, titre, intro, items) {
  el.innerHTML = `<h1>${esc(titre)}</h1><p class="date">${esc(intro)}</p>` + items.map(i =>
    `<a class="hp-carte" href="#${i.id}" style="background-image:linear-gradient(90deg,#000c 20%,#0002),url(img/${i.image}.jpg)"><span aria-hidden="true">›</span><small>${esc(i.titre)}</small><b>${esc(i.valeur)}</b><small>${esc(i.sous)}</small></a>`).join('');
}
const duJourDe = liste => DB.liste(liste).filter(x => x.date === aujourdhui());
const totalDe = (l, c) => l.reduce((s, x) => s + (Number(x[c]) || 0), 0);
const enHeures = m => m < 60 ? Math.round(m) + ' min' : Math.floor(m / 60) + 'h' + String(Math.round(m % 60)).padStart(2, '0');

/* --- Module Accueil : tableau de bord --- */
const fmtN = n => Math.round(n).toLocaleString('fr-FR');
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const SVG = (p, t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const FLECHE = SVG('<path d="M7 17L17 7M8 7h9v9"/>'), CHEVRON = SVG('<path d="M9 6l6 6-6 6"/>', 16);
function courbe(v) { // mini-graphique sur 7 valeurs
  const max = Math.max(...v, 1);
  const pts = v.map((y, i) => (i * 100 / (v.length - 1)).toFixed(1) + ',' + (26 - y / max * 22).toFixed(1)).join(' ');
  return `<svg class="courbe" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function tuile(id, titre, valeur, unite, bas) {
  return `<a class="tuile" href="#${id}"><div class="tete"><span class="rond">${icone(id)}</span><span class="t">${esc(titre)}</span>${CHEVRON}</div>
    <div class="bas"><div><strong>${valeur}</strong> <small>${unite}</small></div>${bas}</div></a>`;
}
/* --- Pastille de profil en haut de l'accueil (photo, sinon initiale) --- */
function avatarProfil() {
  const ph = DB.data.profil && DB.data.profil.photo, p = DB.data.reglages.prenom;
  return `<a class="pf-avatar" href="#profil" aria-label="Mon profil">${ph ? `<img src="${esc(ph)}" alt="">` : esc((p || '?').charAt(0).toUpperCase())}</a>`;
}
/* --- « Aujourd'hui » : petits graphiques remplis par les rubriques (7 derniers jours) --- */
function apercuJour() {
  const jours = [...Array(7)].map((_, k) => { const d = new Date(); d.setDate(d.getDate() - 6 + k); return ymd(d); });
  const h = jours[6];
  const serie = (liste, champ) => jours.map(j => DB.liste(liste).filter(x => x.date === j).reduce((s, x) => s + (Number(x[champ]) || 0), 0));
  const hm = m => m < 60 ? Math.round(m) + ' min' : Math.floor(m / 60) + 'h' + String(Math.round(m % 60)).padStart(2, '0');
  const barres = (v, couleur, max = Math.max(...v, 1)) => `<div class="aj-barres" aria-hidden="true">${v.map((y, i) => `<i style="height:${Math.max(6, Math.min(100, y / max * 100))}%${i === 6 ? ';background:' + couleur : ''}"></i>`).join('')}</div>`;
  const carte = (id, titre, valeur, unite, graphe, photo) => `<a class="aj-carte" href="#${id}">${photo ? `<img src="img/${photo}" alt="">` : ''}<small>${titre}</small><p><b>${valeur}</b> ${unite}</p>${graphe}</a>`;
  const anneau = (valeur, titre, part, signe) => `<a class="aj-carte" href="#sport"><span class="aj-rond" style="--p:${Math.min(100, part)}"><span aria-hidden="true">${signe}</span></span><p><b>${valeur}</b></p><small>${titre}</small></a>`;
  const brulees = serie('sport', 'kcal')[6], actif = serie('sport', 'sec')[6] / 60;
  const mange = serie('repas', 'kcal'), but = Number(DB.data.reglages.objectifKcal) || 2000;
  const jeu = serie('jeux_temps', 'min'), nuit = serie('sommeil', 'minutes'), butH = Number(DB.data.reglages.objectifSommeil) || 8;
  const taches = DB.liste('taches').filter(t => t.date === h), faites = taches.filter(t => t.fait).length;
  const parJour = jours.map(j => DB.liste('taches').filter(t => t.date === j && t.fait).length);
  // meilleure série en cours, sans jamais afficher le nom d'une habitude
  const num = d => Math.round(Date.parse(d) / 864e5);
  const sans = Math.max(0, ...DB.liste('habitudes').map(x => num(h) - Math.max(num(x.debut), ...(x.ecarts || []).map(e => num(e.d) + 1))));
  return `<h2>Aujourd’hui</h2>
    <div class="aj-grille">${anneau(fmtN(brulees), 'kcal brûlées', brulees / 3, '🔥')}${anneau(hm(actif), 'activité', actif / 0.3, '🏋️')}</div>
    <div class="aj-grille">${carte('repas', 'Calories mangées', fmtN(mange[6]), '/ ' + fmtN(but) + ' kcal', barres(mange, '#FFAD33'), 'banniere-repas.jpg')}
      ${carte('jeux', 'Temps de jeu', hm(jeu[6]), '', barres(jeu, '#151715'), 'banniere-jeux.jpg')}
      ${carte('sommeil', 'Sommeil', nuit[6] ? hm(nuit[6]) : '—', '/ ' + butH + ' h', barres(nuit, '#8C9BFF', butH * 60)).replace('aj-carte', 'aj-carte aj-large')}
      ${carte('taches', 'Tâches', faites + '/' + taches.length, 'faites', barres(parJour, '#151715'))}
      ${carte('habitudes', 'Habitudes', sans, 'jour' + (sans > 1 ? 's' : '') + ' de suite', '')}</div>`;
}
registerModule({
  id: 'accueil', titre: 'Accueil', ordre: 0,
  afficher(el) {
    const prenom = DB.data.reglages.prenom, dev = esc(DB.data.reglages.devise || 'DA');
    const ops = DB.liste('finances').filter(opPrincipale), mois = aujourdhui().slice(0, 7);
    const somme = (l, type) => l.filter(t => t.type === type).reduce((s, t) => s + t.montant, 0);
    const duMois = ops.filter(t => t.date.startsWith(mois));
    const rev = somme(duMois, 'revenu'), dep = somme(duMois, 'depense'), solde = rev - dep;
    const part = rev > 0 ? Math.min(1, dep / rev) : (dep > 0 ? 1 : 0);
    const j = joursDepuisSauvegarde(), alerte = j === null || j >= 7;
    const bx = (110 - 90 * Math.cos(Math.PI * part)).toFixed(1), by = (110 - 90 * Math.sin(Math.PI * part)).toFixed(1);
    const arc = part > 0 ? `<path d="M20 110A90 90 0 0 1 ${bx} ${by}" fill="none" stroke="url(#jg)" stroke-width="16" stroke-linecap="round"/>` : '';
    const dernieres = [...ops].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 3);
    const lignes = dernieres.length ? dernieres.map(t => `<div class="ac-op"><span class="rond">${icone('finances')}</span>
      <div><strong>${esc(t.note || t.categorie)}</strong><small>${esc(t.date.slice(8, 10) + '/' + t.date.slice(5, 7))} · ${esc(t.categorie)}</small></div>
      <strong class="${t.type === 'revenu' ? 'pos' : 'neg'}">${t.type === 'revenu' ? '+' : '−'} ${fmtN(t.montant)} ${dev}</strong></div>`).join('')
      : "<p>Aucune opération pour l'instant.</p>";
    el.innerHTML = `
      <div class="ac-haut">
        ${avatarProfil()}
        <img class="ac-logo" src="img/logo.png" alt="Lifee">
        <a class="ac-btn" href="#reglages" aria-label="${alerte ? 'Sauvegarde conseillée' : 'Sauvegarde et réglages'}">${SVG('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', 22)}${alerte ? '<i></i>' : ''}</a>
      </div>
      <section class="ac-resume">
        <header><h2>Résumé</h2><span class="ac-pastille">Ce mois</span></header>
        <svg class="jauge" viewBox="0 0 220 128" role="img" aria-label="Dépenses : ${Math.round(part * 100)} % des revenus du mois">
          <defs><linearGradient id="jg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#151715"/><stop offset="1" stop-color="#AEF20A"/></linearGradient></defs>
          <path d="M20 110A90 90 0 0 1 200 110" fill="none" stroke="#ECEEE8" stroke-width="16" stroke-linecap="round"/>${arc}
          <text x="110" y="82" text-anchor="middle" fill="#6E736B" font-size="12">Dépenses</text>
          <text x="110" y="108" text-anchor="middle" fill="#151715" font-size="22" font-weight="600">${fmtN(dep)} ${dev}</text>
        </svg>
        <div class="ac-duo"><div>Revenus <strong class="pos">+ ${fmtN(rev)}</strong></div><div>Reste <strong class="${solde < 0 ? 'neg' : 'pos'}">${solde < 0 ? '−' : '+'} ${fmtN(Math.abs(solde))}</strong></div></div>
      </section>
      <div class="ac-raccourcis">${[['finances', 'Finances'], ['sommeil', 'Sommeil'], ['sport', 'Sport'], ['repas', 'Repas']].map(([id, t]) => `<a href="#${id}"><span>${icone(id)}</span>${t}</a>`).join('')}</div>
      ${apercuJour()}
      ${typeof tachesAccueil === 'function' ? tachesAccueil() : ''}
      <h2>Dernières opérations</h2>${lignes}
      <a class="tuile large ${alerte ? 'alerte' : ''}" href="#reglages" style="margin-top:12px">
        <span class="rond">${SVG('<path d="M12 3v12M7 10l5 5 5-5M5 20h14"/>')}</span>
        <div class="txt"><strong>${alerte ? 'Pense à sauvegarder' : 'Sauvegarde à jour'}</strong>
          <small>${j === null ? "Aucune sauvegarde pour l'instant" : 'Dernière : il y a ' + j + ' jour' + (j > 1 ? 's' : '')}</small></div>
        <span class="rond noir">${FLECHE}</span>
      </a>`;
    if (typeof tachesAccueilBrancher === 'function') tachesAccueilBrancher(el);
  }
});

/* --- Module Réglages : le profil, avec les petits réglages tout en bas (voir modules/profil.js) --- */
registerModule({
  id: 'reglages', titre: 'Réglages', ordre: 99,
  afficher(el) {
    if (typeof afficherProfil === 'function') afficherProfil(el, true);
    else el.innerHTML = ecranVide('Réglages', 'Le fichier modules/profil.js est manquant.');
  }
});
