/* Module Finances — comptes, périodes, liste par mois, ajout.
   Données : DB.liste('finances') = { id, date:'2027-01-15', type:'depense'|'revenu', montant, categorie, note, compte }
             DB.liste('comptes')  = { id, nom, sous, solde0, th }   (solde0 = solde de départ du compte)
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
  const ico = c => SV(ICO[c] || ICO['Autres']);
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
  let ftype = 'tous', fcompte = 'tous', filtres = false, limite = 30;
  let type = 'depense', fcpt = null, fcat = 'Alimentation';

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

  function afficher(el) {
    injecterCSS();
    const devBrut = DB.data.reglages.devise || 'DA', dev = esc(devBrut);
    const num = n => Math.abs(Number(n)).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
    const fmt = n => num(n) + ' ' + dev;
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
    const ops = tous.filter(t => t.date >= d1 && t.date <= d2 && (ftype === 'tous' || t.type === ftype) && (fcompte === 'tous' || cid(t) === fcompte))
      .sort((x, y) => y.date.localeCompare(x.date) || y.id - x.id);
    const par = {};   /* bilan par devise : pas de conversion, on ne mélange jamais deux devises */
    ops.forEach(t => { const d = devOp(t), p = par[d] || (par[d] = { dep: 0, rev: 0 }); if (t.type === 'depense') p.dep += t.montant; else p.rev += t.montant; });
    if (!Object.keys(par).length) par[devBrut] = { dep: 0, rev: 0 };
    const plusieurs = Object.keys(par).length > 1;
    const bilan = Object.entries(par).sort(([x], [y]) => (y === devBrut) - (x === devBrut)).map(([d, p]) => (plusieurs ? `<p class="f-bdev">${esc(d)}</p>` : '') +
      `<div class="f-bilan"><div><small>Dépenses</small><strong>${fmtD(p.dep, d)}</strong></div><div><small>Revenus</small><strong class="pos">+${fmtD(p.rev, d)}</strong></div></div>`).join('');
    const net = {};
    ops.forEach(t => { const k = t.date.slice(0, 7), d = devOp(t); net[k] = net[k] || {}; net[k][d] = (net[k][d] || 0) + (t.type === 'revenu' ? t.montant : -t.montant); });
    const netTxt = k => Object.entries(net[k]).map(([d, n]) => (n < 0 ? '−' : '+') + fmtD(n, d)).join(' · ');

    const ligne = t => `<div class="f-ligne"><button type="button" class="f-op" aria-label="${esc(t.categorie)}, options">
        <span class="f-ic">${ico(t.categorie)}</span>
        <span class="f-t"><strong>${esc(t.categorie)}</strong><small>${esc(court(t.date))}${t.note ? ' · ' + esc(t.note) : ''}</small></span>
        <span class="f-m"><strong class="${t.type === 'revenu' ? 'pos' : ''}">${t.type === 'revenu' ? '+' : '−'}${fmtD(t.montant, devOp(t))}</strong><small>${esc(nomDe(cid(t)))}</small></span>
      </button><div class="f-del"><button type="button" class="sup" data-id="${t.id}">Supprimer cette opération</button></div></div>`;
    let liste = '', cur = '';
    ops.slice(0, limite).forEach(t => {
      const k = t.date.slice(0, 7);
      if (k !== cur) { cur = k; liste += `<div class="f-gr"><strong>${esc(cap(libelleMois(k)))}</strong><span>${netTxt(k)}</span></div>`; }
      liste += ligne(t);
    });
    if (!ops.length) liste = '<p class="f-vide">Aucune opération sur cette période.</p>';
    if (ops.length > limite) liste += `<button type="button" class="f-voir" id="f-voir">Afficher plus (${ops.length - limite})</button>`;

    const sl = el.querySelector('#f-cartes')?.scrollLeft || 0;
    const actifFiltre = ftype !== 'tous' || fcompte !== 'tous';
    el.innerHTML = `<div class="fin">
      <header class="f-top"><h1>Finances</h1>
        <div class="f-act">
          <button type="button" id="f-plus" class="lime" aria-label="Ajouter une opération">${CHEV('<path d="M12 5v14M5 12h14"/>')}</button>
          <button type="button" id="f-filtre" aria-label="Filtrer" aria-expanded="${filtres}">${CHEV('<path d="M4 7h16M7 12h10M10 17h4"/>')}${actifFiltre ? '<i class="f-pastille"></i>' : ''}</button>
        </div></header>
      ${filtres ? `<div class="f-panneau"><p class="f-lab">Type</p><div class="f-chips">${[['tous', 'Tout'], ['depense', 'Dépenses'], ['revenu', 'Revenus']].map(([v, l]) => `<button type="button" class="${ftype === v ? 'on' : ''}" data-ft="${v}">${l}</button>`).join('')}</div>
        <p class="f-lab">Compte</p><div class="f-chips"><button type="button" class="${fcompte === 'tous' ? 'on' : ''}" data-fc="tous">Tous</button>${cpts.map(c => `<button type="button" class="${fcompte === c.id ? 'on' : ''}" data-fc="${esc(c.id)}">${esc(c.nom)}</button>`).join('')}</div></div>` : ''}

      <div class="f-cartes" id="f-cartes">${cpts.map(c => { const s = soldeDe(c);
        const info = [c.sous, c.derniers4 ? '•••• ' + c.derniers4 : '', c.titulaire].filter(Boolean).map(esc).join(' · ');
        return `<article class="f-carte ${LifeeCartes.classe(c)}">
        <div class="f-ch"><span class="f-id">${LifeeCartes.logoHTML(c)}<b>${esc(c.nom)}</b></span><button type="button" class="f-edit" data-id="${esc(c.id)}" aria-label="Modifier la carte ${esc(c.nom)}">${CHEV('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>')}</button></div>
        <div class="f-solde">${s < 0 ? '−' : ''}${num(s)} <small>${esc(LifeeCartes.libelle(c))}</small></div><p>${info}</p></article>`; }).join('')}<button type="button" class="f-carte-plus" id="f-addcarte">+ Ajouter une carte</button></div>
      <div class="f-pts">${cpts.map(() => '<i></i>').join('')}<i></i></div>

      <div class="f-onglets" role="group" aria-label="Période">${PERIODES.map(([v, l]) => `<button type="button" data-p="${v}" aria-pressed="${periode === v}" class="${periode === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${periode === 'mois' ? `<div class="f-mois"><button type="button" id="m-prec" aria-label="Mois précédent">${CHEV('<path d="M15 6l-6 6 6 6"/>')}</button><strong>${esc(cap(libelleMois(mois)))}</strong><button type="button" id="m-suiv" aria-label="Mois suivant">${CHEV('<path d="M9 6l6 6-6 6"/>')}</button></div>` : ''}
      ${periode === 'perso' ? `<div class="f-perso"><label>Du<input type="date" id="f-de" value="${esc(de)}"></label><label>Au<input type="date" id="f-a" value="${esc(a)}"></label></div>` : ''}

      ${bilan}
      ${liste}

      <section class="f-ajout" id="f-form"><h2>Ajouter</h2>
        <div class="f-seg" id="f-seg"></div>
        <div class="f-montant"><input id="f-montant" type="number" inputmode="decimal" min="0" step="any" placeholder="0" aria-label="Montant"><span id="f-dev"></span></div>
        <p class="f-lab c">Montant</p>
        <p class="f-lab">Compte</p><div class="f-chips" id="f-cc"></div>
        <p class="f-lab">Catégorie</p><div class="f-chips" id="f-cg"></div>
        <p class="f-lab">Note</p><input id="f-note" autocomplete="off" maxlength="60" placeholder="Ex. Courses">
        <p class="f-lab">Date</p><input id="f-date" type="date" value="${esc(aujourdhui().startsWith(mois) || periode !== 'mois' ? aujourdhui() : mois + '-01')}">
        <button type="button" class="f-btn" id="f-ajouter"></button>
      </section></div>`;

    /* formulaire : seules les parties qui changent sont redessinées (le montant saisi reste) */
    const majForm = () => {
      if (!CATS[type].includes(fcat)) fcat = CATS[type][0];
      el.querySelector('#f-seg').innerHTML = [['depense', 'Dépense'], ['revenu', 'Revenu']].map(([v, l]) => `<button type="button" data-type="${v}" class="${type === v ? 'on' : ''}">${l}</button>`).join('');
      el.querySelector('#f-cc').innerHTML = cpts.map(c => `<button type="button" data-cpt="${esc(c.id)}" class="${fcpt === c.id ? 'on' : ''}">${esc(c.nom)}</button>`).join('');
      el.querySelector('#f-cg').innerHTML = CATS[type].map(c => `<button type="button" data-cat="${esc(c)}" class="${fcat === c ? 'on' : ''}">${esc(c)}</button>`).join('');
      el.querySelector('#f-ajouter').textContent = type === 'revenu' ? 'Ajouter le revenu' : 'Ajouter la dépense';
      el.querySelector('#f-dev').textContent = devDe(fcpt);
    };
    majForm();
    el.querySelector('#f-form').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.type) type = b.dataset.type; else if (b.dataset.cpt) fcpt = b.dataset.cpt; else if (b.dataset.cat) fcat = b.dataset.cat; else return;
      majForm();
    });
    el.querySelector('#f-ajouter').onclick = () => {
      const montant = parseFloat(el.querySelector('#f-montant').value);
      const date = el.querySelector('#f-date').value;
      if (!(montant > 0)) return message('Entre un montant supérieur à 0.');
      if (!date) return message('Choisis une date.');
      DB.liste('finances').push({ id: Date.now(), date, type, montant, categorie: fcat, note: el.querySelector('#f-note').value.trim(), compte: fcpt });
      if (!DB.enregistrer()) return;
      if (periode === 'mois') mois = date.slice(0, 7);
      message(type === 'revenu' ? 'Revenu ajouté' : 'Dépense ajoutée');
      afficher(el);
    };

    /* cartes des comptes : points indicateurs et position conservée */
    const car = el.querySelector('#f-cartes'), pts = el.querySelectorAll('.f-pts i');
    const majPts = () => { const w = car.firstElementChild.getBoundingClientRect().width + 14;
      const i = Math.min(pts.length - 1, Math.max(0, Math.round(car.scrollLeft / w))); pts.forEach((p, k) => p.classList.toggle('on', k === i)); };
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
    el.querySelectorAll('.f-edit').forEach(b => b.onclick = () => {
      LifeeCartes.editeur(cpts.find(x => x.id === b.dataset.id), { peutSupprimer: cpts.length > 1, surEnregistrer: c => enregistrerCarte(c, false), surSupprimer: supprimerCarte });
    });
    el.querySelector('#f-addcarte').onclick = () => LifeeCartes.editeur(null, { surEnregistrer: c => enregistrerCarte(c, true) });

    /* filtres, périodes, liste */
    el.querySelector('#f-filtre').onclick = () => { filtres = !filtres; afficher(el); };
    el.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { ftype = b.dataset.ft; limite = 30; afficher(el); });
    el.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { fcompte = b.dataset.fc; limite = 30; afficher(el); });
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { periode = b.dataset.p; limite = 30; afficher(el); });
    el.querySelector('#m-prec')?.addEventListener('click', () => { mois = decaler(mois, -1); limite = 30; afficher(el); });
    el.querySelector('#m-suiv')?.addEventListener('click', () => { mois = decaler(mois, 1); limite = 30; afficher(el); });
    el.querySelector('#f-de')?.addEventListener('change', e => { de = e.target.value || de; afficher(el); });
    el.querySelector('#f-a')?.addEventListener('change', e => { a = e.target.value || a; afficher(el); });
    el.querySelector('#f-voir')?.addEventListener('click', () => { limite += 30; afficher(el); });
    el.querySelectorAll('.f-op').forEach(b => b.onclick = () => b.parentElement.classList.toggle('ouvert'));
    el.querySelectorAll('.sup').forEach(b => b.onclick = () => {
      if (!confirm('Supprimer cette opération ?')) return;
      const l = DB.liste('finances'); l.splice(l.findIndex(t => t.id == b.dataset.id), 1);
      DB.enregistrer(); message('Supprimée'); afficher(el);
    });
    el.querySelector('#f-plus').onclick = () => { el.querySelector('#f-form').scrollIntoView({ behavior: 'smooth', block: 'start' }); el.querySelector('#f-montant').focus({ preventScroll: true }); };
  }

  function injecterCSS() {
    if (document.getElementById('css-finances')) return;
    const s = document.createElement('style'); s.id = 'css-finances';
    s.textContent = `
.fin{--lime:#AEF20A;--lime2:#EAF8C2;--vert:#4E7000;--gris:#F0F1EC;margin:-20px -18px -120px;padding:20px 18px 130px;background:#F4F4F1;min-height:100vh}
.fin button{font:inherit;color:inherit;cursor:pointer}
.f-top{display:flex;align-items:center;justify-content:space-between;margin:6px 0 18px}
.fin h1{font-size:2.1rem;font-weight:700;margin:0}
.f-act{display:flex;gap:10px}
.f-act button{position:relative;display:grid;place-items:center;width:50px;height:50px;border-radius:50%;border:0;background:#fff;box-shadow:0 2px 8px rgba(20,22,20,.08)}
.f-act button.lime{background:var(--lime)}
.f-pastille{position:absolute;top:10px;right:11px;width:10px;height:10px;border-radius:50%;background:#7FB400}
.f-panneau{background:#fff;border-radius:26px;padding:6px 18px 18px;margin-bottom:16px}
.f-lab{color:var(--doux);margin:18px 0 8px;font-size:.95rem}
.f-lab.c{text-align:center;margin:0 0 4px}
.f-chips{display:flex;flex-wrap:wrap;gap:10px}
.f-chips button{padding:12px 18px;border:0;border-radius:999px;background:var(--gris)}
.f-chips button.on{background:var(--lime);font-weight:700}
.f-cartes{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -18px;padding:0 18px 4px;scroll-padding-left:18px;scrollbar-width:none}
.f-cartes::-webkit-scrollbar{display:none}
.f-carte{flex:0 0 82%;scroll-snap-align:start;border-radius:30px;padding:20px 22px;min-height:190px;display:flex;flex-direction:column;justify-content:space-between;color:var(--encre)}
.f-carte p{color:rgba(20,22,20,.7);margin:0}
.th-lime{background:linear-gradient(135deg,#AEF20A 0%,#E6FA8C 55%,#AEF20A 100%)}
.th-bleu{background:linear-gradient(135deg,#151715 0%,#8A9086 100%)}
.th-orange{background:linear-gradient(135deg,#AEF20A 0%,#D6F86A 100%)}
.f-ch{display:flex;justify-content:space-between;align-items:center}
.f-ch b{font-size:1.15rem}
.f-edit{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;border:0;background:rgba(20,22,20,.14)}
.f-carte{min-height:210px;gap:10px}
.f-id{display:flex;align-items:center;gap:12px;min-width:0}
.f-id b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f-carte-plus{flex:0 0 82%;scroll-snap-align:start;min-height:190px;border-radius:30px;border:2px dashed var(--doux);background:transparent;color:var(--doux);font-weight:600;font-size:1.05rem}
.f-bdev{margin:14px 4px 6px;font-weight:700}
.f-solde{font-size:2.6rem;font-weight:700;letter-spacing:-.02em;line-height:1.1}
.f-solde small{font-size:1rem;font-weight:700}
.f-pts{display:flex;justify-content:center;gap:8px;margin:14px 0 16px}
.f-pts i{width:9px;height:9px;border-radius:99px;background:#D5D8CF;transition:width .2s}
.f-pts i.on{width:32px;background:#7FB400}
.f-onglets{display:flex;background:#fff;border-radius:999px;padding:6px;margin-bottom:14px}
.f-onglets button{flex:1;padding:12px 0;border:0;border-radius:999px;background:none;color:var(--doux);font-weight:600}
.f-onglets button.on{background:var(--lime);color:var(--encre)}
.f-mois{display:flex;align-items:center;justify-content:space-between;margin:0 6px 12px}
.f-mois button{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:50%;background:#fff}
.f-perso{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.f-perso label{margin:0;font-weight:600;color:var(--doux);font-size:.9rem}
.fin input{border:0;background:var(--gris);border-radius:18px;padding:15px 16px;font-size:1.05rem;width:100%}
.f-bilan{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#fff;border-radius:26px;padding:18px 20px;margin-bottom:6px}
.f-bilan small,.f-t small,.f-m small{display:block;color:var(--doux)}
.f-bilan strong{font-size:1.45rem;font-weight:700}
.pos{color:var(--vert)}
.f-gr{display:flex;justify-content:space-between;align-items:baseline;margin:24px 4px 10px}
.f-gr strong{font-size:1.1rem}.f-gr span{color:var(--doux)}
.f-ligne{background:#fff;border-radius:22px;margin-bottom:10px;overflow:hidden}
.f-op{display:flex;align-items:center;gap:14px;width:100%;padding:14px;border:0;background:none;text-align:left}
.f-ic{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:50%;background:var(--lime2);color:var(--vert)}
.f-t{flex:1;min-width:0}.f-t strong,.f-m strong{display:block;font-size:1.1rem}
.f-t small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f-m{text-align:right;flex:none}
.f-del{display:none;padding:0 14px 14px}.f-ligne.ouvert .f-del{display:block}
.f-del button{width:100%;padding:12px;border:1px solid var(--alerte);border-radius:14px;background:#fff;color:var(--alerte);font-weight:600}
.f-vide{text-align:center;padding:26px 0}
.f-voir{display:block;width:100%;margin:6px 0;padding:14px;border:0;border-radius:999px;background:#fff;font-weight:600}
.f-ajout{background:#fff;border-radius:30px;padding:20px;margin-top:26px}
.f-ajout h2{font-size:1.5rem;margin:0 0 14px}
.f-seg{display:flex;background:var(--gris);border-radius:999px;padding:6px}
.f-seg button{flex:1;padding:13px 0;border:0;border-radius:999px;background:none;color:var(--doux);font-weight:600}
.f-seg button.on{background:var(--lime);color:var(--encre)}
.f-montant{display:flex;justify-content:center;align-items:baseline;gap:8px;margin-top:22px}
.fin .f-montant input{width:62%;background:none;font-size:3.2rem;font-weight:700;text-align:center;padding:0;-moz-appearance:textfield}
.f-montant input::-webkit-outer-spin-button,.f-montant input::-webkit-inner-spin-button{-webkit-appearance:none}
.f-montant span{font-size:1.3rem;font-weight:700;color:var(--doux)}
.f-btn{display:block;width:100%;margin-top:22px;padding:18px;border:0;border-radius:999px;background:var(--lime);color:var(--encre);font-size:1.1rem;font-weight:700}
`;
    document.head.appendChild(s);
  }

  registerModule({ id: 'finances', titre: 'Finances', ordre: 1, afficher });
})();
