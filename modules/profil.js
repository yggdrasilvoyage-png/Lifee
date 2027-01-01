/* Module Profil. Données : DB.data.profil = { photo, taille, naissance, apropos, aime:[], aimepas:[] }
   Le prénom, le poids et l'objectif de poids restent dans DB.data.reglages (prenom, poids, poidsCible),
   car d'autres modules (sport, accueil) les utilisent. Page accessible depuis l'Accueil (#profil). */
(function () {
  const st = document.createElement('style');
  st.textContent = `
.pf-entete{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.pf-avatar{flex:none;width:48px;height:48px;border-radius:50%;background:#151715;color:#EEFBC9;display:grid;place-items:center;font-weight:700;overflow:hidden;text-decoration:none;border:2px solid #fff}
.pf-avatar img{width:100%;height:100%;object-fit:cover}
body:has(.pf) .retour{display:none}
.pf{margin:-20px -18px 0;color:var(--encre)}
.pf-photo{position:relative;aspect-ratio:1/1;max-height:400px;width:100%;background:#151715;overflow:hidden;border-radius:0 0 28px 28px}
.pf-photo>img,.pf-photo>svg{width:100%;height:100%;object-fit:cover;display:block}
.pf-rond{position:absolute;top:14px;width:44px;height:44px;border-radius:50%;background:#fff;border:0;display:grid;place-items:center;color:#151715;text-decoration:none;cursor:pointer}
.pf-retour{left:14px}.pf-modif{right:14px}
.pf-sans{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-weight:600;color:#151715}
.pf-feuille{position:relative;margin-top:-28px;background:linear-gradient(180deg,#ECEEE8 0,#F6F7F4 220px);border-radius:28px 28px 0 0;padding:22px 18px 8px}
.pf-nom{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.pf-nom h1{margin:0}.pf-nom b{font-size:1.2rem;white-space:nowrap}
.pf-sous{color:var(--doux)}
.pf-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0 4px}
.pf-stats div{background:#fff;border-radius:20px;padding:12px 4px;text-align:center}
.pf-stats small{display:block;color:var(--doux);font-size:.72rem}
.pf-stats strong{font-size:.95rem;overflow-wrap:anywhere}
.pf h2{font-size:1rem;margin:22px 0 8px}
.pf-puces{display:flex;flex-wrap:wrap;gap:8px}
.pf-puces span{padding:6px 14px;border-radius:999px;background:#EEFBC9;color:#151715;font-size:.9rem}
.pf-puces.non span{background:#FAECE7;color:#712B13}
.pf-lignes{background:#fff;border-radius:26px;padding:4px 18px}
.pf-lignes .l{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--trait)}
.pf-lignes .l:last-child{border-bottom:0}
.pf-actions{display:flex;gap:12px;align-items:center;margin:24px 0 8px}
.pf-actions .btn{margin:0;border-radius:999px;flex:1}
.pf-actions .pf-save{flex:none;width:52px;height:52px;border-radius:50%;border:0;background:#fff;color:var(--encre);display:grid;place-items:center;cursor:pointer}
.pf-reg{background:#fff;border-radius:26px;padding:2px 16px}
.pf-r{display:flex;align-items:center;gap:12px;width:100%;margin:0;padding:12px 0;border:0;border-bottom:1px solid var(--trait);background:none;font:inherit;font-weight:400;text-align:left;color:inherit;cursor:pointer}
.pf-r:last-child{border-bottom:0}
.pf-r>span:nth-child(2){flex:1}
.pf-r small{display:block;color:var(--doux);font-size:.8rem}
.pf-r input{width:84px;text-align:right;border:0;background:#F6F7F4;border-radius:999px;padding:8px 12px}
.pf-form label{margin-top:12px}
.pf-form textarea{width:100%;font:inherit;padding:12px;border:1px solid var(--trait);border-radius:10px;min-height:84px;resize:vertical;color:var(--encre)}
.pf-photo .pf-choisir{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);background:#fff;color:#151715;border-radius:999px;padding:10px 18px;font-weight:600;cursor:pointer;white-space:nowrap}
`;
  document.head.appendChild(st);

  let edition = false, photoTmp = null;
  const P = () => DB.data.profil || (DB.data.profil = {});
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return n > 0 ? n : 0; };
  const virgule = n => n.toFixed(1).replace('.', ',');
  const age = n => { if (!n) return 0; const d = new Date(n), t = new Date(); let a = t.getFullYear() - d.getFullYear();
    if (t < new Date(t.getFullYear(), d.getMonth(), d.getDate())) a--; return a > 0 && a < 120 ? a : 0; };
  const puces = (l, cls) => l.length ? `<div class="pf-puces ${cls}">${l.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<p>Rien pour l\'instant.</p>';
  const lire = t => t.split(',').map(x => x.trim().slice(0, 30)).filter(Boolean).slice(0, 12);

  function reduire(fichier, suite) {
    const lect = new FileReader();
    lect.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'), t = 640, m = Math.min(img.width, img.height);
        c.width = c.height = t;
        c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, t, t);
        suite(c.toDataURL('image/jpeg', .82));
      };
      img.onerror = () => message('Image illisible.');
      img.src = lect.result;
    };
    lect.readAsDataURL(fichier);
  }

  const SILHOUETTE = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="#151715"/><circle cx="50" cy="38" r="15" fill="#D6F86A"/><path d="M18 100C18 72 33 62 50 62s32 10 32 38z" fill="#D6F86A"/></svg>';
  const ICO = (p) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

  function resume() {
    const dev = esc(DB.data.reglages.devise || 'DA'), auj = aujourdhui(), mois = auj.slice(0, 7);
    const d7 = new Date(); d7.setDate(d7.getDate() - 6); const depuis = ymd(d7);
    const sport = DB.liste('sport').filter(x => x.date >= depuis);
    const dep = DB.liste('finances').filter(opPrincipale).filter(t => t.type === 'depense' && t.date.startsWith(mois)).reduce((s, t) => s + t.montant, 0);
    const mange = DB.liste('repas').filter(x => x.date === auj).reduce((s, x) => s + (Number(x.kcal) || 0), 0);
    return [['Séances (7 derniers jours)', sport.length], ['Calories brûlées (7 jours)', fmtN(sport.reduce((s, x) => s + (Number(x.kcal) || 0), 0)) + ' kcal'],
      ['Calories mangées aujourd\'hui', fmtN(mange) + ' kcal'], ['Dépenses du mois', fmtN(dep) + ' ' + dev]]
      .map(([a, b]) => `<div class="l"><span>${a}</span><strong>${b}</strong></div>`).join('');
  }

  function reglagesHTML() {
    const j = joursDepuisSauvegarde();
    return `<h2>Réglages</h2><div class="pf-reg">
      <button class="pf-r" id="rg-exp"><span class="rond">${ICO('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>')}</span><span><strong>Télécharger une sauvegarde</strong>
        <small>${j === null ? "Aucune sauvegarde pour l'instant" : 'Dernière : il y a ' + j + ' jour' + (j > 1 ? 's' : '')}</small></span></button>
      <button class="pf-r" id="rg-imp"><span class="rond">${ICO('<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>')}</span><span><strong>Restaurer une sauvegarde</strong>
        <small>Remplace les données actuelles</small></span></button>
      <label class="pf-r" for="rg-dev"><span class="rond"><b>${esc((DB.data.reglages.devise || 'DA').slice(0, 3))}</b></span><span><strong>Devise</strong></span>
        <input id="rg-dev" value="${esc(DB.data.reglages.devise || 'DA')}" maxlength="6" autocomplete="off"></label>
      <input type="file" id="rg-file" accept="application/json,.json" hidden>
    </div>
    <p style="text-align:center;color:var(--doux);font-size:.8rem;margin:28px 0 8px"><strong>Application créée par Islam Slimani</strong><br>© 2026 Islam Slimani. Tous droits réservés.</p>`;
  }

  function afficher(el, reg) {
    const r = DB.data.reglages, p = P(), prenom = r.prenom || '';
    const taille = num(p.taille), poids = num(r.poids), cible = num(r.poidsCible), a = age(p.naissance);
    const imc = taille && poids ? poids / Math.pow(taille / 100, 2) : 0;
    const photo = (edition && photoTmp) || p.photo;
    const entete = `
      <div class="pf-photo">${photo ? `<img src="${esc(photo)}" alt="Ma photo">` : SILHOUETTE}
        ${photo ? '' : '<div class="pf-sans">Ajoute ta photo</div>'}
        ${reg ? '' : `<a class="pf-rond pf-retour" href="#accueil" aria-label="Retour à l'accueil">${ICO('<path d="M15 6l-6 6 6 6"/>')}</a>`}
        ${edition ? '<label class="pf-choisir">Changer la photo<input type="file" accept="image/*" hidden id="pf-fichier"></label>'
                  : `<button class="pf-rond pf-modif" aria-label="Modifier le profil">${ICO('<path d="M4 20l4-1 11-11-3-3L5 16z"/>')}</button>`}
      </div>`;
    if (!edition) {
      el.innerHTML = `<div class="pf">${entete}<div class="pf-feuille">
        <div class="pf-nom"><h1>${prenom ? esc(prenom) : 'Ton prénom'}</h1>${a ? `<b>${a} ans</b>` : ''}</div>
        <p class="pf-sous">${prenom ? 'Mon année 2027' : 'Touche le crayon pour te présenter'}</p>
        <div class="pf-stats">
          <div><small>Taille</small><strong>${taille ? taille + ' cm' : '—'}</strong></div>
          <div><small>Poids</small><strong>${poids ? poids + ' kg' : '—'}</strong></div>
          <div><small>IMC</small><strong>${imc ? virgule(imc) : '—'}</strong></div>
          <div><small>Objectif</small><strong>${cible ? cible + ' kg' : '—'}</strong></div>
        </div>
        <h2>À propos</h2><p>${p.apropos ? esc(p.apropos).replace(/\n/g, '<br>') : 'Quelques mots sur toi : ce qui te motive pour 2027.'}</p>
        <h2>J'aime</h2>${puces(p.aime || [], '')}
        <h2>Je n'aime pas</h2>${puces(p.aimepas || [], 'non')}
        <h2>Mon résumé</h2><div class="pf-lignes">${resume()}</div>
        <div class="pf-actions"><button class="btn pf-modif">Modifier le profil</button>
          ${reg ? '' : `<button class="pf-save" aria-label="Télécharger une sauvegarde">${ICO('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>')}</button>`}</div>
        ${reg ? reglagesHTML() : ''}
      </div></div>`;
      el.querySelectorAll('.pf-modif').forEach(b => b.onclick = () => { edition = true; photoTmp = null; afficher(el, reg); });
      el.querySelector('.pf-save')?.addEventListener('click', exporter);
      if (reg) {
        el.querySelector('#rg-exp').onclick = exporter;
        el.querySelector('#rg-imp').onclick = () => el.querySelector('#rg-file').click();
        el.querySelector('#rg-file').onchange = e => e.target.files[0] && importer(e.target.files[0]);
        window.ongletsReglages?.(el);
        el.querySelector('#rg-dev').onchange = e => { DB.data.reglages.devise = e.target.value.trim() || 'DA'; DB.enregistrer(); message('Devise enregistrée'); };
      }
      return;
    }
    el.innerHTML = `<div class="pf">${entete}<div class="pf-feuille pf-form">
      <h1>Modifier mon profil</h1>
      <label for="pf-prenom">Prénom</label><input id="pf-prenom" value="${esc(prenom)}" autocomplete="off" maxlength="30">
      <label for="pf-naiss">Date de naissance</label><input id="pf-naiss" type="date" value="${esc(p.naissance || '')}">
      <label for="pf-taille">Taille (cm)</label><input id="pf-taille" type="number" inputmode="decimal" value="${taille || ''}">
      <label for="pf-poids">Poids (kg)</label><input id="pf-poids" type="number" inputmode="decimal" value="${poids || ''}">
      <label for="pf-cible">Objectif de poids (kg)</label><input id="pf-cible" type="number" inputmode="decimal" value="${cible || ''}">
      <label for="pf-apropos">À propos de moi</label><textarea id="pf-apropos" maxlength="400">${esc(p.apropos || '')}</textarea>
      <label for="pf-aime">J'aime (séparé par des virgules)</label><input id="pf-aime" value="${esc((p.aime || []).join(', '))}" placeholder="Football, couscous, lecture">
      <label for="pf-non">Je n'aime pas (séparé par des virgules)</label><input id="pf-non" value="${esc((p.aimepas || []).join(', '))}" placeholder="Tabac, veilles tardives">
      <button class="btn" id="pf-ok">Enregistrer</button><button class="btn second" id="pf-annuler">Annuler</button>
    </div></div>`;
    el.querySelector('#pf-fichier').onchange = e => e.target.files[0] && reduire(e.target.files[0], d => {
      photoTmp = d; const z = el.querySelector('.pf-photo'); z.querySelector('img,svg').outerHTML = `<img src="${esc(d)}" alt="Ma photo">`;
      z.querySelector('.pf-sans')?.remove();
    });
    el.querySelector('#pf-annuler').onclick = () => { edition = false; photoTmp = null; afficher(el, reg); };
    el.querySelector('#pf-ok').onclick = () => {
      const v = id => el.querySelector(id).value.trim(), t = num(v('#pf-taille'));
      if (t && (t < 100 || t > 250)) return message('La taille doit être entre 100 et 250 cm.');
      r.prenom = v('#pf-prenom'); r.poids = v('#pf-poids') ? String(num(v('#pf-poids'))) : ''; r.poidsCible = v('#pf-cible') ? String(num(v('#pf-cible'))) : '';
      Object.assign(p, { taille: t || '', naissance: v('#pf-naiss'), apropos: v('#pf-apropos'), aime: lire(v('#pf-aime')), aimepas: lire(v('#pf-non')) });
      if (photoTmp) p.photo = photoTmp;
      if (!DB.enregistrer()) return;
      edition = false; photoTmp = null; message('Profil enregistré'); afficher(el, reg);
    };
  }

  registerModule({ id: 'profil', titre: 'Profil', parent: 'accueil', ordre: 5, afficher: el => { edition = false; photoTmp = null; afficher(el, false); } });
  window.afficherProfil = (el, reg) => { edition = false; photoTmp = null; afficher(el, reg); };
})();
