/* cartes.js — cartes de la rubrique Finances (chargé après app.js, avant les modules)
   Ce fichier ne stocke rien lui-même : les cartes sont les comptes de DB.liste('comptes'),
   avec quatre champs en plus : devise, derniers4, titulaire, logo.
   On ne garde JAMAIS le numéro complet d'une carte, seulement les 4 derniers chiffres.
   Fournit : LifeeCartes.{designs, devises, classe, logoHTML, libelle, editeur, injecterStyle}
             et opPrincipale(op) = true si l'opération est dans la devise des réglages
             (sert au tableau de bord, au bilan et au profil, qui ne peuvent pas additionner des devises différentes). */
(function () {
  const TAILLE_LOGO = 96; /* pixels stockés ; affiché à 46 px (net sur écran dense) */

  /* th = identifiant stocké dans le compte. Les trois premiers existent déjà (style dans finances.js). */
  const DESIGNS = [
    { id: 'lime', nom: 'Vert citron', fond: 'linear-gradient(135deg,#AEF20A,#E6FA8C 55%,#AEF20A)', ancien: true },
    { id: 'bleu', nom: 'Anthracite', fond: 'linear-gradient(135deg,#151715,#8A9086)', ancien: true },
    { id: 'orange', nom: 'Vert pomme', fond: 'linear-gradient(135deg,#AEF20A,#D6F86A)', ancien: true },
    { id: 'cb', nom: 'Bleu carte bancaire', fond: '#1F3A93', texte: '#FFFFFF' },
    { id: 'visa', nom: 'Bleu nuit et or', fond: '#1A1F71', texte: '#FFFFFF' },
    { id: 'noire', nom: 'Noire', fond: '#1C1C1C', texte: '#FFFFFF' },
    { id: 'pay', nom: 'Bleu en ligne', fond: '#003087', texte: '#FFFFFF' },
    { id: 'neo', nom: 'Néo-banque', fond: '#111111', texte: '#FFFFFF' },
    { id: 'vert', nom: 'Vert multi-devises', fond: '#9FE870', texte: '#163300' },
    { id: 'or', nom: 'Or', fond: '#C9A24A', texte: '#3A2A05' },
    { id: 'blanche', nom: 'Blanche', fond: '#F2F2F2', texte: '#222222' },
    { id: 'violette', nom: 'Violette', fond: '#5B3FD0', texte: '#FFFFFF' },
    { id: 'rouge', nom: 'Rouge', fond: '#B3261E', texte: '#FFFFFF' }
  ];

  /* [libellé affiché, nom] */
  const DEVISES = [['DA', 'Dinar algérien'], ['€', 'Euro'], ['$', 'Dollar US'], ['£', 'Livre sterling'], ['$ CA', 'Dollar canadien'],
    ['CHF', 'Franc suisse'], ['DH', 'Dirham marocain'], ['DT', 'Dinar tunisien'], ['₺', 'Livre turque'], ['AED', 'Dirham des Émirats']];

  const defaut = () => (DB.data.reglages.devise || 'DA');
  const trouver = id => DESIGNS.find(d => d.id === id) || DESIGNS[0];
  const libelle = c => (c && c.devise) || defaut();

  function classe(c) {
    const d = trouver(c && c.th);
    return 'th-' + d.id + (d.ancien ? '' : ' cc-autre');
  }
  function logoHTML(c) {
    return c && c.logo ? '<span class="lc-logo"><img alt="" src="' + esc(c.logo) + '"></span>' : '';
  }
  window.opPrincipale = t => {
    const l = DB.liste('comptes');
    const c = l.find(x => x.id === t.compte) || l[0];
    return !c || !c.devise || c.devise === defaut();
  };

  function injecterStyle() {
    if (document.getElementById('css-cartes')) return;
    const s = document.createElement('style'); s.id = 'css-cartes';
    let css = DESIGNS.filter(d => !d.ancien).map(d => '.fin .f-carte.th-' + d.id + '{background:' + d.fond + ';color:' + d.texte + '}').join('\n');
    css += `
.f-carte.cc-autre p{color:inherit;opacity:.78}
.f-carte.cc-autre .f-edit{background:rgba(128,128,128,.28);color:inherit}
.lc-logo{display:inline-grid;place-items:center;flex:none;width:46px;height:46px;border-radius:50%;background:#fff;overflow:hidden;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.lc-logo img{width:100%;height:100%;object-fit:contain;padding:5px;box-sizing:border-box}
.lc-fond{position:fixed;inset:0;z-index:9999;background:rgba(10,12,10,.55);display:flex;align-items:flex-end;justify-content:center}
.lc-feuille{background:#fff;color:#151715;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:28px 28px 0 0;padding:20px 20px calc(28px + env(safe-area-inset-bottom));box-sizing:border-box}
.lc-feuille h2{margin:0 0 6px;font-size:1.4rem}
.lc-feuille label{display:block;margin:16px 0 6px;color:#6E736B;font-size:.95rem}
.lc-feuille input[type=text],.lc-feuille select{width:100%;box-sizing:border-box;font:inherit;font-size:1rem;padding:14px 16px;border:0;border-radius:16px;background:#F0F1EC;color:#151715}
.lc-designs{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.lc-pastille{aspect-ratio:1.586;border-radius:10px;border:3px solid transparent;cursor:pointer;padding:0;box-shadow:0 0 0 1px rgba(0,0,0,.12)}
.lc-pastille[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 3px #151715}
.lc-rang{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.lc-logo-vide{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:50%;border:2px dashed #999;color:#999;font-size:1.3rem}
.lc-btn{font:inherit;font-weight:600;padding:13px 18px;border-radius:999px;border:0;background:#F0F1EC;color:#151715;cursor:pointer}
.lc-btn.fort{background:#AEF20A;color:#151715;font-weight:700}
.lc-btn.danger{background:#fff;color:#C9403A;border:1px solid #C9403A}
.lc-actions{display:flex;gap:10px;margin-top:24px;flex-wrap:wrap}
.lc-actions .lc-btn{flex:1;min-width:110px}
.lc-err{color:#C9403A;min-height:1.3em;margin:10px 0 0;font-size:.95rem}
html[data-theme="sombre"] .lc-feuille{background:#161a28;color:#fff}
html[data-theme="sombre"] .lc-feuille label{color:#a9afc4}
html[data-theme="sombre"] .lc-feuille input[type=text],html[data-theme="sombre"] .lc-feuille select{background:#272b38;color:#fff}
html[data-theme="sombre"] .lc-btn{background:#272b38;color:#fff}
html[data-theme="sombre"] .lc-btn.fort{background:#AEF20A;color:#151715}
html[data-theme="sombre"] .lc-btn.danger{background:transparent;color:#ff8a84;border-color:#ff8a84}
html[data-theme="sombre"] .lc-pastille[aria-pressed=true]{border-color:#161a28;box-shadow:0 0 0 3px #fff}
`;
    s.textContent = css;
    document.head.appendChild(s);
  }

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

  function reduire(fichier, fin) {
    const lecteur = new FileReader();
    lecteur.onerror = () => fin(null);
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => fin(null);
      img.onload = () => {
        const k = Math.min(TAILLE_LOGO / img.width, TAILLE_LOGO / img.height, 1);
        const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        fin(cv.toDataURL('image/png'));
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  }

  /* compte = objet existant, ou null pour une nouvelle carte.
     opts : { peutSupprimer, surEnregistrer(compte), surSupprimer(compte) -> false pour garder la fenêtre ouverte } */
  function editeur(compte, opts) {
    injecterStyle();
    opts = opts || {};
    const c = Object.assign({ id: 'c' + Date.now(), nom: '', sous: '', th: 'cb', devise: '', derniers4: '', titulaire: '', logo: '', solde0: 0 }, compte || {});
    const avant = document.activeElement;

    const fond = el('div', 'lc-fond');
    const f = el('div', 'lc-feuille'); f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'lc-titre');
    const t = el('h2', '', compte ? 'Modifier la carte' : 'Nouvelle carte'); t.id = 'lc-titre'; f.appendChild(t);

    const champ = (id, texte, attrs) => {
      const l = el('label', '', texte); l.htmlFor = id; f.appendChild(l);
      const i = el('input'); i.type = 'text'; i.id = id; i.autocomplete = 'off';
      Object.keys(attrs || {}).forEach(k => { i[k] = attrs[k]; });
      f.appendChild(i); return i;
    };

    const nom = champ('lc-nom', 'Nom de la carte', { maxLength: 30, placeholder: 'Ex. Banque principale', value: c.nom });
    const sous = champ('lc-sous', 'Type de compte (facultatif)', { maxLength: 30, placeholder: 'Ex. Compte bancaire', value: c.sous });

    const ld = el('label', '', 'Design'); f.appendChild(ld);
    const grille = el('div', 'lc-designs'); grille.setAttribute('role', 'group'); grille.setAttribute('aria-label', 'Design de la carte');
    DESIGNS.forEach(d => {
      const p = el('button', 'lc-pastille'); p.type = 'button'; p.style.background = d.fond; p.title = d.nom; p.setAttribute('aria-label', d.nom);
      p.setAttribute('aria-pressed', String(d.id === c.th));
      p.addEventListener('click', () => { c.th = d.id; grille.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === p))); });
      grille.appendChild(p);
    });
    f.appendChild(grille);

    const lv = el('label', '', 'Devise de cette carte'); lv.htmlFor = 'lc-dev'; f.appendChild(lv);
    const sel = el('select'); sel.id = 'lc-dev';
    const o0 = el('option', '', 'Par défaut (' + defaut() + ')'); o0.value = ''; sel.appendChild(o0);
    const liste = DEVISES.slice(); if (c.devise && !liste.some(d => d[0] === c.devise)) liste.push([c.devise, 'Autre']);
    liste.forEach(d => { const o = el('option', '', d[0] + ' — ' + d[1]); o.value = d[0]; sel.appendChild(o); });
    sel.value = c.devise || ''; f.appendChild(sel);

    const q4 = champ('lc-q4', '4 derniers chiffres (facultatif)', { maxLength: 4, inputMode: 'numeric', value: c.derniers4 || '' });
    q4.addEventListener('input', () => { q4.value = q4.value.replace(/\D/g, '').slice(0, 4); });
    const tit = champ('lc-tit', 'Nom sur la carte (facultatif)', { maxLength: 24, value: c.titulaire || '' });
    const sol = champ('lc-sol', 'Solde de départ : ce que tu avais avant d’utiliser l’appli', { inputMode: 'decimal', value: String(c.solde0 || 0).replace('.', ',') });

    f.appendChild(el('label', '', 'Logo de la banque (facultatif)'));
    const rang = el('div', 'lc-rang');
    const apercu = el('span'); rang.appendChild(apercu);
    const majApercu = () => {
      apercu.textContent = '';
      if (c.logo) { apercu.className = 'lc-logo'; const im = document.createElement('img'); im.alt = 'Logo actuel'; im.src = c.logo; apercu.appendChild(im); }
      else { apercu.className = 'lc-logo-vide'; apercu.textContent = '+'; }
      retirer.hidden = !c.logo;
    };
    const fichier = el('input'); fichier.type = 'file'; fichier.accept = 'image/*'; fichier.hidden = true; fichier.setAttribute('aria-label', 'Choisir le logo');
    const choisir = el('button', 'lc-btn', 'Choisir une image'); choisir.type = 'button';
    const retirer = el('button', 'lc-btn', 'Retirer'); retirer.type = 'button';
    const err = el('p', 'lc-err'); err.setAttribute('aria-live', 'polite');
    choisir.addEventListener('click', () => fichier.click());
    retirer.addEventListener('click', () => { c.logo = ''; majApercu(); });
    fichier.addEventListener('change', () => {
      const fi = fichier.files && fichier.files[0]; if (!fi) return;
      reduire(fi, data => { if (!data) { err.textContent = 'Image illisible. Essaie une autre image.'; return; } err.textContent = ''; c.logo = data; majApercu(); });
    });
    rang.appendChild(choisir); rang.appendChild(retirer); rang.appendChild(fichier);
    majApercu();
    f.appendChild(rang); f.appendChild(err);

    const actions = el('div', 'lc-actions');
    const annuler = el('button', 'lc-btn', 'Annuler'); annuler.type = 'button';
    const enreg = el('button', 'lc-btn fort', 'Enregistrer'); enreg.type = 'button';
    actions.appendChild(annuler); actions.appendChild(enreg);
    let sup = null;
    if (compte && opts.peutSupprimer) { sup = el('button', 'lc-btn danger', 'Supprimer'); sup.type = 'button'; actions.appendChild(sup); }
    f.appendChild(actions);

    const fermer = () => { document.removeEventListener('keydown', touche); if (fond.parentNode) fond.parentNode.removeChild(fond); if (avant && avant.focus) avant.focus(); };
    const touche = e => { if (e.key === 'Escape') fermer(); };
    document.addEventListener('keydown', touche);
    annuler.addEventListener('click', fermer);
    fond.addEventListener('click', e => { if (e.target === fond) fermer(); });
    if (sup) sup.addEventListener('click', () => { if (opts.surSupprimer && opts.surSupprimer(c) === false) return; fermer(); });
    enreg.addEventListener('click', () => {
      const n = nom.value.trim();
      if (!n) { err.textContent = 'Donne un nom à cette carte.'; nom.focus(); return; }
      const v = parseFloat(String(sol.value).replace(/\s/g, '').replace(',', '.'));
      if (sol.value.trim() && isNaN(v)) { err.textContent = 'Le solde de départ doit être un nombre.'; sol.focus(); return; }
      c.nom = n; c.sous = sous.value.trim(); c.devise = sel.value; c.derniers4 = q4.value; c.titulaire = tit.value.trim(); c.solde0 = isNaN(v) ? 0 : v;
      fermer();
      if (opts.surEnregistrer) opts.surEnregistrer(c);
    });

    fond.appendChild(f); document.body.appendChild(fond); nom.focus();
  }

  window.LifeeCartes = { designs: DESIGNS, devises: DEVISES, classe, logoHTML, libelle, editeur, injecterStyle };
})();
