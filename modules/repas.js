/* Module Repas. Données : DB.liste('repas') = [{id,date,type,nom,kcal,p,g,l,photo}] */
{
const TYPES = [['matin','Petit-déjeuner','☕'],['midi','Déjeuner','🍲'],['gouter','Collation','🍎'],['soir','Dîner','🥗']];
/* Valeurs indicatives par portion : [nom, kcal, protéines, glucides, lipides] */
const ALIMENTS = [['Pain (¼ baguette)',170,6,34,1],['Œuf',75,6,1,5],['Lait (1 verre)',120,6,10,6],['Café sucré',40,0,10,0],
  ['Dattes (3)',70,1,18,0],['Fruit',80,1,20,0],['Yaourt',90,5,12,3],['Poulet grillé',220,35,0,8],['Couscous (assiette)',550,22,80,15],
  ['Chorba (bol)',220,12,25,8],['Lentilles (assiette)',320,18,48,6],['Riz (assiette)',300,6,66,1],['Salade',90,2,8,6]];
let jour = null, ouvert = null, photo = '';
const n = v => Math.max(0, Number(v) || 0);
const somme = (l, c) => l.reduce((s, x) => s + n(x[c]), 0);
const objectif = () => n(DB.data.reglages.objectifKcal) || 2000;

function anneau(total) {
  const reste = objectif() - total, part = Math.min(1, total / objectif()) * 100;
  return `<div class="rp-anneau ${reste < 0 ? 'trop' : ''}" style="--part:${part}"><div><strong>${fmtN(Math.abs(reste))}</strong><small>${reste < 0 ? 'en trop' : 'restantes'}</small></div></div>`;
}
function semaine() {
  return [...Array(7)].map((_, k) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + k); const j = ymd(d);
    return `<button data-jour="${j}" aria-pressed="${j === jour}"><small>${d.toLocaleDateString('fr-FR', { weekday: 'narrow' })}</small><b>${d.getDate()}</b></button>`;
  }).join('');
}
function formulaire(type) {
  const recents = [...new Map(DB.liste('repas').map(x => [x.nom, x])).values()].slice(-6).reverse();
  const choix = [...recents.map(x => [x.nom, x.kcal, x.p, x.g, x.l]), ...ALIMENTS.filter(a => !recents.some(r => r.nom === a[0]))];
  return `<form class="rp-form" data-type="${type}">
    <div class="rp-puces">${choix.map(a => `<button type="button" data-al="${esc(JSON.stringify(a))}">${esc(a[0])}</button>`).join('')}</div>
    <input name="nom" placeholder="Nom du plat" aria-label="Nom du plat" required>
    <div class="rp-4">${[['kcal','kcal'],['p','Prot. g'],['g','Gluc. g'],['l','Lip. g']].map(([c, t]) => `<label>${t}<input name="${c}" type="number" min="0" step="any" inputmode="decimal" ${c === 'kcal' ? 'required' : ''}></label>`).join('')}</div>
    <label class="rp-photo">📷 <span>Ajouter une photo</span><input type="file" accept="image/*" hidden></label>
    <button class="btn">Ajouter</button></form>`;
}
function reduire(fichier, suite) { // photo réduite pour tenir dans le téléphone
  const img = new Image(), url = URL.createObjectURL(fichier);
  img.onload = () => {
    const c = document.createElement('canvas'), t = 240, m = Math.min(img.width, img.height);
    c.width = c.height = t;
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, t, t);
    URL.revokeObjectURL(url); suite(c.toDataURL('image/jpeg', .7));
  };
  img.onerror = () => message('Image illisible');
  img.src = url;
}
function dessiner(el) {
  const duJour = DB.liste('repas').filter(x => x.date === jour), total = somme(duJour, 'kcal');
  el.querySelector('.rp').innerHTML = `
    <h1>Repas</h1><p class="date">${esc(dateLongue(jour + 'T12:00'))}</p>
    <div class="rp-jours">${semaine()}</div>
    <div class="rp-haut"><div><small>Calories du jour</small><p><b>${fmtN(total)}</b> kcal</p>
      <label>Objectif <input id="rp-obj" type="number" min="500" inputmode="numeric" value="${objectif()}"></label></div>${anneau(total)}</div>
    <div class="rp-macros">${[['p','Protéines','#AEF20A'],['g','Glucides','#AEF20A'],['l','Lipides','#151715']].map(([c, t, k]) => `<div style="--c:${k}"><small>${t}</small><b>${fmtN(somme(duJour, c))} g</b></div>`).join('')}</div>
    ${TYPES.map(([id, titre, emo]) => {
      const l = duJour.filter(x => x.type === id);
      return `<section class="rp-carte rp-${id}">
        <div class="rp-l"><span class="rp-rond">${emo}</span><div><h2>${titre}</h2><small>${fmtN(somme(l, 'kcal'))} kcal</small></div>
          <button class="rp-plus" data-plus="${id}" aria-expanded="${ouvert === id}" aria-label="Ajouter : ${titre}">${ouvert === id ? '×' : '+'}</button></div>
        ${l.map(x => `<div class="rp-l rp-plat">${x.photo ? `<img class="rp-rond" src="${esc(x.photo)}" alt="">` : `<span class="rp-rond">${emo}</span>`}
          <div><strong>${esc(x.nom)}</strong><small>${fmtN(x.kcal)} kcal</small></div>
          <button class="rp-sup" data-sup="${x.id}" aria-label="Supprimer ${esc(x.nom)}">×</button></div>`).join('')}
        ${ouvert === id ? formulaire(id) : ''}</section>`;
    }).join('')}`;
}
registerModule({
  id: 'repas', titre: 'Repas', parent: 'bienetre', ordre: 4,
  afficher(el) {
    jour = aujourdhui(); ouvert = null; photo = '';
    el.innerHTML = '<div class="rp"></div>';
    const boite = el.firstChild;
    boite.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.al) {
        const f = b.closest('form'), a = JSON.parse(b.dataset.al);
        ['nom','kcal','p','g','l'].forEach((c, i) => f.elements[c].value = a[i] || (i ? 0 : ''));
        return;
      }
      if (b.dataset.jour) { jour = b.dataset.jour; ouvert = null; }
      else if (b.dataset.plus) { ouvert = ouvert === b.dataset.plus ? null : b.dataset.plus; photo = ''; }
      else if (b.dataset.sup) {
        if (!confirm('Supprimer ce plat ?')) return;
        DB.data.repas = DB.liste('repas').filter(x => String(x.id) !== b.dataset.sup); DB.enregistrer();
      } else return;
      dessiner(el);
    });
    boite.addEventListener('change', e => {
      if (e.target.id === 'rp-obj') { DB.data.reglages.objectifKcal = n(e.target.value); DB.enregistrer(); dessiner(el); }
      else if (e.target.type === 'file' && e.target.files[0]) {
        const t = e.target.parentNode.querySelector('span');
        reduire(e.target.files[0], d => { photo = d; t.textContent = 'Photo prête'; });
      }
    });
    boite.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target.elements, liste = DB.liste('repas');
      liste.push({ id: Date.now(), date: jour, type: e.target.dataset.type, nom: f.nom.value.trim(), kcal: n(f.kcal.value), p: n(f.p.value), g: n(f.g.value), l: n(f.l.value), photo });
      if (!DB.enregistrer()) { liste.pop(); return; }
      ouvert = null; photo = ''; message('Plat ajouté'); dessiner(el);
    });
    dessiner(el);
  }
});
}
