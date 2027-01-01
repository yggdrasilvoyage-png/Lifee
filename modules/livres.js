/* Rubrique Livres. Données : DB.liste('livres') = { id, titre, auteur, info, pages, page, photo } ; lu quand page >= pages. */
{
ICONES.livres = '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 1h13"/>';
let onglet = 'encours', fiche = null, photo = '';
const lu = l => l.page >= l.pages;
const part = (page, pages) => pages > 0 ? Math.min(100, Math.round(page / pages * 100)) : 0;
const tube = p => `<div class="lv-tube" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
const couverture = (src, titre) => src ? `<img class="lv-couv" src="${esc(src)}" alt="">` : `<span class="lv-couv">${esc(titre)}</span>`;
function reduire(fichier, suite) {
  const img = new Image(), url = URL.createObjectURL(fichier);
  img.onload = () => {
    const c = document.createElement('canvas'), W = 240, H = 360, e = Math.max(W / img.width, H / img.height);
    c.width = W; c.height = H;
    c.getContext('2d').drawImage(img, (W - img.width * e) / 2, (H - img.height * e) / 2, img.width * e, img.height * e);
    URL.revokeObjectURL(url); suite(c.toDataURL('image/jpeg', .75));
  };
  img.onerror = () => message('Image illisible');
  img.src = url;
}
function liste(el) {
  const tous = DB.liste('livres'), l = tous.filter(x => lu(x) === (onglet === 'lus'));
  el.innerHTML = `<h1>Livres</h1><p class="date">Ta bibliothèque</p>
    <div class="lv-onglets">${[['encours', 'En cours', tous.filter(x => !lu(x)).length], ['lus', 'Lus', tous.filter(lu).length]].map(([id, t, n]) => `<button data-onglet="${id}" aria-pressed="${onglet === id}">${t} · ${n}</button>`).join('')}</div>
    ${l.map(x => `<button class="lv-livre" data-ouvrir="${x.id}">${couverture(x.photo, x.titre)}<span><strong>${esc(x.titre)}</strong><small>${esc(x.auteur)}</small>${tube(part(x.page, x.pages))}<small>Page ${x.page} sur ${x.pages} · ${part(x.page, x.pages)} %</small></span></button>`).join('') || `<p class="date">${onglet === 'lus' ? 'Aucun livre terminé pour l’instant.' : 'Aucun livre en cours.'}</p>`}
    <button class="btn" data-ouvrir="0">+ Ajouter un livre</button>`;
}
function formulaire(el) {
  const x = DB.liste('livres').find(l => l.id === fiche) || { titre: '', auteur: '', info: '', page: 0, pages: '' };
  photo = x.photo || '';
  el.innerHTML = `<button class="btn second" data-retour>‹ Mes livres</button><h1>${fiche ? 'Mon livre' : 'Nouveau livre'}</h1>
    <form><label class="lv-ajout">${photo ? couverture(photo, '') : '📷 Ajouter la couverture'}<input type="file" accept="image/*" hidden></label>
    <label>Titre<input name="titre" required maxlength="120" value="${esc(x.titre)}"></label>
    <label>Auteur<input name="auteur" maxlength="80" value="${esc(x.auteur)}"></label>
    <label>Informations<textarea name="info" maxlength="600">${esc(x.info)}</textarea></label>
    <div class="lv-2"><label>Page actuelle<input name="page" type="number" min="0" inputmode="numeric" value="${x.page}"></label>
      <label>Nombre de pages<input name="pages" type="number" min="1" inputmode="numeric" required value="${x.pages}"></label></div>
    ${tube(part(x.page, x.pages))}<p class="date lv-pc">${part(x.page, x.pages)} % lu</p>
    <button class="btn">Enregistrer</button></form>
    ${fiche ? '<button class="sup" data-sup>Supprimer ce livre</button>' : ''}`;
}
registerModule({
  id: 'livres', titre: 'Livres', parent: 'personnel', ordre: 9,
  afficher(el) {
    fiche = null; onglet = 'encours';
    el.innerHTML = '<div class="lv"></div>';
    const r = el.firstChild;
    r.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.onglet) { onglet = b.dataset.onglet; liste(r); }
      else if (b.dataset.ouvrir !== undefined) { fiche = Number(b.dataset.ouvrir) || null; formulaire(r); window.scrollTo(0, 0); }
      else if ('retour' in b.dataset) liste(r);
      else if ('sup' in b.dataset && confirm('Supprimer ce livre ?')) { DB.data.livres = DB.liste('livres').filter(l => l.id !== fiche); DB.enregistrer(); liste(r); }
    };
    r.oninput = e => {
      if (e.target.name !== 'page' && e.target.name !== 'pages') return;
      const f = e.target.form.elements, p = part(Number(f.page.value), Number(f.pages.value));
      r.querySelector('.lv-tube i').style.width = p + '%'; r.querySelector('.lv-pc').textContent = p + ' % lu';
    };
    r.onchange = e => {
      if (e.target.type !== 'file' || !e.target.files[0]) return;
      const zone = e.target.parentNode;
      reduire(e.target.files[0], d => { photo = d; zone.firstChild.textContent = ''; zone.querySelector('.lv-couv')?.remove(); zone.insertAdjacentHTML('afterbegin', couverture(d, '')); });
    };
    r.onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements, pages = Math.max(1, Math.round(Number(f.pages.value)));
      const saisi = { titre: f.titre.value.trim(), auteur: f.auteur.value.trim(), info: f.info.value.trim(), pages, page: Math.min(pages, Math.max(0, Math.round(Number(f.page.value) || 0))), photo };
      const ancien = fiche && DB.liste('livres').find(l => l.id === fiche);
      saisi.fini = lu(saisi) ? ((ancien && ancien.fini) || aujourdhui()) : '';   /* date de fin : sert aux objectifs */
      const avant = DB.liste('livres');
      DB.data.livres = fiche ? avant.map(l => l.id === fiche ? { ...l, ...saisi } : l) : [...avant, { id: Date.now(), ...saisi }];
      if (!DB.enregistrer()) return void (DB.data.livres = avant);
      onglet = lu(saisi) ? 'lus' : 'encours'; message('Livre enregistré'); liste(r); window.scrollTo(0, 0);
    };
    liste(r);
  }
});
}
