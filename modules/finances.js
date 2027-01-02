/* Module Finances — comptes, périodes, liste par mois, ajout.
   Données : DB.liste('finances') = { id, date:'2027-01-15', type:'depense'|'revenu', montant, categorie, note, compte }
             DB.liste('comptes')  = { id, nom, sous, solde0, th }   (solde0 = solde de départ du compte)
             DB.liste('categoriesFin') = { id, nom, type, ico }   (catégories ajoutées par l'utilisateur)
   Le style est injecté par ce fichier (voir CSS plus bas) : rien à ajouter dans style.css. */
(function () {
  const CATS = {
    depense: ['Alimentation', 'Transport', 'Voiture', 'Logement', 'Santé', 'Loisirs', 'Vêtements', 'Téléphone', 'Internet', 'Tabac', 'Restaurant', 'Maison', 'Études', 'Abonnements', 'Cadeaux', 'Famille', 'Beauté', 'Sport', 'Voyage', 'Sadaqa', 'Autres'],
    revenu: ['Salaire', 'Autre revenu']
  };
  const SV = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    'Alimentation': '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8a2 2 0 0 1-2 2M9 3v6M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
    'Transport': '<rect x="5" y="4" width="14" height="13" rx="2"/><path d="M5 11h14M8 20v-3M16 20v-3M8.5 14.5h.01M15.5 14.5h.01"/>',
    'Voiture': '<path d="M4 17v-5l2-5h12l2 5v5z"/><path d="M4 12h16M7.5 14.5h.01M16.5 14.5h.01"/>',
    'Logement': '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>',
    'Santé': '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    'Loisirs': '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4M15.5 12.5h.01M18 14.5h.01"/>',
    'Vêtements': '<path d="M8 4L3 7l2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
    'Téléphone': '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    'Internet': '<path d="M3 9a14 14 0 0 1 18 0M6 12.5a9.5 9.5 0 0 1 12 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>',
    'Tabac': '<path d="M3 15h14v3H3zM20 15v3"/><path d="M18 12c0-1.5 1.5-1.5 1.5-3S18 7.5 18 6"/>',
    'Autres': '<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
    'Salaire': '<path d="M12 4v13M6 12l6 6 6-6"/>',
    'Autre revenu': '<path d="M12 5v14M5 12h14"/>'
  };
  ICO['Téléphone et internet'] = ICO['Téléphone'];   // anciennes opérations
  ICO['Autre'] = ICO['Autres'];
  /* pictogrammes proposés pour les catégories créées par l'utilisateur */
  const PICTOS = {
    panier: '<path d="M4 9h16l-1.5 10h-13zM8 9l3-5M16 9l-3-5"/>',
    cafe: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>',
    cadeau: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9S10.5 4 8 5.5 9 9 12 9zm0 0s1.500-5 4-3.5S15 9 12 9z"/>',
    animal: '<path d="M12 12.500c-3 0-5.500 3.500-5.500 5.500s1.500 2.500 3 2 1.500-.8 2.500-.8 1 .3 2.500.8 3 0 3-2-2.500-5.500-5.500-5.500z"/><circle cx="5" cy="11" r="1.800"/><circle cx="9" cy="6" r="1.800"/><circle cx="15" cy="6" r="1.800"/><circle cx="19" cy="11" r="1.800"/>',
    personnes: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5.500a3 3 0 0 1 0 5.500M17 14.500a6 6 0 0 1 4 5.500"/>',
    livre: '<path d="M12 6C10 4.500 7 4.500 4 5v14c3-.5 6-.5 8 1 2-1.500 5-1.500 8-1V5c-3-.5-6-.5-8 1zM12 6v14"/>',
    avion: '<path d="M10.500 13.500L3 11l1.500-1.500 7 .5 4.500-4.500c1-1 3-2 3.500-1.500s-.5 2.500-1.500 3.500L13.500 12l.5 7-1.500 1.500-2.500-7.500-3 3v3l-1.500 1-1-3.500L1 15.500l1-1.500h3z"/>',
    outil: '<path d="M14.500 6a4 4 0 0 1 5-2l-2.500 2.500.5 2 2 .5L22 6.500a4 4 0 0 1-5.500 5L8 20a2 2 0 0 1-3-3l8.500-8.500a4 4 0 0 1 1-2.500z"/>',
    etoile: '<path d="M12 4l2.400 5 5.400.7-4 3.700 1 5.400-4.800-2.700-4.800 2.700 1-5.400-4-3.700 5.400-.7z"/>',
    musique: '<path d="M9 18V5l10-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
    photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
    ampoule: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11c.5.5.5 1 .5 1.500h6c0-.5 0-1 .5-1.500A6 6 0 0 0 12 3z"/>',
    goutte: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>',
    flamme: '<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 0 2 1 3 2 3 0-3 0-6 1.500-9z"/>',
    haltere: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
    ciseaux: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.500 8L20 19M8.500 16L20 5"/>',
    croissant: '<path d="M19 15A8 8 0 1 1 10 4a7 7 0 0 0 9 11zM17 5v4M15 7h4"/>',
    banque: '<path d="M3 9l9-5 9 5zM5 10v8M9.500 10v8M14.500 10v8M19 10v8M3 20h18"/>',
    piece: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v10M14.500 9.500c-.5-1-4.500-1.500-4.500.8s5 1.200 5 3.500-4.500 2-5 .8"/>',
    ordi: '<path d="M5 5h14v10H5zM2 19h20l-2-4H4z"/>',
    plante: '<path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3 2.500-5 7-5 0 3.500-3 5-7 5z"/>',
    parapluie: '<path d="M3 12a9 9 0 0 1 18 0zM12 12v6a2 2 0 0 1-4 0"/>',
    ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>',
    coeur: ICO['Santé']
  };
  Object.assign(ICO, { 'Restaurant': PICTOS.cafe, 'Maison': PICTOS.ampoule, 'Études': PICTOS.livre, 'Abonnements': PICTOS.ticket, 'Cadeaux': PICTOS.cadeau,
    'Famille': PICTOS.personnes, 'Beauté': PICTOS.ciseaux, 'Sport': PICTOS.haltere, 'Voyage': PICTOS.avion, 'Sadaqa': PICTOS.croissant });
  const perso = () => DB.liste('categoriesFin');
  const ico = c => { const p = perso().find(x => x.nom === c); return SV((p && PICTOS[p.ico]) || ICO[c] || ICO['Autres']); };
  const nomsCats = t => [...perso().filter(x => x.type === t).map(x => x.nom), ...CATS[t]];
  const CHEV = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const DEFAUTS = [
    { id: 'poche', nom: 'Argent de poche', sous: 'Espèces', solde0: 0, th: 'lime' },
    { id: 'banque', nom: 'Banque DA', sous: 'Compte bancaire', solde0: 0, th: 'bleu' },
    { id: 'devise', nom: 'Banque devise', sous: 'Compte en devises', solde0: 0, th: 'orange' }
  ];
  const comptes = () => {
    const l = DB.liste('comptes');
    if (!l.length) { DEFAUTS.forEach(c => l.push({ ...c })); DB.enregistrer(); }
    return l;
  };

  /* --- état de l'écran --- */
  let periode = 'mois', mois = aujourdhui().slice(0, 7), de = mois + '-01', a = aujourdhui();
  let ftype = 'tous', fcompte = 'tous', filtres = false, limite = 5;
  let type = 'depense', fcpt = null, fcat = 'Alimentation', toutesCats = false, carteVue = 0;
  const COURT = 5;   /* opérations visibles avant « Tout voir » */

  const decaler = (m, n) => { const [y, b] = m.split('-').map(Number); const d = new Date(y, b - 1 + n, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const libelleMois = m => { const [y, b] = m.split('-').map(Number); return new Date(y, b - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const court = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const plage = () => {
    const h = aujourdhui().slice(0, 7);
    if (periode === 'mois') return [mois + '-01', mois + '-31'];
    if (periode === '6m') return [decaler(h, -5) + '-01', h + '-31'];
    if (periode === '1a') return [decaler(h, -11) + '-01', h + '-31'];
    return [de, a];
  };
  const PERIODES = [['mois', 'Mois'], ['6m', '6 mois'], ['1a', '1 an'], ['perso', 'Période']];

  const num = n => Math.abs(Number(n)).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const svg = d => CHEV(d);
  const fermerFeuille = () => document.getElementById('f-voile')?.remove();
  window.addEventListener('hashchange', fermerFeuille);

  function afficher(el) {
    injecterCSS();
    fermerFeuille();
    const devBrut = DB.data.reglages.devise || 'DA';
    const fmtD = (n, d) => num(n) + ' ' + esc(d);
    LifeeCartes.injecterStyle();
    const cpts = comptes();
    if (!fcpt || !cpts.some(c => c.id === fcpt)) fcpt = cpts[0].id;
    const nomDe = id => (cpts.find(c => c.id === id) || cpts[0]).nom;
    const tous = DB.liste('finances');
    const cid = t => (t.compte && cpts.some(c => c.id === t.compte)) ? t.compte : cpts[0].id;
    const devDe = id => LifeeCartes.libelle(cpts.find(c => c.id === id) || cpts[0]);
    const devOp = t => devDe(cid(t));
    const soldeDe = c => (c.solde0 || 0) + tous.filter(t => cid(t) === c.id).reduce((s, t) => s + (t.type === 'revenu' ? t.montant : -t.montant), 0);

    const [d1, d2] = plage();
    const dansPeriode = tous.filter(t => t.date >= d1 && t.date <= d2 && (fcompte === 'tous' || cid(t) === fcompte));
    const ops = dansPeriode.filter(t => ftype === 'tous' || t.type === ftype)
      .sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id);

    /* résumé : un bloc par devise, on ne mélange jamais deux devises */
    const par = {};
    dansPeriode.forEach(t => { const d = devOp(t), p = par[d] || (par[d] = { dep: 0, rev: 0 }); if (t.type === 'depense') p.dep += t.montant; else p.rev += t.montant; });
    if (!Object.keys(par).length) par[fcompte === 'tous' ? devBrut : devDe(fcompte)] = { dep: 0, rev: 0 };
    const bilan = Object.entries(par).sort(([x], [y]) => (y === devBrut) - (x === devBrut)).map(([d, p]) => {
      const reste = p.rev - p.dep, part = p.rev ? Math.round(p.dep / p.rev * 100) : 0;
      return `<div class="f-res"><div class="f-som"><strong>${fmtD(p.dep, d)}</strong><span>${p.rev ? 'dépensés sur ' + fmtD(p.rev, d) + ' reçus' : 'dépensés'}</span></div>
        <div class="f-barre"><i class="${reste < 0 && p.rev ? 'trop' : ''}" style="width:${p.rev ? Math.min(100, part) : 0}%"></i></div>
        <div class="f-pied">${p.rev ? `<span>${part} % de tes revenus</span><span>${reste < 0 ? 'Dépassé de' : 'Reste'} <b class="${reste < 0 ? 'neg' : 'pos'}">${fmtD(reste, d)}</b></span>` : '<span>Aucun revenu sur cette période</span>'}</div></div>`;
    }).join('');
    const titrePeriode = periode === 'mois'
      ? `<div class="f-mois"><button type="button" id="m-prec" aria-label="Mois précédent">${svg('<path d="M15 6l-6 6 6 6"/>')}</button><strong>${esc(cap(libelleMois(mois)))}</strong><button type="button" id="m-suiv" aria-label="Mois suivant">${svg('<path d="M9 6l6 6-6 6"/>')}</button></div>`
      : `<strong class="f-titre">${{ '6m': '6 derniers mois', '1a': '12 derniers mois', 'perso': 'Période choisie' }[periode]}</strong>`;

    const jour = t => t.date === aujourdhui() ? 'Aujourd’hui' : court(t.date);
    const ligne = t => `<div class="f-rang"><button type="button" class="f-op" aria-label="${esc(t.categorie)}, options">
        <span class="f-ic">${ico(t.categorie)}</span>
        <span class="f-t"><strong>${esc(t.categorie)}</strong><small>${esc(jour(t))}${t.note ? ' · ' + esc(t.note) : ''}</small></span>
        <span class="f-m ${t.type === 'revenu' ? 'pos' : ''}">${t.type === 'revenu' ? '+' : '−'}${fmtD(t.montant, devOp(t))}</span>
      </button><div class="f-del"><small>${esc(nomDe(cid(t)))}</small><button type="button" class="sup" data-id="${t.id}">Supprimer cette opération</button></div></div>`;
    let liste = '', cur = '';
    const plusieursMois = new Set(ops.map(t => t.date.slice(0, 7))).size > 1;
    ops.slice(0, limite).forEach(t => {
      const k = t.date.slice(0, 7);
      if (plusieursMois && k !== cur) { cur = k; liste += `<div class="f-gr">${esc(cap(libelleMois(k)))}</div>`; }
      liste += ligne(t);
    });
    if (!ops.length) liste = '<p class="f-vide">Aucune opération sur cette période.</p>';
    if (ops.length > limite && limite > COURT) liste += `<button type="button" class="f-voir" id="f-voir">Afficher plus (${ops.length - limite})</button>`;
    const lienTout = ops.length > COURT ? `<button type="button" id="f-tout">${limite > COURT ? 'Réduire' : 'Tout voir'}</button>` : '';

    const sl = el.querySelector('#f-cartes')?.scrollLeft || 0;
    const actifFiltre = ftype !== 'tous' || fcompte !== 'tous';
    const action = (id, nom, d, plus = '') => `<button type="button" id="${id}" class="f-panneau f-action" ${plus}>${svg(d)}<span>${nom}</span></button>`;
    el.innerHTML = `<div class="fin">
      <h1>Finances</h1>
      <div class="f-cartes" id="f-cartes">${cpts.map(c => { const s = soldeDe(c);
        const info = [c.sous, c.derniers4 ? '•••• ' + c.derniers4 : '', c.titulaire].filter(Boolean).map(esc).join(' · ');
        return `<article class="f-carte ${LifeeCartes.classe(c)}">
        <div class="f-ch"><span class="f-id">${LifeeCartes.logoHTML(c)}<b>${esc(c.nom)}</b></span></div>
        <div class="f-solde">${s < 0 ? '−' : ''}${num(s)} <small>${esc(LifeeCartes.libelle(c))}</small></div><p>${info}</p></article>`; }).join('')}<button type="button" class="f-carte-plus" id="f-addcarte">+ Ajouter une carte</button></div>
      <div class="f-pts">${cpts.map(() => '<i></i>').join('')}<i></i></div>

      <div class="f-actions">
        ${action('f-dep', 'Dépense', '<path d="M5 12h14"/>')}
        ${action('f-rev', 'Revenu', '<path d="M12 5v14M5 12h14"/>')}
        ${action('f-filtre', 'Filtrer' + (actifFiltre ? '<i class="f-pastille"></i>' : ''), '<path d="M4 7h16M7 12h10M10 17h4"/>', `aria-expanded="${filtres}"`)}
        ${action('f-modif', 'Modifier', '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>')}
      </div>
      ${filtres ? `<div class="f-panneau f-filtres"><p class="f-lab">Type</p><div class="f-chips">${[['tous', 'Tout'], ['depense', 'Dépenses'], ['revenu', 'Revenus']].map(([v, l]) => `<button type="button" class="${ftype === v ? 'on' : ''}" data-ft="${v}">${l}</button>`).join('')}</div>
        <p class="f-lab">Compte</p><div class="f-chips"><button type="button" class="${fcompte === 'tous' ? 'on' : ''}" data-fc="tous">Tous</button>${cpts.map(c => `<button type="button" class="${fcompte === c.id ? 'on' : ''}" data-fc="${esc(c.id)}">${esc(c.nom)}</button>`).join('')}</div></div>` : ''}

      <section class="f-panneau f-carte-mois">
        <div class="f-entete">${titrePeriode}<select id="f-periode" aria-label="Période">${PERIODES.map(([v, l]) => `<option value="${v}" ${periode === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${periode === 'perso' ? `<div class="f-perso"><label>Du<input type="date" id="f-de" value="${esc(de)}"></label><label>Au<input type="date" id="f-a" value="${esc(a)}"></label></div>` : ''}
        ${bilan}
      </section>

      <div class="f-tt"><h2>Opérations</h2>${lienTout}</div>
      <div class="f-panneau f-liste">${liste}</div></div>`;

    /* cartes des comptes : points indicateurs et position conservée */
    const car = el.querySelector('#f-cartes'), pts = el.querySelectorAll('.f-pts i');
    const majPts = () => { const w = car.firstElementChild.getBoundingClientRect().width + 14;
      carteVue = Math.min(pts.length - 1, Math.max(0, Math.round(car.scrollLeft / w))); pts.forEach((p, k) => p.classList.toggle('on', k === carteVue)); };
    car.scrollLeft = sl; car.addEventListener('scroll', majPts, { passive: true }); majPts();
    const enregistrerCarte = (c, neuve) => {
      if (neuve) cpts.push(c);
      else Object.assign(cpts.find(x => x.id === c.id), c);
      if (DB.enregistrer()) message(neuve ? 'Carte ajoutée' : 'Carte modifiée');
      afficher(el);
    };
    const supprimerCarte = c => {
      const autre = cpts.find(x => x.id !== c.id), liees = tous.filter(t => t.compte === c.id);
      if (!confirm(liees.length ? 'Supprimer « ' + c.nom + ' » ? Ses ' + liees.length + ' opération(s) seront rattachées à « ' + autre.nom + ' ».' : 'Supprimer « ' + c.nom + ' » ?')) return false;
      liees.forEach(t => { t.compte = autre.id; });
      cpts.splice(cpts.findIndex(x => x.id === c.id), 1);
      if (fcompte === c.id) fcompte = 'tous';
      if (fcpt === c.id) fcpt = null;
      DB.enregistrer(); message('Carte supprimée'); afficher(el);
    };
    const nouvelleCarte = () => LifeeCartes.editeur(null, { surEnregistrer: c => enregistrerCarte(c, true) });
    el.querySelector('#f-addcarte').onclick = nouvelleCarte;
    el.querySelector('#f-modif').onclick = () => {
      if (!cpts[carteVue]) return nouvelleCarte();
      LifeeCartes.editeur(cpts[carteVue], { peutSupprimer: cpts.length > 1, surEnregistrer: c => enregistrerCarte(c, false), surSupprimer: supprimerCarte });
    };

    /* saisie : le compte affiché en haut est présélectionné */
    const saisir = t => { type = t; if (cpts[carteVue]) fcpt = cpts[carteVue].id; toutesCats = false; ouvrirFeuille(el, cpts, devDe); };
    el.querySelector('#f-dep').onclick = () => saisir('depense');
    el.querySelector('#f-rev').onclick = () => saisir('revenu');

    /* filtres, périodes, liste */
    const maj = () => { limite = COURT; afficher(el); };
    el.querySelector('#f-filtre').onclick = () => { filtres = !filtres; afficher(el); };
    el.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { ftype = b.dataset.ft; maj(); });
    el.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { fcompte = b.dataset.fc; maj(); });
    el.querySelector('#f-periode').onchange = e => { periode = e.target.value; maj(); };
    el.querySelector('#m-prec')?.addEventListener('click', () => { mois = decaler(mois, -1); maj(); });
    el.querySelector('#m-suiv')?.addEventListener('click', () => { mois = decaler(mois, 1); maj(); });
    el.querySelector('#f-de')?.addEventListener('change', e => { de = e.target.value || de; maj(); });
    el.querySelector('#f-a')?.addEventListener('change', e => { a = e.target.value || a; maj(); });
    el.querySelector('#f-tout')?.addEventListener('click', () => { limite = limite > COURT ? COURT : 30; afficher(el); });
    el.querySelector('#f-voir')?.addEventListener('click', () => { limite += 30; afficher(el); });
    el.querySelectorAll('.f-op').forEach(b => b.onclick = () => b.parentElement.classList.toggle('ouvert'));
    el.querySelectorAll('.sup').forEach(b => b.onclick = () => {
      if (!confirm('Supprimer cette opération ?')) return;
      const l = DB.liste('finances'); l.splice(l.findIndex(t => t.id == b.dataset.id), 1);
      DB.enregistrer(); message('Supprimée'); afficher(el);
    });
  }

  /* --- feuille de saisie (montant, compte, catégorie) et création d'une catégorie --- */
  function ouvrirFeuille(el, cpts, devDe) {
    fermerFeuille();
    const v = document.createElement('div'); v.id = 'f-voile';
    v.innerHTML = `<section class="f-feuille" role="dialog" aria-modal="true" aria-label="Nouvelle opération">
      <button type="button" class="f-poignee" aria-label="Fermer"></button>
      <div id="f-saisie">
        <div class="f-seg" id="f-seg"></div>
        <div class="f-montant"><input id="f-montant" type="number" inputmode="decimal" min="0" step="any" placeholder="0" aria-label="Montant"><span id="f-dev"></span></div>
        <div class="f-comptes" id="f-cc"></div>
        <p class="f-lab">Catégorie</p><div class="f-grille" id="f-cg"></div>
        <button type="button" class="f-retirer" id="f-retirer" hidden>Supprimer cette catégorie</button>
        <div class="f-duo"><input id="f-note" autocomplete="off" maxlength="60" placeholder="Note…" aria-label="Note"><input id="f-date" type="date" aria-label="Date" value="${esc(aujourdhui().startsWith(mois) || periode !== 'mois' ? aujourdhui() : mois + '-01')}"></div>
        <button type="button" class="f-btn" id="f-ajouter"></button>
      </div>
      <div id="f-nouvelle" hidden>
        <h2>Nouvelle catégorie</h2>
        <input id="f-nom" autocomplete="off" maxlength="18" placeholder="Nom de la catégorie" aria-label="Nom de la catégorie">
        <p class="f-lab">Choisis une icône</p>
        <div class="f-pictos">${Object.entries(PICTOS).map(([k, d]) => `<button type="button" data-picto="${k}" aria-label="Icône ${k}" aria-pressed="false">${SV(d)}</button>`).join('')}</div>
        <button type="button" class="f-btn" id="f-creer">Créer la catégorie</button>
        <button type="button" class="f-annuler" id="f-annuler">Annuler</button>
      </div></section>`;
    document.body.appendChild(v);
    const q = s => v.querySelector(s);
    let picto = null;

    const tuile = (attr, icone, nom, on) => `<button type="button" ${attr} class="${on ? 'on' : ''}">${icone}<span>${nom}</span></button>`;
    const majForm = () => {
      const noms = nomsCats(type);
      if (!noms.includes(fcat)) fcat = noms[0];
      let vues = noms;
      const longue = noms.length > 6;
      if (longue && !toutesCats) { vues = noms.slice(0, 6); if (!vues.includes(fcat)) vues[5] = fcat; }
      q('#f-seg').innerHTML = [['depense', 'Dépense'], ['revenu', 'Revenu']].map(([k, l]) => `<button type="button" data-type="${k}" class="${type === k ? 'on' : ''}">${l}</button>`).join('');
      q('#f-cc').innerHTML = cpts.map(c => `<button type="button" data-cpt="${esc(c.id)}" class="${fcpt === c.id ? 'on' : ''}">${esc(c.nom)}</button>`).join('');
      q('#f-cg').innerHTML = vues.map(c => tuile(`data-cat="${esc(c)}"`, ico(c), esc(c), fcat === c)).join('')
        + tuile('data-nouvelle="1"', SV('<path d="M12 5v14M5 12h14"/>'), 'Nouvelle')
        + (longue ? tuile('data-plus="1"', SV(ICO['Autres']), toutesCats ? 'Moins' : 'Plus') : '');
      q('#f-retirer').hidden = !perso().some(x => x.type === type && x.nom === fcat);
      q('#f-ajouter').textContent = type === 'revenu' ? 'Ajouter le revenu' : 'Ajouter la dépense';
      q('#f-dev').textContent = devDe(fcpt);
    };
    const ecran = creation => {
      q('#f-saisie').hidden = creation; q('#f-nouvelle').hidden = !creation;
      if (creation) { picto = null; q('#f-nom').value = ''; v.querySelectorAll('[data-picto]').forEach(b => b.setAttribute('aria-pressed', 'false')); q('#f-nom').focus(); }
    };
    majForm();

    v.addEventListener('click', e => {
      if (e.target === v) return fermerFeuille();
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.type) type = d.type;
      else if (d.cpt) fcpt = d.cpt;
      else if (d.cat) fcat = d.cat;
      else if (d.plus) toutesCats = !toutesCats;
      else if (d.nouvelle) return ecran(true);
      else if (d.picto) { picto = d.picto; v.querySelectorAll('[data-picto]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
      else return;
      majForm();
    });
    q('.f-poignee').onclick = fermerFeuille;
    q('#f-annuler').onclick = () => ecran(false);
    q('#f-creer').onclick = () => {
      const nom = q('#f-nom').value.trim();
      if (!nom) return message('Donne un nom à la catégorie.');
      if (nomsCats(type).some(n => n.toLowerCase() === nom.toLowerCase())) return message('Cette catégorie existe déjà.');
      if (!picto) return message('Choisis une icône.');
      perso().push({ id: Date.now(), nom, type, ico: picto });
      if (!DB.enregistrer()) return;
      fcat = nom; ecran(false); majForm(); message('Catégorie créée');
    };
    q('#f-retirer').onclick = () => {
      if (!confirm('Supprimer la catégorie « ' + fcat + ' » ? Les opérations déjà saisies sont conservées.')) return;
      const l = perso(); l.splice(l.findIndex(x => x.type === type && x.nom === fcat), 1);
      DB.enregistrer(); fcat = ''; majForm(); message('Catégorie supprimée');
    };
    q('#f-ajouter').onclick = () => {
      const montant = parseFloat(q('#f-montant').value), date = q('#f-date').value;
      if (!(montant > 0)) return message('Entre un montant supérieur à 0.');
      if (!date) return message('Choisis une date.');
      DB.liste('finances').push({ id: Date.now(), date, type, montant, categorie: fcat, note: q('#f-note').value.trim(), compte: fcpt });
      if (!DB.enregistrer()) return;
      if (periode === 'mois') mois = date.slice(0, 7);
      message(type === 'revenu' ? 'Revenu ajouté' : 'Dépense ajoutée');
      afficher(el);
    };
    q('#f-montant').focus();
  }

  function injecterCSS() {
    if (document.getElementById('css-finances')) return;
    const s = document.createElement('style'); s.id = 'css-finances';
    const D = 'html[data-theme="sombre"]';
    s.textContent = `
.fin{--vert:#4E7000;--gris:rgba(120,120,128,.12);margin:-20px -18px -120px;padding:20px 18px 130px;background:#F4F4F1;min-height:100vh}
.fin button,.f-feuille button{font:inherit;color:inherit;cursor:pointer}
.fin h1{font-size:2.1rem;font-weight:700;margin:6px 0 16px}
.fin .f-panneau{background:#fff;border-radius:24px}
.f-cartes{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -18px;padding:0 18px 4px;scroll-padding-left:18px;scrollbar-width:none}
.f-cartes::-webkit-scrollbar{display:none}
.f-carte{flex:0 0 100%;box-sizing:border-box;scroll-snap-align:start;border-radius:28px;padding:20px 22px;min-height:176px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;color:var(--encre)}
.f-carte p{color:rgba(20,22,20,.7);margin:0}
.th-lime{background:linear-gradient(135deg,#0A84FF,#5AA7FF 50%,#0A76E8)}
.th-bleu{background:linear-gradient(135deg,#151715 0%,#8A9086 100%)}
.th-orange{background:linear-gradient(135deg,#AEF20A 0%,#D6F86A 100%)}
.f-ch{display:flex;justify-content:space-between;align-items:center}
.f-ch b{font-size:1.15rem}
.f-id{display:flex;align-items:center;gap:12px;min-width:0}
.f-id b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f-carte-plus{flex:0 0 100%;scroll-snap-align:start;min-height:176px;border-radius:28px;border:2px dashed var(--doux);background:transparent;color:var(--doux);font-weight:600;font-size:1.05rem}
.f-solde{font-size:2.5rem;font-weight:700;letter-spacing:-.02em;line-height:1.1}
.f-solde small{font-size:1rem;font-weight:700}
.f-pts{display:flex;justify-content:center;gap:7px;margin:12px 0}
.f-pts i{width:7px;height:7px;border-radius:99px;background:#D5D8CF;transition:width .2s}
.f-pts i.on{width:24px;background:var(--lime)}
.f-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
.fin .f-action{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;height:68px;padding:0;border:0;border-radius:20px;font-size:.78rem;font-weight:600}
.f-action span{position:relative}
.f-pastille{position:absolute;top:-1px;right:-10px;width:7px;height:7px;border-radius:50%;background:var(--lime)}
.fin .f-filtres{padding:2px 16px 16px;margin-bottom:10px}
.f-lab{color:var(--doux);margin:14px 2px 8px;font-size:.85rem;font-weight:600}
.f-chips{display:flex;flex-wrap:wrap;gap:8px}
.f-chips button{padding:10px 16px;border:0;border-radius:999px;background:var(--gris)}
.fin .f-chips button.on{background:var(--lime);color:#fff;font-weight:700}
.fin .f-carte-mois{padding:14px 16px;margin-bottom:18px}
.f-entete{display:flex;align-items:center;justify-content:space-between;gap:8px}
.f-mois{display:flex;align-items:center;gap:2px;margin-left:-8px}
.f-mois strong{font-size:.95rem;min-width:110px;text-align:center;white-space:nowrap}
.fin .f-mois button{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:none;color:var(--doux)}
.f-titre{font-size:.95rem}
.fin #f-periode{width:auto;margin:0;border:0;border-radius:99px;padding:6px 12px;font-size:.82rem;font-weight:600;background:var(--gris);color:inherit}
.f-perso{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.f-perso label{margin:0;font-weight:600;color:var(--doux);font-size:.82rem;min-width:0}
.fin .f-perso input,.f-feuille input{box-sizing:border-box;width:100%;min-width:0;margin:0;border:0;background:var(--gris);border-radius:16px;padding:13px 12px;font-size:1rem;color:inherit}
.f-res+.f-res{border-top:1px solid var(--gris);margin-top:14px;padding-top:2px}
.f-som{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 10px;margin:12px 0 9px}
.f-som strong{font-size:1.5rem;font-weight:700}
.f-som span,.f-pied{color:var(--doux);font-size:.82rem}
.f-barre{height:8px;border-radius:9px;background:var(--gris);overflow:hidden}
.f-barre i{display:block;height:100%;border-radius:9px;background:var(--lime)}
.f-barre i.trop{background:var(--alerte)}
.f-pied{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;margin-top:8px}
.fin .pos{color:var(--vert)}.fin .neg{color:var(--alerte)}
.f-tt{display:flex;justify-content:space-between;align-items:center;margin:0 4px 8px}
.f-tt h2{font-size:1rem;margin:0}
.fin .f-tt button{border:0;background:none;padding:4px 0;color:var(--lime);font-size:.85rem;font-weight:600}
.fin .f-liste{padding:2px 0;overflow:hidden}
.f-rang+.f-rang{border-top:1px solid var(--gris)}
.f-op{display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;border:0;background:none;text-align:left}
.f-ic{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;background:#EAF8C2;color:#4E7000}
.f-ic svg{width:19px;height:19px}
.f-t{flex:1;min-width:0}.f-t strong{display:block;font-size:.95rem}
.f-t small{display:block;color:var(--doux);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f-m{flex:none;font-weight:700;font-size:.95rem}
.f-del{display:none;padding:0 14px 12px}.f-rang.ouvert .f-del{display:block}
.f-del small{display:block;color:var(--doux);margin-bottom:8px}
.fin .f-del button{width:100%;padding:11px;border:1px solid var(--alerte);border-radius:14px;background:none;color:var(--alerte);font-weight:600}
.f-gr{padding:12px 14px 4px;color:var(--doux);font-size:.8rem;font-weight:700}
.f-vide{text-align:center;padding:22px 14px;margin:0;color:var(--doux)}
.fin .f-voir{display:block;width:100%;padding:13px;border:0;border-top:1px solid var(--gris);background:none;font-weight:600}

#f-voile{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
.f-feuille{--gris:rgba(120,120,128,.12);box-sizing:border-box;width:100%;max-width:520px;max-height:94vh;max-height:94dvh;overflow-y:auto;overscroll-behavior:contain;background:#fff;color:var(--encre);border-radius:32px 32px 0 0;padding:0 18px calc(18px + env(safe-area-inset-bottom,0px))}
.f-feuille [hidden]{display:none!important}
.f-poignee{display:block;width:100%;height:28px;border:0;background:none;padding:0}
.f-poignee::after{content:'';display:block;width:40px;height:5px;margin:auto;border-radius:9px;background:rgba(120,120,128,.35)}
.f-seg{display:flex;background:var(--gris);border-radius:999px;padding:4px}
.f-seg button{flex:1;padding:10px 0;border:0;border-radius:999px;background:none;color:var(--doux);font-weight:600}
.f-feuille .f-seg button.on{background:var(--lime);color:#fff}
.f-montant{display:flex;justify-content:center;align-items:baseline;gap:8px;margin:14px 0 10px}
.f-feuille .f-montant input{width:65%;background:none!important;font-size:3rem;font-weight:700;text-align:center;padding:0;-moz-appearance:textfield}
.f-montant input::-webkit-outer-spin-button,.f-montant input::-webkit-inner-spin-button{-webkit-appearance:none}
.f-montant span{font-size:1.2rem;font-weight:700;color:var(--doux)}
.f-comptes{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.f-comptes button{flex:1 0 auto;padding:10px 14px;border:0;border-radius:999px;background:var(--gris);font-size:.85rem;font-weight:600;white-space:nowrap}
.f-feuille .f-comptes button.on{background:var(--lime);color:#fff}
.f-grille{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.f-grille button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;height:66px;padding:0 3px;border:0;border-radius:18px;background:var(--gris);font-size:.72rem;font-weight:600}
.f-grille span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f-feuille .f-grille button.on{background:var(--lime);color:#fff}
.f-retirer,.f-annuler{display:block;margin:10px auto 0;border:0;background:none;padding:6px;font-size:.85rem;font-weight:600}
.f-feuille .f-retirer{color:var(--alerte)}
.f-duo{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.f-btn{display:block;width:100%;margin-top:14px;padding:16px;border:0;border-radius:999px;background:var(--lime);font-size:1.05rem;font-weight:700}
.f-feuille .f-btn{color:#fff}
.f-feuille h2{font-size:1.3rem;margin:4px 0 14px}
.f-pictos{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.f-pictos button{display:grid;place-items:center;height:48px;padding:0;border:0;border-radius:15px;background:var(--gris)}
.f-feuille .f-pictos button[aria-pressed="true"]{background:var(--lime)!important;color:#fff!important}
#toast{z-index:10000}
html body .f-feuille .f-montant input#f-montant{background:transparent!important;outline:none;box-shadow:none}

${D} body .fin{--vert:#30d158}
${D} body .f-feuille{background:#1c1c1e;color:#fff;--gris:rgba(118,118,128,.26)}
${D} body .f-ic{background:rgba(48,209,88,.16);color:#30d158}
${D} body .f-pts i:not(.on){background:rgba(255,255,255,.25)}
`;
    document.head.appendChild(s);
  }

  registerModule({ id: 'finances', titre: 'Finances', ordre: 1, afficher });
})();
