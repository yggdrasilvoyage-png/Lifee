/* Module Sport. Données : DB.liste('sport') = [{id,date,nom,sec,kcal}]
   Images : img/sport/<code>.png ; une photo <code>.jpg la remplace */
{
/* [code image, nom, secondes, consigne] */
const SEANCES = [
  { nom: 'Étirements', sous: 'Hanches, épaules et dos. Sans matériel.', met: 2.5, ex: [
    ['chat','Chat-vache',60,'À quatre pattes, arrondis puis creuse le dos lentement.'],
    ['fente-g','Fente basse, gauche',45,'Mains sur le genou avant, descends la hanche arrière.'],
    ['fente-d','Fente basse, droite',45,'Même mouvement de l’autre côté.'],
    ['aiguille','Épaule croisée',90,'Ramène un bras tendu contre la poitrine, change de côté à mi-temps.'],
    ['enfant','Posture de l’enfant',60,'Fesses vers les talons, bras devant, respire.']] },
  { nom: 'Bras et épaules', sous: 'Deux haltères ou deux bouteilles d’eau.', met: 3.5, ex: [
    ['curl','Curl biceps',60,'Coudes près du corps, monte sans balancer.'],
    ['presse','Développé épaules',60,'Pousse au-dessus de la tête, dos droit.'],
    ['rowing','Rowing penché',60,'Buste incliné, tire les coudes vers l’arrière.'],
    ['roulis','Cercles de bras',45,'Bras tendus sur les côtés, cercles lents vers l’arrière.']] },
  { nom: 'Jambes et gainage', sous: 'Sans matériel.', met: 4.5, ex: [
    ['squat','Squats',60,'Poids dans les talons, genoux dans l’axe des pieds.'],
    ['pont','Pont fessier',60,'Monte le bassin, serre les fessiers en haut.'],
    ['planche','Planche',30,'Corps aligné. Pose les genoux si besoin.'],
    ['fentes','Fentes alternées',60,'Grand pas en avant, buste droit.']] }
];
let choix = 0, horloge = null;
const duree = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const total = s => s.ex.reduce((t, e) => t + e[2], 0);
const image = c => `style="background-image:url(img/sport/${c}.jpg),url(img/sport/${c}.png),radial-gradient(circle at 15% 25%,#6d7a22,#1b1d1f 65%)"`;

function noter(nom, sec, met) {
  const kcal = Math.round(met * (Number(DB.data.reglages.poids) || 70) * sec / 3600);
  DB.liste('sport').push({ id: Date.now(), date: aujourdhui(), nom, sec, kcal });
  DB.enregistrer();
}
let onglet = 'accueil', jour = aujourdhui();
const date = j => new Date(j + 'T12:00');
const plus = (j, n) => { const d = date(j); d.setDate(d.getDate() + n); return ymd(d); };
const hm = sec => { const m = Math.round(sec / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const du = j => DB.liste('sport').filter(x => x.date === j);
const somme = (l, c) => l.reduce((t, x) => t + (Number(x[c]) || 0), 0);
const lignes = l => l.map(x => `<div class="sp-ligne"><span>${esc(x.nom)}<small>${x.km ? esc(x.km) + ' km · ' : ''}≈ ${esc(x.kcal)} kcal</small></span><b>${x.pas ? x.pas.toLocaleString('fr-FR') + ' pas' : hm(x.sec)}</b><button data-sup="${esc(x.id)}" aria-label="Supprimer">×</button></div>`).join('');
function poids() {
  const l = [...DB.liste('poids')].sort((a, b) => a.date.localeCompare(b.date)), cible = Number(DB.data.reglages.poidsCible) || 0;
  const der = l.at(-1), ecart = j => Math.round((date(j) - date(l[0].date)) / 86400000);
  const jours = der ? ecart(der.date) : 0, depuis = der ? Math.round((date(aujourdhui()) - date(der.date)) / 86400000) : 0;
  let graph = '';
  if (der) {
    const v = [...l.map(x => x.kg), ...(cible ? [cible] : [])], min = Math.min(...v) - 1, max = Math.max(...v) + 1;
    const x = j => jours ? 8 + ecart(j) / jours * 304 : 160, y = k => 10 + (max - k) / (max - min) * 110;
    const court = j => date(j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    graph = `<svg viewBox="0 0 320 130" width="100%" role="img" aria-label="Évolution du poids">
      ${cible ? `<line x1="0" x2="320" y1="${y(cible)}" y2="${y(cible)}" stroke="#7FB400" stroke-width="2" stroke-dasharray="6 5"/>` : ''}
      <polyline points="${l.map(p => x(p.date) + ',' + y(p.kg)).join(' ')}" fill="none" stroke="#151715" stroke-width="3" stroke-linejoin="round"/>
      ${l.map(p => `<circle cx="${x(p.date)}" cy="${y(p.kg)}" r="4" fill="#151715"/>`).join('')}</svg>
      <div class="sp-tete"><small>${court(l[0].date)}</small><small>${court(der.date)}</small></div>
      <p>Suivi sur ${jours} jour${jours > 1 ? 's' : ''}${cible ? ` · cible ${cible} kg, ${Math.abs(der.kg - cible) < 0.05 ? 'atteinte' : 'encore ' + Math.abs(der.kg - cible).toFixed(1) + ' kg'}` : ''}</p>`;
  }
  return `<section class="sp-bloc"><div class="sp-tete"><h2>Poids</h2><strong>${der ? der.kg + ' kg' : ''}</strong></div>
    <p>${!der || depuis >= 3 ? 'C’est le moment de te peser.' : `Prochaine pesée dans ${3 - depuis} jour${3 - depuis > 1 ? 's' : ''}.`}</p>${graph}
    <div class="sp-pese"><input id="sp-kg" type="number" step="0.1" min="20" max="400" inputmode="decimal" placeholder="Poids du jour (kg)" aria-label="Poids du jour en kg"><button data-peser>Noter</button></div>
    <label class="sp-pese">Poids cible (kg) <input id="sp-cible" type="number" step="0.1" inputmode="decimal" value="${cible || ''}"></label></section>`;
}
function accueil() {
  const lundi = plus(jour, -((date(jour).getDay() + 6) % 7));
  const sem = [...Array(7)].map((_, i) => plus(lundi, i));
  const secs = sem.map(j => somme(du(j), 'sec')), max = Math.max(...secs, 1800);
  const l = du(jour), court = j => date(j).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
  const carte = (ico, val, nom) => `<div class="sp-carte"><i>${ico}</i><b>${val}</b><small>${nom}</small></div>`;
  return `
    <section class="sp-bloc">
      <div class="sp-tete"><h2>${date(jour).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2>
        <span><button data-sem="-7" aria-label="Semaine précédente">‹</button><button data-sem="7" aria-label="Semaine suivante">›</button></span></div>
      <div class="sp-cal">${sem.map(j => `<button data-j="${j}" aria-pressed="${j === jour}" class="${du(j).length ? 'fait' : ''}"><small>${court(j)}</small><b>${date(j).getDate()}</b></button>`).join('')}</div>
    </section>
    <h2>${jour === aujourdhui() ? 'Aujourd’hui' : date(jour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
    <div class="sp-cartes">${carte('👟', somme(l, 'pas').toLocaleString('fr-FR'), 'pas')}${carte('🔥', somme(l, 'kcal'), 'kcal brûlées')}${carte('⏱️', hm(somme(l, 'sec')), 'de sport')}</div>
    <section class="sp-bloc">
      <div class="sp-tete"><h2>Durée par jour</h2><strong>${hm(secs.reduce((a, b) => a + b, 0))}</strong></div>
      <div class="sp-graph">${sem.map((j, i) => `<button data-j="${j}" aria-pressed="${j === jour}" aria-label="${court(j)} : ${hm(secs[i])}"><em>${secs[i] ? Math.round(secs[i] / 60) : ''}</em><span><u style="height:${secs[i] / max * 100}%"></u></span><small>${court(j)}</small></button>`).join('')}</div>
    </section>
    ${poids()}
    ${l.length ? `<section class="sp-bloc"><h2>Activités</h2>${lignes(l)}</section>` : '<p>Aucune activité ce jour-là.</p>'}`;
}
const ZONES = { upper_legs: 'Cuisses et fessiers', back: 'Dos', core: 'Abdos', shoulders: 'Épaules', upper_arms: 'Bras', chest: 'Pectoraux', full_body: 'Corps entier', lower_legs: 'Mollets', lower_arms: 'Avant-bras' };
const MATOS = { aucun: 'Sans matériel', dumbbell: 'Haltères', barbell: 'Barre', kettlebell: 'Kettlebell', cable: 'Poulie', resistance_band: 'Élastique', pull_up_bar: 'Barre de traction', autre: 'Autre matériel' };
let mode = null, brouillon = null, zone = '', matos = '', cherche = '';
/* un exercice : indice dans EXOS (base RepDB) ou code d'une ancienne illustration */
const ANCIENS = Object.fromEntries(SEANCES.flatMap(s => s.ex.map(e => [e[0], e[1]])));
const rang = Object.fromEntries(EXOS.map((e, i) => [e[0], i]));
const nomEx = id => id in rang ? EXOS[rang[id]][1] : ANCIENS[id] || id;
function photo(id) {
  const i = rang[id];
  return i === undefined ? `<i class="sp-img" style="background-image:url(img/sport/${id}.png);background-color:#2b2e31;background-size:contain"></i>`
    : `<i class="sp-img" style="background-image:url(img/ex/${Math.floor(i / 64)}.webp);background-size:800%;background-position:${i % 8 / 7 * 100}% ${Math.floor(i % 64 / 8) / 7 * 100}%"></i>`;
}
const chrono = ms => { const t = Math.floor(ms / 1000); return (t >= 3600 ? Math.floor(t / 3600) + ':' : '') + String(Math.floor(t / 60) % 60).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const toutes = () => [...DB.liste('seances'), ...SEANCES.map((s, i) => ({ id: 'base' + i, nom: s.nom, ex: s.ex.map(e => e[0]), base: true })).filter(s => !DB.liste('seancesMasquees').includes(s.id))];
function resultats() {
  const q = cherche.toLowerCase();
  const l = EXOS.filter(e => (!zone || e[2] === zone) && (!matos || (matos === 'aucun' ? !e[3] : matos === 'autre' ? e[3] && !(e[3] in MATOS) : e[3] === matos)) && e[1].toLowerCase().includes(q));
  return `<small>${l.length} exercices</small>` + l.slice(0, 40).map(e => `<button class="sp-ligne" data-add="${e[0]}" aria-pressed="${brouillon.ex.includes(e[0])}">${photo(e[0])}<span>${esc(e[1])}</span><b>${brouillon.ex.includes(e[0]) ? '✓' : '+'}</b></button>`).join('') + (l.length > 40 ? '<p>Précise ta recherche pour voir les autres.</p>' : '');
}
const options = (o, v, tout) => `<option value="">${tout}</option>` + Object.entries(o).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('');
function enCours(c) {
  return `<div class="sp-bloc sp-chrono"><small>${esc(c.nom)}</small><strong class="sp-temps">${chrono(Date.now() - c.debut)}</strong></div>
    ${c.ex.map((x, i) => i !== c.ouvert ? `<button class="sp-bloc sp-ligne" data-ouvrir="${i}">${photo(x.id)}<span>${esc(nomEx(x.id))}</span><b>${x.fini ? '✓' : ''}</b></button>`
      : `<section class="sp-bloc sp-ouvert">${photo(x.id)}<h2>${esc(nomEx(x.id))}</h2>
        ${x.series.map((v, k) => `<div class="sp-serie"><label><input type="checkbox" data-k="${k}" ${v.ok ? 'checked' : ''}> Série ${k + 1}</label><input type="number" inputmode="numeric" min="0" data-r="${k}" value="${esc(v.reps)}" placeholder="répétitions" aria-label="Répétitions, série ${k + 1}"></div>`).join('')}
        <button data-plus>+ une série</button><button class="sp-go" data-fini>Exercice terminé</button></section>`).join('')}
    <button class="sp-go" data-stop>Terminer la séance</button><button data-annuler>Annuler la séance</button>`;
}
/* cardio : [libellé, MET pour estimer les calories] */
const CARDIO = { course: ['Course à pied', 9], velo: ['Vélo', 7], pas: ['Pas du jour', 0], autre: ['Autre', 4] };
let sorte = 'course';
function cardio() {
  const champ = (nom, texte, plus = '') => `<input name="${nom}" type="number" min="0" inputmode="decimal" placeholder="${texte}" aria-label="${texte}" ${plus}>`;
  return `<section class="sp-bloc"><h2>Cardio</h2>
    <div class="sp-choix sp-sortes">${Object.entries(CARDIO).map(([k, c]) => `<button data-sorte="${k}" aria-pressed="${k === sorte}">${c[0]}</button>`).join('')}</div>
    <form>${sorte === 'autre' ? '<input name="nom" placeholder="Activité (football, natation…)" aria-label="Activité" required>' : ''}
      ${sorte === 'pas' ? champ('pas', 'Nombre de pas', 'required step="1"') : champ('min', 'Durée en minutes', 'required min="1" max="600"') + champ('km', 'Distance en km (facultatif)', 'step="0.01"')}
      ${champ('kcal', 'Calories (vide = estimation)', 'step="1"')}<button>Noter</button></form></section>`;
}
function seance() {
  const c = DB.data.enCours;
  if (c) return enCours(c);
  if (brouillon) return `
    <div class="sp-bloc"><input id="sp-nom" value="${esc(brouillon.nom)}" placeholder="Nom de la séance" aria-label="Nom de la séance">
      ${brouillon.ex.map(id => `<div class="sp-ligne">${photo(id)}<span>${esc(nomEx(id))}</span><button data-add="${id}" aria-label="Retirer">×</button></div>`).join('')}
      <button class="sp-go" data-garder>Enregistrer (${brouillon.ex.length})</button><button data-retour>Annuler</button></div>
    <div class="sp-bloc"><input id="sp-q" value="${esc(cherche)}" placeholder="Chercher (en anglais : squat, curl…)" aria-label="Chercher un exercice">
      <div class="sp-filtres"><select id="sp-zone" aria-label="Muscles">${options(ZONES, zone, 'Tous les muscles')}</select><select id="sp-mat" aria-label="Matériel">${options(MATOS, matos, 'Tout matériel')}</select></div>
      <div class="sp-res">${resultats()}</div></div>
    <p class="sp-credit"><a href="https://repdb.co">Exercise data by RepDB (repdb.co)</a></p>`;
  return `
    <button class="sp-go" data-creer>Créer une séance</button>
    <button class="sp-go sp-blanc" data-exist>Utiliser une séance existante</button>
    ${mode === 'liste' ? toutes().map(s => `<section class="sp-bloc"><div class="sp-tete"><h2>${esc(s.nom)}</h2><small>${s.ex.length} exercices</small></div>
      ${s.ex.map(id => `<div class="sp-ligne">${photo(id)}<span>${esc(nomEx(id))}</span></div>`).join('')}
      <button class="sp-go" data-lancer="${s.id}">Lancer</button><button data-modif="${s.id}">Modifier</button><button data-jeter="${s.id}">Supprimer</button></section>`).join('') : ''}
    ${mode === 'liste' && DB.liste('seancesMasquees').length ? '<button class="sp-go sp-blanc" data-remettre>Remettre les séances de départ</button>' : ''}
    ${cardio()}`;
}
function dessiner(el) {
  el.dataset.page = onglet === 'seance' ? 'seance' : 'sport'; // une bannière par onglet (style.css)
  el.querySelector('.sp').innerHTML = `<h1>Sport</h1>
    <div class="sp-onglets">${[['accueil', 'Accueil'], ['seance', 'Séance']].map(([k, t]) => `<button data-o="${k}" aria-pressed="${k === onglet}">${t}</button>`).join('')}</div>
    ${onglet === 'accueil' ? accueil() : seance()}`;
}
function clic(el, b) {
  const d = b.dataset, c = DB.data.enCours, garde = () => DB.enregistrer();
  if (d.sorte) sorte = d.sorte;
  else if (d.o) { onglet = d.o; if (onglet === 'accueil') jour = aujourdhui(); }
  else if (d.j) jour = d.j;
  else if (d.sem) jour = plus(jour, +d.sem);
  else if ('creer' in d) { brouillon = { nom: '', ex: [] }; zone = matos = cherche = ''; }
  else if ('exist' in d) mode = 'liste';
  else if ('retour' in d) brouillon = null;
  else if (d.add) { const i = brouillon.ex.indexOf(d.add); if (i < 0) brouillon.ex.push(d.add); else brouillon.ex.splice(i, 1); }
  else if ('garder' in d) {
    if (!brouillon.ex.length) return message('Ajoute au moins un exercice');
    const s = { id: brouillon.id || String(Date.now()), nom: brouillon.nom.trim() || 'Ma séance', ex: brouillon.ex }, l = DB.liste('seances'), i = l.findIndex(x => x.id === s.id);
    if (i < 0) l.unshift(s); else l[i] = s;
    if (brouillon.remplace) DB.liste('seancesMasquees').push(brouillon.remplace); // la séance modifiée remplace celle de départ
    brouillon = null; mode = 'liste'; garde();
  }
  else if (d.modif) { const s = toutes().find(x => x.id === d.modif); brouillon = { id: s.base ? null : s.id, remplace: s.base ? s.id : null, nom: s.nom, ex: [...s.ex] }; }
  else if (d.jeter) { if (!confirm('Supprimer cette séance ?')) return; if (d.jeter.startsWith('base')) DB.liste('seancesMasquees').push(d.jeter); else DB.data.seances = DB.liste('seances').filter(x => x.id !== d.jeter); garde(); }
  else if ('remettre' in d) { DB.data.seancesMasquees = []; garde(); }
  else if (d.lancer) { const s = toutes().find(x => x.id === d.lancer); DB.data.enCours = { nom: s.nom, debut: Date.now(), ouvert: 0, ex: s.ex.map(id => ({ id, fini: false, series: [1, 2, 3].map(() => ({ ok: false, reps: '' })) })) }; garde(); }
  else if (d.ouvrir) { c.ouvert = +d.ouvrir; garde(); }
  else if ('plus' in d) { c.ex[c.ouvert].series.push({ ok: false, reps: '' }); garde(); }
  else if ('fini' in d) { c.ex[c.ouvert].fini = true; c.ouvert = c.ex.findIndex(x => !x.fini); garde(); }
  else if ('annuler' in d) { if (!confirm('Annuler sans enregistrer ?')) return; delete DB.data.enCours; garde(); }
  else if ('stop' in d) {
    if (!confirm('Terminer et enregistrer la séance ?')) return;
    const sec = Math.round((Date.now() - c.debut) / 1000), met = c.ex.reduce((t, x) => t + (x.id in rang ? EXOS[rang[x.id]][4] : 3.5), 0) / c.ex.length;
    noter(c.nom, sec, met); DB.liste('sport').at(-1).detail = c.ex; delete DB.data.enCours; garde();
    message('Séance enregistrée'); onglet = 'accueil'; jour = aujourdhui();
  }
  else if ('peser' in d) {
    const kg = Number(el.querySelector('#sp-kg').value);
    if (!(kg >= 20 && kg <= 400)) return message('Entre un poids valide');
    DB.data.poids = DB.liste('poids').filter(x => x.date !== aujourdhui()); DB.data.poids.push({ date: aujourdhui(), kg }); DB.data.reglages.poids = String(kg); garde();
  }
  else if (d.sup) { if (!confirm('Supprimer cette séance ?')) return; DB.data.sport = DB.liste('sport').filter(x => String(x.id) !== d.sup); garde(); }
  else return;
  dessiner(el);
  if ('fini' in d || d.lancer) el.querySelector('.sp-ouvert')?.scrollIntoView();
}
document.head.insertAdjacentHTML('beforeend', `<style>
body:has(.sp){color:#151715;color-scheme:light}
.sp p,.sp small{color:#6E736B}
.sp small{display:block}
.sp h2{font-size:1.1rem;margin:12px 0 8px;text-transform:none}
.sp h2::first-letter{text-transform:uppercase}
.sp button,.sp-jeu button,.sp input{font:inherit;font-weight:700;border:0;border-radius:999px;cursor:pointer;color:#151715}
.sp button{background:#F1F3ED;padding:10px 16px}
.sp-onglets{display:flex;background:#fff;border-radius:999px;padding:4px;margin:12px 0}
.sp .sp-onglets button{flex:1;background:none}
.sp .sp-onglets button[aria-pressed=true]{background:#151715;color:#fff}
.sp-bloc{background:#fff;border-radius:24px;padding:14px 16px;margin:12px 0}
.sp-tete{display:flex;justify-content:space-between;align-items:center}
.sp-tete h2{margin:0}
.sp-tete span{display:flex;gap:6px}
.sp-cal,.sp-graph{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:12px}
.sp .sp-cal button,.sp .sp-graph button{background:none;padding:0;min-width:0;text-align:center}
.sp-cal b{display:grid;place-items:center;width:36px;height:36px;margin:6px auto 0;border-radius:50%}
.sp .sp-cal .fait b{background:#AEF20A}
.sp .sp-cal [aria-pressed=true] b{background:#DDF79A}
.sp-cartes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sp-carte{background:#fff;border-radius:22px;padding:14px 10px}
.sp-carte i{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#F1F3ED;font-style:normal;margin-bottom:12px}
.sp-carte b{font-size:1.25rem}
.sp-graph em{display:block;height:1.2em;font-style:normal;font-size:.75rem}
.sp-graph span{display:flex;align-items:flex-end;height:110px;background:#F1F3ED;border-radius:10px;overflow:hidden;margin:4px 0}
.sp-graph u{display:block;width:100%;background:#151715;border-radius:10px}
.sp-graph [aria-pressed=true] u{background:#151715}
.sp-choix{display:flex;gap:8px;overflow-x:auto}
.sp .sp-choix button{white-space:nowrap;background:#fff}
.sp .sp-choix button[aria-pressed=true]{background:#DDF79A}
.sp-ligne{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #ECEEE8}
.sp-ligne i{width:44px;height:44px;border-radius:12px}
.sp-ligne span{flex:1;min-width:0}
.sp .sp-go,.sp form button{background:#AEF20A}
.sp .sp-go{width:100%;padding:16px;margin-top:14px}
.sp form{display:flex;gap:6px}
.sp input{background:#F1F3ED;padding:10px 14px;min-width:0;flex:1}
.sp input[name=min]{width:72px;flex:none}
.sp-jeu{position:fixed;inset:0;z-index:20;background:#F1F3ED;color:#151715;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top,0px)) 20px calc(20px + env(safe-area-inset-bottom,0px));max-width:560px;margin:auto;overflow-y:auto}
.sp-barres{display:flex;gap:6px}
.sp-barres i{flex:1;height:5px;background:#ECEEE8;border-radius:4px;overflow:hidden}
.sp-barres u{display:block;height:100%;background:#151715}
.sp-jeu .sp-x{align-self:flex-end;background:none;font-size:2rem}
.sp-vue{flex:1;min-height:160px;border-radius:28px}
.sp-n{font-size:7rem;line-height:1;font-weight:900}
.sp-jeu p{color:#6E736B;min-height:3em}
.sp-cmd{display:flex;gap:10px;margin-top:14px}
.sp-cmd button{flex:1;padding:15px;background:#fff}
.sp-cmd button:first-child{background:#AEF20A}
.sp-vue,.sp-ligne i{background-color:#2b2e31;background-size:cover,contain,cover;background-repeat:no-repeat;background-position:center}
.sp .sp-credit,.sp-credit a{font-size:.72rem;color:#6E736B}
.sp select{font:inherit;border:0;border-radius:999px;background:#F1F3ED;color:#151715;padding:10px;min-width:0;flex:1}
.sp input{width:100%;box-sizing:border-box}
.sp-filtres{display:flex;gap:6px;margin:8px 0}
.sp .sp-img{display:block;flex:none;width:48px;height:48px;border-radius:12px;background-repeat:no-repeat;background-color:#fff}
.sp button.sp-ligne{width:100%;text-align:left;border-radius:0;background:none}
.sp button.sp-bloc{background:#fff;border-radius:24px;padding:10px 16px;border:0}
.sp .sp-ouvert .sp-img{width:100%;max-width:240px;height:auto;aspect-ratio:1;margin:auto}
.sp-serie{display:flex;align-items:center;gap:12px;margin:8px 0}
.sp-serie label{display:flex;align-items:center;gap:8px;flex:none}
.sp .sp-serie input[type=checkbox]{width:28px;height:28px;accent-color:#151715}
.sp-chrono{text-align:center;position:sticky;top:8px;z-index:5;box-shadow:0 4px 16px #0001}
.sp-temps{font-size:3rem;font-variant-numeric:tabular-nums}
.sp .sp-go.sp-blanc{background:#fff;margin-top:0}
.sp-pese{display:flex;align-items:center;gap:8px;margin-top:10px}
.sp label.sp-pese input{width:100px}
.sp form{flex-direction:column}
.sp form input[name=min]{width:100%}
.sp .sp-sortes{margin-bottom:10px}
.sp .sp-sortes button{background:#F1F3ED}
.sp .sp-sortes button[aria-pressed=true]{background:#DDF79A}
</style>`);
registerModule({
  id: 'sport', titre: 'Sport', parent: 'bienetre', ordre: 5,
  afficher(el) {
    el.innerHTML = '<div class="sp"></div>';
    const boite = el.firstChild;
    boite.onclick = e => { const b = e.target.closest('button'); if (b) clic(el, b); };
    boite.oninput = e => {
      const t = e.target, c = DB.data.enCours;
      if (t.id === 'sp-nom') brouillon.nom = t.value;
      else if (t.id === 'sp-q' || t.id === 'sp-zone' || t.id === 'sp-mat') {
        if (t.id === 'sp-q') cherche = t.value; else if (t.id === 'sp-zone') zone = t.value; else matos = t.value;
        boite.querySelector('.sp-res').innerHTML = resultats();
      }
      else if (t.dataset.k) { c.ex[c.ouvert].series[t.dataset.k].ok = t.checked; DB.enregistrer(); }
      else if (t.dataset.r) { c.ex[c.ouvert].series[t.dataset.r].reps = t.value; DB.enregistrer(); }
    };
    boite.onchange = e => { if (e.target.id === 'sp-cible') { DB.data.reglages.poidsCible = e.target.value; DB.enregistrer(); dessiner(el); } };
    boite.onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements, n = k => Number(f[k]?.value) || 0, kg = Number(DB.data.reglages.poids) || 70;
      const pas = Math.round(n('pas')), sec = Math.round(n('min') * 60), km = n('km');
      const estime = sorte === 'pas' ? pas * 0.04 * kg / 70 : CARDIO[sorte][1] * kg * sec / 3600;
      const x = { id: Date.now(), date: aujourdhui(), nom: sorte === 'autre' ? f.nom.value.trim() : CARDIO[sorte][0], sec, km, pas, kcal: Math.round(f.kcal.value === '' ? estime : n('kcal')) };
      if (sorte === 'pas') DB.data.sport = DB.liste('sport').filter(y => !(y.date === x.date && y.nom === x.nom)); // le total du jour remplace l'ancien
      DB.liste('sport').push(x); DB.enregistrer();
      message('Activité notée'); jour = aujourdhui(); onglet = 'accueil'; dessiner(el);
    };
    clearInterval(horloge);
    horloge = setInterval(() => {
      if (!boite.isConnected) return clearInterval(horloge);
      const t = boite.querySelector('.sp-temps'); if (t && DB.data.enCours) t.textContent = chrono(Date.now() - DB.data.enCours.debut);
    }, 500);
    dessiner(el);
  }
});
}
