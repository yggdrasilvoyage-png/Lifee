/* Notes (sous-rubrique de Personnel) : pense-bêtes, au design sombre de la capture « Notes ».
   Données : DB.liste('notes') = { id, titre, texte, items:[{t, fait}], couleur, label, maj:'2027-01-02T10:24:00Z' }
   Deux écrans : 'notes' (liste + recherche) et 'note' (une note ouverte). */
(function () {
  const SV = (d, t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const P = {
    retour: '<path d="M15 6l-6 6 6 6"/>', coche: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', loupe: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', liste: '<path d="M9 6h11M9 12h11M9 18h11M3.5 6l1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
    copie: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>',
    partage: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="M8.2 10.8l7-3.6M8.2 13.2l7 3.6"/>',
    label: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z"/><circle cx="8" cy="8" r="1.3"/>',
    poubelle: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    croix: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  ICONES.notes = '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>';

  const COUL = { sombre: ['#FFFFFF', '#141414', 'gris foncé'], bleu: ['#151715', '#141414', 'bleu'], jaune: ['#F5C518', '#FFFFFF', 'jaune'],
    blanc: ['#141414', '#FFFFFF', 'blanc'], rose: ['#B03A7A', '#141414', 'rose'], vert: ['#12C98F', '#0E1B17', 'vert'], orange: ['#FF7A3D', '#241208', 'orange'] };
  let ouverte = null, nouvelle = false, recherche = '';

  const liste = () => DB.liste('notes');
  const norm = n => { n.titre = n.titre || ''; n.texte = n.texte || ''; n.items = n.items || []; n.label = n.label || ''; if (!COUL[n.couleur]) n.couleur = 'sombre'; return n; };
  const vide = n => !n.titre.trim() && !n.texte.trim() && !n.items.some(i => i.t.trim());
  const nbCar = n => n.titre.length + n.texte.length + n.items.reduce((s, i) => s + i.t.length, 0);
  const quand = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { weekday: 'short' }) + ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };

  /* quitter l'éditeur : une note vide est supprimée */
  function nettoyer() {
    if (ouverte === null) return;
    const l = liste(), i = l.findIndex(x => x.id === ouverte);
    if (i >= 0 && vide(norm(l[i]))) l.splice(i, 1);
    DB.enregistrer(); ouverte = null;
  }
  window.addEventListener('hashchange', () => { if (ouverte !== null && location.hash !== '#note') nettoyer(); });

  function creer(avecListe) {
    const n = { id: Date.now(), titre: '', texte: '', items: avecListe ? [{ t: '', fait: false }] : [], couleur: 'sombre', label: '', maj: new Date().toISOString() };
    liste().push(n); DB.enregistrer(); ouverte = n.id; nouvelle = true; location.hash = '#note';
  }

  /* ---------- écran : liste ---------- */
  function afficherListe(el) {
    css();
    el.innerHTML = `<div class="nt">
      <header class="nt-top"><a class="nt-rond" href="#personnel" aria-label="Retour à Personnel">${SV(P.retour)}</a><h1>Notes</h1></header>
      <div class="nt-cherche">${SV(P.loupe, 20)}<input id="nt-q" type="search" placeholder="Rechercher dans les notes" value="${esc(recherche)}" aria-label="Rechercher dans les notes"></div>
      <div id="nt-grille"></div>
      <div class="nt-fab"><button type="button" id="nt-liste" class="pt" aria-label="Nouvelle liste à cocher">${SV(P.liste)}</button><button type="button" id="nt-new" class="gros" aria-label="Nouvelle note">${SV(P.plus, 30)}</button></div></div>`;
    const grille = el.querySelector('#nt-grille');
    const rendre = () => {
      const q = recherche.trim().toLowerCase();
      const l = liste().map(norm).slice().sort((a, b) => (b.maj || '').localeCompare(a.maj || ''))
        .filter(n => !q || [n.titre, n.texte, n.label, ...n.items.map(i => i.t)].join(' ').toLowerCase().includes(q));
      grille.className = l.length ? 'nt-grille' : '';
      grille.innerHTML = l.length ? l.map(n => `<button type="button" class="nt-carte" data-id="${n.id}" style="--bg:${COUL[n.couleur][0]};--fg:${COUL[n.couleur][1]}">
        ${n.titre ? `<strong>${esc(n.titre)}</strong>` : ''}
        ${n.texte ? `<span class="nt-txt">${esc(n.texte)}</span>` : ''}
        ${n.items.slice(0, 4).map(i => `<span class="nt-it ${i.fait ? 'fait' : ''}"><i>${i.fait ? SV(P.coche, 12) : ''}</i><span>${esc(i.t)}</span></span>`).join('')}
        <span class="nt-pied">${n.label ? `<em>${esc(n.label)}</em>` : '<em class="v"></em>'}<small>${esc(quand(n.maj))}</small></span></button>`).join('')
        : `<p class="nt-vide">${q ? 'Aucune note ne correspond.' : 'Aucune note pour l’instant. Appuie sur + pour écrire ton premier pense-bête.'}</p>`;
      grille.querySelectorAll('.nt-carte').forEach(b => b.onclick = () => { ouverte = +b.dataset.id; nouvelle = false; location.hash = '#note'; });
    };
    rendre();
    el.querySelector('#nt-q').oninput = e => { recherche = e.target.value; rendre(); };
    el.querySelector('#nt-new').onclick = () => creer(false);
    el.querySelector('#nt-liste').onclick = () => creer(true);
  }

  /* ---------- écran : une note ---------- */
  function afficherNote(el) {
    css();
    const n = liste().find(x => x.id === ouverte);
    if (!n) { setTimeout(() => { location.hash = '#notes'; }, 0); return; }
    norm(n);
    const [bg, fg] = COUL[n.couleur];
    el.innerHTML = `<div class="nt nt-ed" id="nt-ed" style="--bg:${bg};--fg:${fg}">
      <header class="nt-top"><button type="button" class="nt-rond" id="nt-retour" aria-label="Retour aux notes">${SV(P.retour)}</button>
        <button type="button" class="nt-rond" id="nt-fait" aria-label="Terminer">${SV(P.coche)}</button></header>
      <input id="nt-titre" class="nt-titre" placeholder="Titre" maxlength="80" autocomplete="off" value="${esc(n.titre)}" aria-label="Titre">
      <p class="nt-meta" id="nt-meta"></p>
      <textarea id="nt-texte" class="nt-area" rows="4" placeholder="Écris ta note…" aria-label="Texte de la note">${esc(n.texte)}</textarea>
      <div id="nt-items"></div>
      <button type="button" class="nt-ajouter" id="nt-add">+ Ajouter une case à cocher</button>
      <section class="nt-feuille" aria-label="Options de la note">
        <div class="nt-coul" id="nt-coul"></div>
        <button type="button" class="act" data-a="copie">${SV(P.copie)}<span>Faire une copie</span></button>
        <button type="button" class="act" data-a="partage">${SV(P.partage)}<span>Partager</span></button>
        <button type="button" class="act" data-a="label">${SV(P.label)}<span>${n.label ? 'Étiquette : ' + esc(n.label) : 'Étiquette'}</span></button>
        <button type="button" class="act danger" data-a="suppr">${SV(P.poubelle)}<span>Supprimer la note</span></button>
      </section></div>`;
    const ed = el.querySelector('#nt-ed'), titre = el.querySelector('#nt-titre'), texte = el.querySelector('#nt-texte'), box = el.querySelector('#nt-items');
    const majMeta = () => { el.querySelector('#nt-meta').textContent = quand(n.maj) + ' · ' + nbCar(n) + ' caractère' + (nbCar(n) > 1 ? 's' : ''); };
    const grandir = () => { texte.style.height = 'auto'; texte.style.height = Math.max(96, texte.scrollHeight) + 'px'; };
    let tm; const sauver = () => { n.maj = new Date().toISOString(); majMeta(); clearTimeout(tm); tm = setTimeout(() => DB.enregistrer(), 250); };
    const lire = () => { n.titre = titre.value; n.texte = texte.value; };
    titre.oninput = () => { lire(); sauver(); };
    texte.oninput = () => { lire(); sauver(); grandir(); };

    const rendreItems = () => {
      box.innerHTML = n.items.map((it, i) => `<div class="nt-item"><button type="button" class="nt-cb ${it.fait ? 'on' : ''}" data-i="${i}" aria-label="${it.fait ? 'Décocher' : 'Cocher'}">${it.fait ? SV(P.coche, 14) : ''}</button>
        <input class="nt-it-t ${it.fait ? 'fait' : ''}" data-i="${i}" value="${esc(it.t)}" placeholder="Élément" maxlength="120" autocomplete="off" aria-label="Élément ${i + 1}">
        <button type="button" class="nt-del" data-d="${i}" aria-label="Retirer l’élément ${i + 1}">${SV(P.croix, 16)}</button></div>`).join('');
      box.querySelectorAll('.nt-cb').forEach(b => b.onclick = () => { const it = n.items[+b.dataset.i]; it.fait = !it.fait; sauver(); rendreItems(); });
      box.querySelectorAll('.nt-del').forEach(b => b.onclick = () => { n.items.splice(+b.dataset.d, 1); sauver(); rendreItems(); });
      box.querySelectorAll('.nt-it-t').forEach(inp => {
        inp.oninput = () => { n.items[+inp.dataset.i].t = inp.value; sauver(); };
        inp.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const i = +inp.dataset.i + 1;
          n.items.splice(i, 0, { t: '', fait: false }); rendreItems(); box.querySelectorAll('.nt-it-t')[i].focus(); };
      });
    };
    const rendreCoul = () => {
      el.querySelector('#nt-coul').innerHTML = Object.keys(COUL).map(c => `<button type="button" class="nt-pt ${n.couleur === c ? 'on' : ''}" data-c="${c}" style="background:${COUL[c][0]};color:${COUL[c][1]}" aria-label="Couleur ${COUL[c][2]}" aria-pressed="${n.couleur === c}">${n.couleur === c ? SV(P.coche, 14) : ''}</button>`).join('');
      el.querySelectorAll('.nt-pt').forEach(b => b.onclick = () => {
        n.couleur = b.dataset.c; ed.style.setProperty('--bg', COUL[n.couleur][0]); ed.style.setProperty('--fg', COUL[n.couleur][1]); sauver(); rendreCoul(); });
    };
    rendreItems(); rendreCoul(); majMeta(); grandir();
    el.querySelector('#nt-add').onclick = () => { n.items.push({ t: '', fait: false }); rendreItems(); const f = box.querySelectorAll('.nt-it-t'); f[f.length - 1].focus(); };
    const quitter = () => { lire(); DB.enregistrer(); location.hash = '#notes'; };
    el.querySelector('#nt-retour').onclick = quitter; el.querySelector('#nt-fait').onclick = quitter;

    el.querySelectorAll('.act').forEach(b => b.onclick = () => {
      lire();
      const a = b.dataset.a;
      if (a === 'copie') {
        liste().push({ ...n, id: Date.now(), titre: n.titre ? n.titre + ' (copie)' : '', items: n.items.map(i => ({ ...i })), maj: new Date().toISOString() });
        DB.enregistrer(); message('Copie créée');
      } else if (a === 'partage') {
        const txt = [n.titre, n.texte, ...n.items.map(i => (i.fait ? '☑ ' : '☐ ') + i.t)].filter(Boolean).join('\n');
        if (navigator.share) navigator.share({ title: n.titre || 'Note', text: txt }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => message('Note copiée dans le presse-papiers'), () => message('Copie impossible.'));
        else message('Partage impossible sur cet appareil.');
      } else if (a === 'label') {
        const r = prompt('Étiquette de la note (ex. Idée, Courses, Travail) :', n.label);
        if (r === null) return;
        n.label = r.trim().slice(0, 20); sauver(); DB.enregistrer(); afficherNote(el);
      } else if (a === 'suppr') {
        if (!confirm('Supprimer cette note ?')) return;
        const l = liste(); l.splice(l.findIndex(x => x.id === n.id), 1); DB.enregistrer(); ouverte = null; message('Note supprimée'); location.hash = '#notes';
      }
    });
    if (nouvelle && vide(n)) { nouvelle = false; (n.items.length ? box.querySelector('.nt-it-t') : titre).focus({ preventScroll: true }); }
  }

  function css() {
    if (document.getElementById('css-notes')) return;
    const s = document.createElement('style'); s.id = 'css-notes';
    s.textContent = `
.nt{--bg:#F7F7F5;--fg:#141414;margin:-20px -18px -120px;padding:20px 18px 170px;min-height:100vh;background:#F7F7F5;color:#141414}
.nt-ed{background:var(--bg);color:var(--fg)}
.nt p,.nt h1{color:inherit}
.nt button{font:inherit;color:inherit;cursor:pointer}
.nt input,.nt textarea{border:0;background:transparent;color:inherit;border-radius:0;padding:0;width:100%;font:inherit}
.nt-top{display:flex;align-items:center;gap:14px;margin:6px 0 4px}.nt-ed .nt-top{justify-content:space-between}
.nt h1{margin:0;font-size:2rem}
.nt-rond{display:grid;place-items:center;flex:none;width:42px;height:42px;padding:0;border-radius:50%;border:1.5px solid currentColor;background:none;color:inherit;text-decoration:none}
.nt-cherche{display:flex;align-items:center;gap:10px;background:#FFFFFF;color:#77776F;border-radius:999px;padding:0 18px;margin:16px 0 18px}
.nt-cherche input{padding:15px 0;color:#141414;-webkit-appearance:none}
.nt-grille{column-count:2;column-gap:12px}
.nt-carte{display:block;width:100%;break-inside:avoid;margin:0 0 12px;padding:16px;border:0;border-radius:22px;background:var(--bg);color:var(--fg);text-align:left;overflow:hidden}
.nt-carte strong{display:block;margin-bottom:6px;font-size:1.05rem;overflow-wrap:anywhere}
.nt-txt{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;opacity:.78;font-size:.92rem;overflow-wrap:anywhere}
.nt-it{display:flex;gap:8px;align-items:center;margin-top:7px;font-size:.92rem}.nt-it span{overflow-wrap:anywhere}
.nt-it i{flex:none;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;border:1.5px solid currentColor;opacity:.65}
.nt-it.fait i{background:currentColor;opacity:1}.nt-it.fait i svg{stroke:var(--bg)}
.nt-it.fait span{text-decoration:line-through;opacity:.6}
.nt-pied{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;font-size:.78rem}
.nt-pied em{font-style:normal;border:1px solid currentColor;border-radius:8px;padding:2px 8px;opacity:.7}.nt-pied em.v{border:0}
.nt-pied small{opacity:.6;white-space:nowrap}
.nt-vide{text-align:center;color:#77776F!important;padding:40px 10px}
.nt-fab{position:fixed;right:18px;bottom:calc(98px + env(safe-area-inset-bottom,0));display:flex;align-items:center;gap:12px}
.nt-fab button{display:grid;place-items:center;border:0;border-radius:50%;color:#141414}
.nt-fab .gros{width:62px;height:62px;background:#151715;box-shadow:0 8px 24px rgba(120,170,0,.5)}
.nt-fab .pt{width:48px;height:48px;background:#FFFFFF;border:1px solid #E8E8E4}
.nt-titre{font-size:1.9rem!important;font-weight:700;margin:16px 0 4px;outline-offset:4px}
.nt-meta{opacity:.65;font-size:.9rem;margin-bottom:16px}
.nt-area{resize:none;font-size:1.05rem;line-height:1.5;min-height:96px}
.nt-item{display:flex;align-items:center;gap:12px;padding:6px 0}
.nt-cb{flex:none;display:grid;place-items:center;width:28px;height:28px;padding:0;border-radius:50%;border:2px solid currentColor;background:none;opacity:.65}
.nt-cb.on{background:currentColor;opacity:1}.nt-cb.on svg{stroke:var(--bg)}
.nt-it-t.fait{text-decoration:line-through;opacity:.6}
.nt-del{flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;background:none;opacity:.5}
.nt-ajouter{background:none;border:0;opacity:.8;padding:12px 0}
.nt-feuille{background:#FFFFFF;color:#141414;border-radius:30px;padding:20px;margin-top:28px}
.nt-coul{display:flex;justify-content:space-between;margin-bottom:10px}
.nt-pt{display:grid;place-items:center;width:34px;height:34px;padding:0;border-radius:50%;border:2px solid #D5D5D0}.nt-pt.on{border-color:#141414}
.nt-feuille .act{display:flex;align-items:center;gap:16px;width:100%;padding:14px 4px;border:0;background:none;color:#141414;text-align:left}
.nt-feuille .act.danger{color:#FF7B7B}
`;
    document.head.appendChild(s);
  }

  registerModule({ id: 'notes', titre: 'Notes', parent: 'personnel', sansRetour: true, ordre: 40, afficher: afficherListe });
  registerModule({ id: 'note', titre: 'Note', parent: 'personnel', sansRetour: true, ordre: 41, afficher: afficherNote });
})();
