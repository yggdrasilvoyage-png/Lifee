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
    <div class="sp-cartes">${carte('👟', (window.pasDu ? pasDu(jour) : somme(l, 'pas')).toLocaleString('fr-FR'), 'pas')}${carte('🔥', somme(l, 'kcal'), 'kcal brûlées')}${carte('⏱️', hm(somme(l, 'sec')), 'de sport')}</div>
    <section class="sp-bloc">
      <div class="sp-tete"><h2>Durée par jour</h2><strong>${hm(secs.reduce((a, b) => a + b, 0))}</strong></div>
      <div class="sp-graph">${sem.map((j, i) => `<button data-j="${j}" aria-pressed="${j === jour}" aria-label="${court(j)} : ${hm(secs[i])}"><em>${secs[i] ? Math.round(secs[i] / 60) : ''}</em><span><u style="height:${secs[i] / max * 100}%"></u></span><small>${court(j)}</small></button>`).join('')}</div>
    </section>
    ${poids()}
    ${l.length ? `<section class="sp-bloc"><h2>Activités</h2>${lignes(l)}</section>` : '<p>Aucune activité ce jour-là.</p>'}`;
}
const ZONES = { upper_legs: 'Cuisses et fessiers', back: 'Dos', core: 'Abdos', shoulders: 'Épaules', upper_arms: 'Bras', chest: 'Pectoraux', full_body: 'Corps entier', lower_legs: 'Mollets', lower_arms: 'Avant-bras' };
const MATOS = { aucun: 'Sans matériel', dumbbell: 'Haltères', barbell: 'Barre', kettlebell: 'Kettlebell', cable: 'Poulie', resistance_band: 'Élastique', pull_up_bar: 'Barre de traction', autre: 'Autre matériel' };
let brouillon = null, zone = '', matos = '', cherche = '';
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
const options = (o, v, tout) => `<option value="">${tout}</option>` + Object.entries(o).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('');
const toutes = () => [...DB.liste('seances'), ...SEANCES.map((s, i) => ({ id: 'base' + i, nom: s.nom, sous: s.sous, ex: s.ex.map(e => e[0]), base: true })).filter(s => !DB.liste('seancesMasquees').includes(s.id))];
/* ---------- Historique : ce qui a été fait la dernière fois ---------- */
function derniere(id) {
  const h = DB.liste('sport');
  for (let i = h.length - 1; i >= 0; i--) {
    const x = (h[i].detail || []).find(e => e.id === id);
    const s = x ? x.series.filter(v => v.ok || v.reps || v.kg) : [];
    if (s.length) return s;
  }
  return null;
}
const perf = v => !v || !(v.kg || v.reps) ? '–' : v.kg ? `${v.kg} kg${v.reps ? ' × ' + v.reps : ''}` : `${v.reps} rép.`;
const derniereFois = s => DB.liste('sport').filter(x => x.detail && x.nom === s.nom).at(-1);
const ilYA = j => { const n = Math.round((date(aujourdhui()) - date(j)) / 86400000); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : `il y a ${n} jours`; };
const minutes = s => { const d = derniereFois(s); return d && d.sec >= 300 ? Math.round(d.sec / 60) : s.ex.length * 6; };
const muscles = s => s.sous && s.base ? s.sous.replace(/\.$/, '') : [...new Set(s.ex.filter(id => id in rang).map(id => ZONES[EXOS[rang[id]][2]]).filter(Boolean))].slice(0, 2).join(', ');
const nb = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/* ---------- Accueil de l'onglet Séance ---------- */
const CARDIO = { course: ['Course à pied', 9, '🏃', 'Course'], velo: ['Vélo', 7, '🚴', 'Vélo'], pas: ['Pas du jour', 0, '👟', 'Pas'], autre: ['Autre', 4, '➕', 'Autre'] };
let sorte = null;
function cardio() {
  const champ = (nom, texte, plus = '') => `<input name="${nom}" type="number" min="0" inputmode="decimal" placeholder="${texte}" aria-label="${texte}" ${plus}>`;
  return `<h2>Cardio</h2>
    <div class="sx-cardio">${Object.entries(CARDIO).map(([k, c]) => `<button class="sx-tuile" data-sorte="${k}" aria-pressed="${k === sorte}"><em aria-hidden="true">${c[2]}</em>${c[3]}</button>`).join('')}</div>
    ${sorte ? `<section class="sp-bloc"><form>${sorte === 'autre' ? '<input name="nom" placeholder="Activité (football, natation…)" aria-label="Activité" required>' : ''}
      ${sorte === 'pas' ? champ('pas', 'Nombre de pas', 'required step="1"') : champ('min', 'Durée en minutes', 'required min="1" max="600"') + champ('km', 'Distance en km (facultatif)', 'step="0.01"')}
      ${champ('kcal', 'Calories (vide = estimation)', 'step="1"')}<button class="sx-go">Noter</button></form></section>` : ''}`;
}
const carteSeance = s => `<div class="sx-ligne"><button class="sx-ouvre" data-voir="${s.id}">${photo(s.ex[0])}<span><b>${esc(s.nom)}</b><small>${nb(s.ex.length, 'exercice')}${muscles(s) ? ' · ' + esc(muscles(s)) : ''}</small></span></button><button class="sx-rond" data-lancer="${s.id}" aria-label="Commencer ${esc(s.nom)}">▶</button></div>`;
function liste() {
  const l = toutes(), fait = DB.liste('sport').filter(x => x.detail).reverse();
  const recente = fait.map(h => l.find(s => s.nom === h.nom)).find(Boolean), s = recente || l[0];
  const quand = recente ? ilYA(derniereFois(recente).date) : '';
  return `${s ? `<section class="sx-hero"><em>${recente ? 'REPRENDRE LA DERNIÈRE' : 'PRÊT À COMMENCER'}</em><button class="sx-titre" data-voir="${s.id}">${esc(s.nom)}</button>
      <p>${nb(s.ex.length, 'exercice')} · environ ${minutes(s)} min${quand ? ' · ' + quand : ''}</p><button class="sx-go" data-lancer="${s.id}">▶ Commencer</button></section>` : ''}
    <div class="sx-tete"><h2>Mes séances</h2><button class="sx-lien" data-creer>+ Nouvelle</button></div>
    ${l.map(carteSeance).join('') || '<p>Aucune séance. Crée la première.</p>'}
    ${DB.liste('seancesMasquees').length ? '<button class="sx-lien" data-remettre>Remettre les séances de départ</button>' : ''}
    ${cardio()}`;
}

/* ---------- Détail d'une séance ---------- */
function detail(s) {
  return `<div class="sx-stats">${[[s.ex.length, 'exercice'], [s.ex.length * 3, 'série'], [minutes(s), 'minute']].map(([n, m]) => `<div><b>${n}</b>${m}${n > 1 ? 's' : ''}</div>`).join('')}</div>
    ${s.ex.map(id => { const d = derniere(id); return `<div class="sx-ligne">${photo(id)}<span><b>${esc(nomEx(id))}</b><small>${d ? 'Dernier : ' + esc(perf(d.at(-1))) : 'Jamais fait'}</small></span></div>`; }).join('')}
    <div class="sx-actions"><button class="sx-lien" data-modif="${s.id}">Modifier</button><button class="sx-lien" data-copie="${s.id}">Dupliquer</button><button class="sx-lien" data-jeter="${s.id}">Supprimer</button></div>
    <div class="sx-pied"><button class="sx-go" data-lancer="${s.id}">▶ Commencer la séance</button></div>`;
}

/* ---------- Créer ou modifier ---------- */
function resultats() {
  const q = cherche.toLowerCase();
  const l = zone === '*' ? brouillon.ex.map(id => [id, nomEx(id)])
    : EXOS.filter(e => (!zone || e[2] === zone) && (!matos || (matos === 'aucun' ? !e[3] : matos === 'autre' ? e[3] && !(e[3] in MATOS) : e[3] === matos)) && e[1].toLowerCase().includes(q));
  return `<small>${nb(l.length, 'exercice')}</small><div class="sx-grille">${l.slice(0, 40).map(e => `<button class="sx-ex" data-add="${e[0]}" aria-pressed="${brouillon.ex.includes(e[0])}">${photo(e[0])}<s aria-hidden="true">${brouillon.ex.includes(e[0]) ? '✓' : '+'}</s><span>${esc(e[1])}</span></button>`).join('')}</div>${l.length > 40 ? '<p>Précise ta recherche pour voir les autres.</p>' : ''}`;
}
const choisis = () => nb(brouillon.ex.length, 'exercice') + (brouillon.ex.length > 1 ? ' choisis' : ' choisi');
function creation() {
  return `<button class="sx-lien" data-retour>← Annuler</button><h1>${brouillon.id || brouillon.remplace ? 'Modifier la séance' : 'Nouvelle séance'}</h1>
    <input id="sp-nom" class="sx-champ" value="${esc(brouillon.nom)}" placeholder="Nom de la séance" aria-label="Nom de la séance">
    <input id="sp-q" class="sx-champ" value="${esc(cherche)}" placeholder="🔍 Chercher (en anglais : squat, curl…)" aria-label="Chercher un exercice">
    <div class="sx-puces">${[['', 'Tous'], ['*', 'Choisis'], ...Object.entries(ZONES)].map(([k, t]) => `<button class="sx-puce" data-zone="${k}" aria-pressed="${k === zone}">${t}</button>`).join('')}</div>
    <select id="sp-mat" aria-label="Matériel">${options(MATOS, matos, 'Tout matériel')}</select>
    <div class="sp-res">${resultats()}</div>
    <p class="sp-credit"><a href="https://repdb.co">Exercise data by RepDB (repdb.co)</a></p>
    <div class="sx-barre"><b class="sx-compte">${choisis()}</b><button class="sx-go" data-garder>Enregistrer</button></div>`;
}

/* ---------- Pendant la séance ---------- */
let aide = true;
function conseils(id) {
  const base = SEANCES.flatMap(s => s.ex).find(e => e[0] === id);
  const t = base ? [base[3], 'Mouvement contrôlé, sans à-coups.', 'Respire régulièrement et arrête en cas de douleur.']
    : (CONSEILS.find(c => c[0].test(nomEx(id)))?.slice(1) || CONSEIL_DEFAUT);
  return `<div class="sx-aide"><button data-aide aria-expanded="${aide}">💡 Conseils ${aide ? '▴' : '▾'}</button>${aide ? `<ul>${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
}
/* Temps passé sur chaque exercice : celui des exercices sautés est retiré de la séance */
function pointer(c) { const t = Date.now(), x = c.ex[c.ouvert]; if (x) x.ms = (x.ms || 0) + t - (c.depuis || c.debut); c.depuis = t; }
const actif = c => Date.now() - c.debut - c.ex.reduce((t, x, i) => t + (x.saute ? (x.ms || 0) + (i === c.ouvert ? Date.now() - (c.depuis || c.debut) : 0) : 0), 0);
const serie = () => ({ ok: false, reps: '', kg: '' });
function enCours(c) {
  if (!c.ex[c.ouvert]) c.ouvert = Math.max(0, c.ex.findIndex(x => !x.fini));
  const x = c.ex[c.ouvert], avant = derniere(x.id) || [], reste = c.ex.some((e, i) => i !== c.ouvert && !e.fini);
  const champ = (k, cle, v, nom) => `<input type="number" min="0" step="${cle === 'kg' ? '0.5' : '1'}" inputmode="decimal" data-${cle === 'kg' ? 'w' : 'r'}="${k}" value="${esc(v || '')}" placeholder="${esc(avant[k]?.[cle] || '–')}" aria-label="${nom}, série ${k + 1}">`;
  return `<div class="sx-plein">
    <div class="sx-haut"><button data-annuler>✕ Quitter</button><strong class="sp-temps">${chrono(actif(c))}</strong><button data-stop>Terminer</button></div>
    <div class="sx-barres">${c.ex.map((e, i) => `<button data-ouvrir="${i}" class="${e.saute ? 'saute' : e.fini ? 'fait' : ''}" aria-pressed="${i === c.ouvert}" aria-label="Exercice ${i + 1}"></button>`).join('')}</div>
    <div class="sx-photo">${photo(x.id)}</div>
    <em>EXERCICE ${c.ouvert + 1} SUR ${c.ex.length}</em><h2>${esc(nomEx(x.id))}</h2>
    ${conseils(x.id)}
    ${x.saute ? '<div class="sx-saute"><p>Exercice sauté : il ne compte ni en calories ni en temps.</p><button data-reprendre>Reprendre cet exercice</button></div>' : `<div class="sx-serie sx-noms"><span>Série</span><span>Dernière fois</span><span>kg</span><span>Rép.</span><span></span></div>
    ${x.series.map((v, k) => `<div class="sx-serie"><span>${k + 1}</span><span>${esc(perf(avant[k]))}</span>${champ(k, 'kg', v.kg, 'Poids en kg')}${champ(k, 'reps', v.reps, 'Répétitions')}<button data-ok="${k}" aria-pressed="${!!v.ok}" aria-label="Série ${k + 1} faite">✓</button></div>`).join('')}
    <div class="sx-actions"><button data-plus>+ une série</button>${x.series.length > 1 ? '<button data-moins>− une série</button>' : ''}</div>`}
    <div class="sx-repos" ${c.repos > Date.now() ? '' : 'hidden'}><span>Repos <b>${chrono(Math.max(0, (c.repos || 0) - Date.now()))}</b></span><span><button data-plus15>+15 s</button><button data-passer>Passer</button></span></div>
    <button class="sx-go sx-suite" ${reste ? 'data-fini' : 'data-stop'}>${reste ? 'Exercice suivant →' : 'Terminer la séance'}</button>
    ${x.saute ? '' : '<button class="sx-sauter" data-sauter>Passer cet exercice ⏭</button>'}</div>`;
}

let voir = null;
function dessiner(el) {
  const c = DB.data.enCours, s = voir && toutes().find(x => x.id === voir);
  const vue = onglet !== 'seance' ? 'accueil' : c ? 'encours' : brouillon ? 'creation' : s ? 'detail' : 'liste';
  // une bannière par onglet (style.css) ; la création n'en a pas
  el.dataset.page = vue === 'accueil' ? 'sport' : vue === 'creation' ? 'creation' : 'seance';
  el.dataset.vue = vue;
  const onglets = `<div class="sp-onglets">${[['accueil', 'Accueil'], ['seance', 'Séance']].map(([k, t]) => `<button data-o="${k}" aria-pressed="${k === onglet}">${t}</button>`).join('')}</div>`;
  el.querySelector('.sp').innerHTML = vue === 'creation' ? creation()
    : vue === 'detail' ? `<button class="sx-lien sx-retour" data-liste>← Mes séances</button><h1>${esc(s.nom)}</h1>${detail(s)}`
    : `<h1>Sport</h1>${onglets}${vue === 'accueil' ? accueil() : vue === 'encours' ? liste() + enCours(c) : liste()}`;
}
function clic(el, b) {
  const d = b.dataset, c = DB.data.enCours, garde = () => DB.enregistrer();
  let haut = false;
  if (d.sorte) sorte = sorte === d.sorte ? null : d.sorte;
  else if (d.o) { onglet = d.o; voir = null; if (onglet === 'accueil') jour = aujourdhui(); }
  else if (d.j) jour = d.j;
  else if (d.sem) jour = plus(jour, +d.sem);
  else if ('creer' in d) { brouillon = { nom: '', ex: [] }; zone = matos = cherche = ''; haut = true; }
  else if (d.voir) { voir = d.voir; haut = true; }
  else if ('liste' in d) { voir = null; haut = true; }
  else if ('retour' in d) { brouillon = null; haut = true; }
  else if (d.add) { // on ne redessine que la grille, pour garder la position
    const i = brouillon.ex.indexOf(d.add); if (i < 0) brouillon.ex.push(d.add); else brouillon.ex.splice(i, 1);
    b.setAttribute('aria-pressed', i < 0); b.querySelector('s').textContent = i < 0 ? '✓' : '+';
    el.querySelector('.sx-compte').textContent = choisis();
    return;
  }
  else if ('zone' in d) {
    zone = d.zone;
    el.querySelectorAll('[data-zone]').forEach(p => p.setAttribute('aria-pressed', p === b));
    el.querySelector('.sp-res').innerHTML = resultats();
    return;
  }
  else if ('garder' in d) {
    if (!brouillon.ex.length) return message('Ajoute au moins un exercice');
    const s = { id: brouillon.id || String(Date.now()), nom: brouillon.nom.trim() || 'Ma séance', ex: brouillon.ex }, l = DB.liste('seances'), i = l.findIndex(x => x.id === s.id);
    if (i < 0) l.unshift(s); else l[i] = s;
    if (brouillon.remplace) DB.liste('seancesMasquees').push(brouillon.remplace); // la séance modifiée remplace celle de départ
    brouillon = null; voir = s.id; haut = true; garde();
  }
  else if (d.modif) { const s = toutes().find(x => x.id === d.modif); brouillon = { id: s.base ? null : s.id, remplace: s.base ? s.id : null, nom: s.nom, ex: [...s.ex] }; zone = matos = cherche = ''; haut = true; }
  else if (d.copie) { const s = toutes().find(x => x.id === d.copie), n = { id: String(Date.now()), nom: s.nom + ' (copie)', ex: [...s.ex] }; DB.liste('seances').unshift(n); voir = n.id; haut = true; garde(); message('Séance dupliquée'); }
  else if (d.jeter) { if (!confirm('Supprimer cette séance ?')) return; if (d.jeter.startsWith('base')) DB.liste('seancesMasquees').push(d.jeter); else DB.data.seances = DB.liste('seances').filter(x => x.id !== d.jeter); voir = null; haut = true; garde(); }
  else if ('remettre' in d) { DB.data.seancesMasquees = []; garde(); }
  else if (d.lancer) { const s = toutes().find(x => x.id === d.lancer); DB.data.enCours = { nom: s.nom, debut: Date.now(), ouvert: 0, ex: s.ex.map(id => ({ id, fini: false, series: (derniere(id) || [1, 2, 3]).map(serie) })) }; voir = null; haut = true; garde(); }
  else if (d.ouvrir) { pointer(c); c.ouvert = +d.ouvrir; haut = true; garde(); }
  else if ('aide' in d) aide = !aide;
  else if ('sauter' in d) {
    const x = c.ex[c.ouvert];
    if (x.series.some(v => v.ok) && !confirm('Passer cet exercice ? Les séries cochées ne seront pas comptées.')) return;
    pointer(c); x.saute = x.fini = true; delete c.repos;
    const n = c.ex.findIndex(e => !e.fini); if (n >= 0) c.ouvert = n;
    haut = true; garde(); message('Exercice sauté');
  }
  else if ('reprendre' in d) { pointer(c); const x = c.ex[c.ouvert]; x.saute = x.fini = false; garde(); }
  else if (d.ok) { // série faite : on reprend les valeurs de la dernière fois si rien n'est saisi, puis repos
    const x = c.ex[c.ouvert], v = x.series[d.ok], avant = derniere(x.id)?.[d.ok];
    v.ok = !v.ok;
    if (v.ok) { v.kg = v.kg || avant?.kg || ''; v.reps = v.reps || avant?.reps || ''; c.repos = Date.now() + 60000; } else delete c.repos;
    garde();
  }
  else if ('plus15' in d) { c.repos = Math.max(Date.now(), c.repos || 0) + 15000; garde(); }
  else if ('passer' in d) { delete c.repos; garde(); }
  else if ('plus' in d) { c.ex[c.ouvert].series.push(serie()); garde(); }
  else if ('moins' in d) { c.ex[c.ouvert].series.pop(); garde(); }
  else if ('fini' in d) { pointer(c); c.ex[c.ouvert].fini = true; c.ouvert = c.ex.findIndex(x => !x.fini); delete c.repos; haut = true; garde(); }
  else if ('annuler' in d) { if (!confirm('Quitter sans enregistrer la séance ?')) return; delete DB.data.enCours; haut = true; garde(); }
  else if ('stop' in d) {
    pointer(c);
    const gardes = c.ex.filter(x => !x.saute);
    if (!gardes.length) { if (!confirm('Tous les exercices sont sautés : fermer la séance sans l’enregistrer ?')) return; delete DB.data.enCours; }
    else {
      if (!confirm('Terminer et enregistrer la séance ?')) return;
      // calories : on ne retient que les exercices travaillés (ou celui en cours)
      const faits = gardes.filter(x => x.fini || x === c.ex[c.ouvert] || x.series.some(v => v.ok || v.reps || v.kg)), base = faits.length ? faits : gardes;
      const sec = Math.round(actif(c) / 1000), met = base.reduce((t, x) => t + (x.id in rang ? EXOS[rang[x.id]][4] : 3.5), 0) / base.length;
      noter(c.nom, sec, met); DB.liste('sport').at(-1).detail = gardes; delete DB.data.enCours; message('Séance enregistrée');
    }
    garde(); onglet = 'accueil'; jour = aujourdhui(); haut = true;
  }
  else if ('peser' in d) {
    const kg = Number(el.querySelector('#sp-kg').value);
    if (!(kg >= 20 && kg <= 400)) return message('Entre un poids valide');
    DB.data.poids = DB.liste('poids').filter(x => x.date !== aujourdhui()); DB.data.poids.push({ date: aujourdhui(), kg }); DB.data.reglages.poids = String(kg); garde();
  }
  else if (d.sup) { if (!confirm('Supprimer cette séance ?')) return; DB.data.sport = DB.liste('sport').filter(x => String(x.id) !== d.sup); garde(); }
  else return;
  const defile = el.querySelector('.sx-plein')?.scrollTop || 0;
  dessiner(el);
  const plein = el.querySelector('.sx-plein');
  if (plein) plein.scrollTop = haut ? 0 : defile;
  if (haut) window.scrollTo(0, 0);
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
/* Séance : cartes, création et écran d'entraînement */
body{--sx-carte:#fff;--sx-fond:#F1F3ED;--sx-texte:#151715;--sx-doux:#6E736B}
html[data-theme="sombre"] body{--sx-carte:#1d202b;--sx-fond:#0B0D17;--sx-texte:#fff;--sx-doux:#9CA2B2}
html body #vue .sp button[class^=sx-]{color:var(--sx-texte)}
html body #vue .sp button.sx-go{background:#AEF20A;color:#151715;width:100%;padding:16px;font-weight:800}
html body #vue .sp button.sx-lien{background:none;color:var(--sx-doux);padding:8px 4px}
html body #vue .sp button.sx-rond{background:#AEF20A;color:#151715;width:44px;height:44px;padding:0;flex:none;border-radius:50%}
.sx-tete{display:flex;justify-content:space-between;align-items:center;margin-top:8px}
.sx-ligne{display:flex;align-items:center;gap:12px;background:var(--sx-carte);border-radius:22px;padding:10px;margin-bottom:10px}
.sx-ligne span{flex:1;min-width:0}
.sx-ligne b{display:block}
.sp .sx-ligne small{font-weight:500}
html[data-theme="sombre"] body #vue .sp button.sx-puce[aria-pressed=true]{background:#AEF20A;color:#151715}
html body #vue .sp button.sx-ouvre{display:flex;align-items:center;gap:12px;flex:1;min-width:0;background:none;padding:0;text-align:left;border-radius:14px}
.sp .sx-ligne .sp-img{width:58px;height:58px;border-radius:16px}
.sx-hero{background:#151715;color:#fff;border-radius:24px;padding:16px;margin:12px 0}
.sx-hero em{color:#AEF20A;font-style:normal;font-weight:800;font-size:.75rem;letter-spacing:.06em}
.sp .sx-hero p{color:#A9AEA6;margin:2px 0 14px}
html body #vue .sp button.sx-titre{display:block;background:none;color:#fff;padding:6px 0 0;font-size:1.45rem;text-align:left;border-radius:0}
.sx-cardio{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
html body #vue .sp button.sx-tuile{background:var(--sx-carte);border-radius:20px;padding:12px 4px}
html body #vue .sp button.sx-tuile[aria-pressed=true]{background:#DDF79A;color:#151715}
.sx-tuile em{display:block;font-style:normal;font-size:1.5rem}
.sx-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.sx-stats div{background:var(--sx-carte);border-radius:20px;padding:14px 4px;text-align:center;font-weight:700;font-size:.85rem}
.sx-stats b{display:block;font-size:1.5rem}
.sx-actions{display:flex;justify-content:center;gap:14px;margin-top:8px}
.sx-pied,.sx-barre{position:fixed;z-index:6;left:18px;right:18px;bottom:calc(16px + env(safe-area-inset-bottom,0px));max-width:524px;margin:auto}
.sx-barre{display:flex;justify-content:space-between;align-items:center;background:#151715;color:#fff;border-radius:28px;padding:10px 10px 10px 20px}
html body #vue .sp .sx-barre button.sx-go{width:auto;padding:13px 20px}
body:has(#vue[data-vue="detail"] .sp) nav,body:has(#vue[data-vue="creation"] .sp) nav,body:has(.sx-plein) nav{display:none}
body:has(#vue[data-vue="detail"] .sp) #vue,body:has(#vue[data-vue="creation"] .sp) #vue{padding-bottom:110px}
#vue[data-page="seance"][data-vue="detail"]>.retour,#vue[data-vue="creation"]>.retour{display:none}
#vue[data-page="seance"][data-vue="detail"] .sp button.sx-retour{color:#fff;text-shadow:0 1px 6px #000c}
#vue[data-vue="detail"] .sp h1{margin-top:24px;margin-bottom:56px}
html body #vue .sp input.sx-champ{background:var(--sx-carte);padding:15px 20px;margin-bottom:8px;color:var(--sx-texte)}
html body #vue .sp select{background:var(--sx-carte);width:100%;margin-bottom:10px}
.sx-puces{display:flex;gap:7px;overflow-x:auto;margin:4px 0 10px;scrollbar-width:none}
html body #vue .sp button.sx-puce{background:var(--sx-carte);white-space:nowrap;padding:9px 14px}
html body #vue .sp button.sx-puce[aria-pressed=true]{background:#151715;color:#fff}
.sx-grille{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
html body #vue .sp button.sx-ex{position:relative;display:block;min-width:0;background:var(--sx-carte);border-radius:22px;padding:8px;text-align:left;font-size:.85rem;border:3px solid transparent}
html body #vue .sp button.sx-ex[aria-pressed=true]{border-color:#AEF20A}
.sp .sx-ex .sp-img{width:100%;height:auto;aspect-ratio:1;margin-bottom:8px}
.sx-ex s{position:absolute;right:14px;top:14px;width:32px;height:32px;border-radius:50%;background:#fff;color:#151715;display:grid;place-items:center;text-decoration:none;font-size:1.2rem;box-shadow:0 2px 8px #0003}
.sx-ex[aria-pressed=true] s{background:#AEF20A}
.sx-plein{position:fixed;inset:0;z-index:30;overflow-y:auto;background:#151715;color:#fff;padding:calc(16px + env(safe-area-inset-top,0px)) max(18px,calc(50% - 270px)) calc(20px + env(safe-area-inset-bottom,0px))}
html body #vue .sp .sx-plein button{background:none;color:#9CA29A}
.sx-haut{display:flex;justify-content:space-between;align-items:center}
.sx-haut strong{font-size:1.4rem;font-variant-numeric:tabular-nums}
.sx-barres{display:flex;gap:6px;margin:8px 0}
html body #vue .sp .sx-plein .sx-barres button{flex:1;height:7px;padding:0;background:#3a3d39}
html body #vue .sp .sx-plein .sx-barres button.fait{background:#AEF20A}
html body #vue .sp .sx-plein .sx-barres button[aria-pressed=true]{background:#fff}
.sp .sx-photo .sp-img{width:min(100%,34vh);height:auto;aspect-ratio:1;margin:auto;border-radius:24px}
.sx-plein>em{display:block;color:#AEF20A;font-style:normal;font-weight:800;font-size:.8rem;margin-top:14px}
.sp .sx-plein h2{color:#fff;margin:2px 0 6px;font-size:1.4rem}
.sx-serie{display:grid;grid-template-columns:28px 1fr 68px 68px 42px;gap:8px;align-items:center;text-align:center;margin-top:8px;color:#9CA29A;font-size:.85rem}
.sx-noms{font-size:.72rem}
html body #vue .sp .sx-serie input{background:#262926;color:#fff;border-radius:12px;padding:11px 2px;text-align:center;width:100%}
html body #vue .sp .sx-serie button{background:#262926;border-radius:12px;padding:11px 0}
html body #vue .sp .sx-serie button[aria-pressed=true]{background:#AEF20A;color:#151715}
.sx-repos{display:flex;justify-content:space-between;align-items:center;background:#262926;border-radius:20px;padding:10px 16px;margin-top:12px}
.sx-repos[hidden]{display:none}
.sx-repos b{font-size:1.4rem;margin-left:6px;font-variant-numeric:tabular-nums}
html body #vue .sp .sx-plein button.sx-suite{background:#AEF20A;color:#151715;margin-top:16px}
.sx-aide{background:#262926;border-radius:18px;padding:4px 14px;margin-bottom:6px}
html body #vue .sp .sx-plein .sx-aide button{color:#AEF20A;padding:8px 0;width:100%;text-align:left}
.sx-aide ul{margin:0 0 10px;padding-left:18px;color:#D5D9D1;font-size:.9rem;line-height:1.4}
.sx-aide li{margin-bottom:4px}
.sx-saute{background:#262926;border-radius:18px;padding:14px;text-align:center}
.sp .sx-saute p{color:#D5D9D1;margin:0 0 8px}
html body #vue .sp .sx-plein .sx-saute button{background:#3a3d39;color:#fff}
html body #vue .sp .sx-plein .sx-barres button.saute{background:#E8A13A}
html body #vue .sp .sx-plein .sx-barres button.saute[aria-pressed=true]{box-shadow:0 0 0 2px #fff}
html body #vue .sp .sx-plein button.sx-sauter{display:block;width:100%;margin-top:8px;padding:12px}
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
      else if (t.id === 'sp-q' || t.id === 'sp-mat') {
        if (t.id === 'sp-q') { cherche = t.value; if (zone === '*') zone = ''; } else matos = t.value;
        boite.querySelector('.sp-res').innerHTML = resultats();
      }
      else if (t.dataset.w) { c.ex[c.ouvert].series[t.dataset.w].kg = t.value; DB.enregistrer(); }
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
      const c = DB.data.enCours, t = boite.querySelector('.sp-temps');
      if (!t || !c) return;
      t.textContent = chrono(actif(c));
      const r = boite.querySelector('.sx-repos');
      if (c.repos) {
        const reste = c.repos - Date.now();
        r.hidden = reste <= 0; r.querySelector('b').textContent = chrono(Math.max(0, reste));
        if (reste <= 0) { delete c.repos; DB.enregistrer(); navigator.vibrate?.(300); }
      }
    }, 500);
    dessiner(el);
  }
});
}
