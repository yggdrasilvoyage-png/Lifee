/* Module Repas. Données : DB.liste('repas') = [{id,date,type,nom,kcal,p,g,l,photo}]
   (kcal, p, g, l sont déjà multipliés par la portion choisie au moment de l'ajout) */
{
const TYPES = [['matin','Petit-déjeuner','☕'],['midi','Déjeuner','🍲'],['gouter','Collation','🍎'],['soir','Dîner','🥗']];
/* Valeurs indicatives par portion : [nom, kcal, protéines, glucides, lipides] */
const ALIMENTS = [['Pain (¼ baguette)',170,6,34,1],['Œuf',75,6,1,5],['Lait (1 verre)',120,6,10,6],['Café sucré',40,0,10,0],
  ['Dattes (3)',70,1,18,0],['Fruit',80,1,20,0],['Yaourt',90,5,12,3],['Poulet grillé',220,35,0,8],['Couscous (assiette)',550,22,80,15],
  ['Chorba (bol)',220,12,25,8],['Lentilles (assiette)',320,18,48,6],['Riz (assiette)',300,6,66,1],['Salade',90,2,8,6]];
const SHORT = { matin: 'Matin', midi: 'Midi', gouter: 'Collation', soir: 'Soir' };
let jour = null, ouvert = null, photo = '';
const n = v => Math.max(0, Number(v) || 0);
const somme = (l, c) => l.reduce((s, x) => s + n(x[c]), 0);
const objectif = () => n(DB.data.reglages.objectifKcal) || 2000;
const r1 = v => Math.round(v * 10) / 10;

if (!document.getElementById('rp-css')) document.head.insertAdjacentHTML('beforeend', `<style id="rp-css">
.rp-resume{background:#fff;border:1px solid var(--trait);border-radius:26px;padding:16px 18px 18px;margin-bottom:14px}
.rp-resume header{display:flex;justify-content:space-between;align-items:center;gap:8px}
.rp-resume h2{margin:0;font-size:1rem}
.rp-obj{display:flex;align-items:center;gap:4px;background:#ECEEE8;border-radius:999px;padding:3px 6px 3px 12px;font-size:.82rem;margin:0;font-weight:500}
.rp-obj input{width:66px;border:0;background:transparent;padding:4px 2px;text-align:right;font-weight:600;border-radius:8px;margin:0}
.rp-g{display:block;width:100%;max-width:300px;margin:6px auto 0}
.rp-g text{fill:var(--encre);font-family:inherit}.rp-g .rp-sm{fill:var(--doux)}
.rp-reste{display:block;width:max-content;margin:6px auto 0;padding:5px 16px;border-radius:999px;background:#EEFBC9;font-weight:600;font-size:.85rem;color:#151715}
.rp-reste.trop{background:#FAE4E1;color:#8A2A25}
.rp-mac{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}
.rp-mac small{margin:0}.rp-mac b{display:block;font-size:.95rem}.rp-mac b span{color:var(--doux);font-weight:400;font-size:.78rem}
.rp-barre{height:8px;border-radius:4px;background:var(--trait);overflow:hidden;margin-top:6px}.rp-barre i{display:block;height:100%;border-radius:4px}
.rp-k{white-space:nowrap}
.rp-carte.vide{background:rgba(238,251,201,.55);border:1.5px dashed #BFD98A}
.rp-plus{width:44px;height:44px}
.rp-voile{position:fixed;inset:0;background:rgba(21,23,21,.4);z-index:60}
.rp-feuille{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:100%;max-width:560px;max-height:92vh;overflow-y:auto;z-index:61;background:#fff;
  border-radius:32px 32px 0 0;padding:12px 18px calc(22px + env(safe-area-inset-bottom,0));box-shadow:0 -10px 40px rgba(0,0,0,.18)}
.rp-poignee{width:40px;height:4px;border-radius:2px;background:#DADDD3;margin:0 auto 12px}
.rp-ft{display:flex;justify-content:space-between;align-items:center}
.rp-ft h2{font-size:1.25rem}
.rp-x{width:40px;height:40px;border-radius:50%;border:0;background:#ECEEE8;font-size:1.3rem;line-height:1}
.rp-types{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#ECEEE8;border-radius:999px;padding:4px;margin:14px 0}
.rp-types button{border:0;background:transparent;border-radius:999px;padding:9px 2px;font-size:.78rem;white-space:nowrap}
.rp .rp-types button[aria-pressed="true"]{background:#151715;color:#fff;font-weight:600}
.rp-haut2{display:flex;gap:12px;align-items:flex-start}
.rp-feuille label{display:block;font-size:.78rem;font-weight:500;color:var(--doux);margin:8px 0 2px}
.rp-phototuile{flex:none;width:84px;height:84px;margin:0!important;border-radius:22px;background:#EEFBC9;border:1.5px dashed #BFD98A;display:grid;place-items:center;text-align:center;font-size:.75rem!important;color:#151715!important;cursor:pointer;overflow:hidden;position:relative}
.rp-phototuile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.rp-champs{flex:1;min-width:0}.rp-champs label:first-child{margin-top:0}
.rp-feuille h3{font-size:.9rem;margin:16px 0 8px}
.rp-feuille .rp-puces{flex-wrap:wrap;overflow:visible;max-height:132px;overflow-y:auto}
.rp-puces button{background:#ECEEE8}
.rp-puces button[aria-pressed="true"]{background:#AEF20A;color:#151715;font-weight:600}
.rp-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.rp-3 input{padding:10px}
.rp-portion{display:flex;justify-content:space-between;align-items:center;background:#ECEEE8;border-radius:999px;padding:6px 8px 6px 20px;margin-top:14px;font-weight:600}
.rp-portion>div{display:flex;align-items:center;gap:12px}
.rp-portion button{width:38px;height:38px;border-radius:50%;border:0;font-size:1.3rem;line-height:1}
.rp-portion .rp-moins{background:#fff}.rp .rp-portion .rp-plus2{background:#151715;color:#AEF20A}
.rp-ok{display:block;width:100%;margin-top:16px;border:0;border-radius:999px;padding:15px;background:#AEF20A;color:#151715!important;font-weight:700;font-size:1.05rem}
html[data-theme="sombre"] body .rp-resume,html[data-theme="sombre"] body .rp-feuille{background-color:#1d202b}
html[data-theme="sombre"] body .rp-resume .rp-obj,html[data-theme="sombre"] body .rp-feuille .rp-types,html[data-theme="sombre"] body .rp-feuille .rp-portion,html[data-theme="sombre"] body .rp-feuille .rp-x{background-color:#272b38}
html[data-theme="sombre"] body .rp-feuille .rp-puces button{background-color:#272b38}
html[data-theme="sombre"] body .rp-feuille .rp-puces button[aria-pressed="true"]{background-color:#AEF20A}
html[data-theme="sombre"] body .rp-feuille .rp-moins{background-color:#1d202b}
html[data-theme="sombre"] body .rp-feuille .rp-phototuile{background-color:#232a16;border-color:#4b5a2a}
html[data-theme="sombre"] body .rp-resume .rp-reste{background-color:#232a16;color:#fff}
html[data-theme="sombre"] body .rp-resume .rp-reste.trop{background-color:#4a2226;color:#fff}
html[data-theme="sombre"] body .rp-carte.vide{border-color:#4b5a2a}
html[data-theme="sombre"] body .rp-types button[aria-pressed="true"]{background-color:#AEF20A;color:#151715}
</style>`);

function jauge(total) {
  const obj = objectif(), part = Math.min(1, total / obj), trop = total > obj;
  const bx = (110 - 90 * Math.cos(Math.PI * part)).toFixed(1), by = (110 - 90 * Math.sin(Math.PI * part)).toFixed(1);
  const arc = part > 0 ? `<path d="M20 110A90 90 0 0 1 ${bx} ${by}" fill="none" stroke="${trop ? '#C9403A' : 'url(#rpj)'}" stroke-width="16" stroke-linecap="round"/>` : '';
  return `<svg class="rp-g" viewBox="0 0 220 128" role="img" aria-label="${fmtN(total)} calories mangées sur ${fmtN(obj)}">
    <defs><linearGradient id="rpj" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8FD000"/><stop offset="1" stop-color="#AEF20A"/></linearGradient></defs>
    <path d="M20 110A90 90 0 0 1 200 110" fill="none" style="stroke:var(--trait)" stroke-width="16" stroke-linecap="round"/>${arc}
    <text x="110" y="92" text-anchor="middle" font-size="30" font-weight="600">${fmtN(total)}</text>
    <text class="rp-sm" x="110" y="112" text-anchor="middle" font-size="12">kcal mangées</text></svg>
    <span class="rp-reste ${trop ? 'trop' : ''}">${fmtN(Math.abs(obj - total))} ${trop ? 'en trop' : 'restantes'}</span>`;
}
function macros(l) {
  const obj = objectif(), cibles = { p: Math.round(obj * .25 / 4), g: Math.round(obj * .5 / 4), l: Math.round(obj * .25 / 9) };
  return `<div class="rp-mac">${[['p', 'Protéines', '#AEF20A'], ['g', 'Glucides', 'var(--encre)'], ['l', 'Lipides', '#8A9086']].map(([c, t, k]) => {
    const v = somme(l, c);
    return `<div><small>${t}</small><b>${fmtN(v)} <span>/ ${cibles[c]} g</span></b><div class="rp-barre"><i style="width:${Math.min(100, Math.round(v / cibles[c] * 100))}%;background:${k}"></i></div></div>`;
  }).join('')}</div>`;
}
function semaine() {
  return [...Array(7)].map((_, k) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + k); const j = ymd(d);
    return `<button data-jour="${j}" aria-pressed="${j === jour}"><small>${d.toLocaleDateString('fr-FR', { weekday: 'narrow' })}</small><b>${d.getDate()}</b></button>`;
  }).join('');
}
function feuille(type) {
  const recents = [...new Map(DB.liste('repas').map(x => [x.nom.replace(/ ×[\d,]+$/, ''), x])).values()].slice(-6).reverse();
  const choix = [...recents.map(x => [x.nom.replace(/ ×[\d,]+$/, ''), x.kcal, x.p, x.g, x.l]), ...ALIMENTS.filter(a => !recents.some(r => r.nom.startsWith(a[0])))];
  return `<div class="rp-voile"></div>
  <form class="rp-feuille" data-type="${type}" data-portion="1" role="dialog" aria-modal="true" aria-label="Ajouter un plat">
    <div class="rp-poignee"></div>
    <div class="rp-ft"><h2>Ajouter un plat</h2><button type="button" class="rp-x" data-ferme aria-label="Fermer">×</button></div>
    <div class="rp-types" role="group" aria-label="Repas">${TYPES.map(([id, , emo]) => `<button type="button" data-t="${id}" aria-pressed="${id === type}">${emo} ${SHORT[id]}</button>`).join('')}</div>
    <div class="rp-haut2">
      <label class="rp-phototuile"><span>📷<br>Photo</span><input type="file" accept="image/*" hidden></label>
      <div class="rp-champs"><label for="rp-nom">Nom du plat</label><input id="rp-nom" name="nom" required autocomplete="off" maxlength="60">
        <label for="rp-kcal">Calories (1 portion)</label><input id="rp-kcal" name="kcal" type="number" min="0" step="any" inputmode="decimal" required></div>
    </div>
    <h3>Récents et plats courants</h3>
    <div class="rp-puces">${choix.map(a => `<button type="button" data-al="${esc(JSON.stringify(a))}" aria-pressed="false">${esc(a[0])}</button>`).join('')}</div>
    <div class="rp-3">${[['p', 'Protéines'], ['g', 'Glucides'], ['l', 'Lipides']].map(([c, t]) => `<label>${t} (g)<input name="${c}" type="number" min="0" step="any" inputmode="decimal"></label>`).join('')}</div>
    <div class="rp-portion"><span>Portion</span><div><button type="button" class="rp-moins" data-pp="-1" aria-label="Moins">−</button><output>× 1</output><button type="button" class="rp-plus2" data-pp="1" aria-label="Plus">+</button></div></div>
    <button class="rp-ok">Ajouter</button>
  </form>`;
}
function maj(f) {
  const m = Number(f.dataset.portion) || 1;
  f.querySelector('output').textContent = '× ' + String(m).replace('.', ',');
  f.querySelector('.rp-ok').textContent = 'Ajouter · ' + fmtN(Math.round(n(f.elements.kcal.value) * m)) + ' kcal';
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
    <section class="rp-resume">
      <header><h2>Calories du jour</h2><label class="rp-obj">Objectif <input id="rp-obj" type="number" min="500" inputmode="numeric" value="${objectif()}" aria-label="Objectif de calories"></label></header>
      ${jauge(total)}${macros(duJour)}
    </section>
    ${TYPES.map(([id, titre, emo]) => {
      const l = duJour.filter(x => x.type === id);
      return `<section class="rp-carte rp-${id} ${l.length ? '' : 'vide'}">
        <div class="rp-l"><span class="rp-rond">${emo}</span><div><h2>${titre}</h2><small>${l.length ? l.length + ' plat' + (l.length > 1 ? 's' : '') : "Rien d'ajouté"}</small></div>
          ${l.length ? `<strong class="rp-k">${fmtN(somme(l, 'kcal'))} kcal</strong>` : ''}
          <button class="rp-plus" data-plus="${id}" aria-label="Ajouter : ${titre}">+</button></div>
        ${l.map(x => `<div class="rp-l rp-plat">${x.photo ? `<img class="rp-rond" src="${esc(x.photo)}" alt="">` : `<span class="rp-rond">${emo}</span>`}
          <div><strong>${esc(x.nom)}</strong><small>${fmtN(x.kcal)} kcal</small></div>
          <button class="rp-sup" data-sup="${x.id}" aria-label="Supprimer ${esc(x.nom)}">×</button></div>`).join('')}
      </section>`;
    }).join('')}
    ${ouvert ? feuille(ouvert) : ''}`;
  const f = el.querySelector('.rp-feuille'); if (f) maj(f);
}
registerModule({
  id: 'repas', titre: 'Repas', parent: 'bienetre', ordre: 4,
  afficher(el) {
    jour = aujourdhui(); ouvert = null; photo = '';
    el.innerHTML = '<div class="rp"></div>';
    const boite = el.firstChild;
    const fermer = () => { ouvert = null; photo = ''; dessiner(el); };
    boite.addEventListener('click', e => {
      if (e.target.classList.contains('rp-voile')) return fermer();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.al) {
        const f = b.closest('form'), a = JSON.parse(b.dataset.al);
        ['nom', 'kcal', 'p', 'g', 'l'].forEach((c, i) => f.elements[c].value = a[i] || (i ? 0 : ''));
        f.dataset.portion = '1';
        f.querySelectorAll('.rp-puces button').forEach(x => x.setAttribute('aria-pressed', x === b));
        return maj(f);
      }
      if (b.dataset.pp) {
        const f = b.closest('form');
        f.dataset.portion = String(Math.min(5, Math.max(.5, (Number(f.dataset.portion) || 1) + Number(b.dataset.pp) * .5)));
        return maj(f);
      }
      if (b.dataset.t) {
        const f = b.closest('form'); f.dataset.type = ouvert = b.dataset.t;
        f.querySelectorAll('.rp-types button').forEach(x => x.setAttribute('aria-pressed', x === b));
        return;
      }
      if (b.dataset.jour) { jour = b.dataset.jour; ouvert = null; }
      else if (b.dataset.plus) { ouvert = b.dataset.plus; photo = ''; }
      else if ('ferme' in b.dataset) { ouvert = null; photo = ''; }
      else if (b.dataset.sup) {
        if (!confirm('Supprimer ce plat ?')) return;
        DB.data.repas = DB.liste('repas').filter(x => String(x.id) !== b.dataset.sup); DB.enregistrer();
      } else return;
      dessiner(el);
    });
    boite.addEventListener('input', e => { const f = e.target.closest('.rp-feuille'); if (f && e.target.name === 'kcal') maj(f); });
    boite.addEventListener('keydown', e => { if (e.key === 'Escape' && ouvert) fermer(); });
    boite.addEventListener('change', e => {
      if (e.target.id === 'rp-obj') { DB.data.reglages.objectifKcal = n(e.target.value); DB.enregistrer(); dessiner(el); }
      else if (e.target.type === 'file' && e.target.files[0]) {
        const tuile = e.target.parentNode;
        reduire(e.target.files[0], d => {
          photo = d;
          const im = tuile.querySelector('img') || tuile.insertBefore(document.createElement('img'), tuile.firstChild);
          im.src = d; im.alt = 'Photo du plat';
        });
      }
    });
    boite.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target.elements, liste = DB.liste('repas'), m = Number(e.target.dataset.portion) || 1;
      const nom = f.nom.value.trim() + (m !== 1 ? ' ×' + String(m).replace('.', ',') : '');
      liste.push({ id: Date.now(), date: jour, type: e.target.dataset.type, nom, kcal: Math.round(n(f.kcal.value) * m),
        p: r1(n(f.p.value) * m), g: r1(n(f.g.value) * m), l: r1(n(f.l.value) * m), photo });
      if (!DB.enregistrer()) { liste.pop(); return; }
      ouvert = null; photo = ''; message('Plat ajouté'); dessiner(el);
    });
    dessiner(el);
  }
});
}
