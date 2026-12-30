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
function stats() {
  const l = DB.liste('sport'), jours = new Set(l.map(x => x.date)), d = new Date();
  if (!jours.has(ymd(d))) d.setDate(d.getDate() - 1);
  let serie = 0; while (jours.has(ymd(d))) { serie++; d.setDate(d.getDate() - 1); }
  const lim = new Date(); lim.setDate(lim.getDate() - 6);
  const sem = l.filter(x => x.date >= ymd(lim));
  return [[serie, 'jours de suite'], [Math.round(sem.reduce((t, x) => t + x.sec, 0) / 60), 'min en 7 jours'], [l.length, 'séances']];
}
function dessiner(el) {
  const s = SEANCES[choix];
  el.querySelector('.sp').innerHTML = `
    <h1>Sport</h1><p>${esc(dateLongue(new Date()))}</p>
    <div class="sp-choix">${SEANCES.map((x, i) => `<button data-s="${i}" aria-pressed="${i === choix}">${x.nom}</button>`).join('')}</div>
    <div class="sp-affiche" ${image(s.ex[0][0])}><strong>${Math.round(total(s) / 60)}</strong><span>min</span><h2>${s.nom}</h2><p>${s.sous}</p></div>
    ${s.ex.map(e => `<div class="sp-ligne"><i ${image(e[0])}></i><span>${e[1]}</span><b>${duree(e[2])}</b></div>`).join('')}
    <button class="sp-go" data-go>Commencer</button>
    <div class="sp-stats">${stats().map(([v, t]) => `<div><b>${v}</b><small>${t}</small></div>`).join('')}</div>
    <h2>Autre activité</h2>
    <form><input name="nom" placeholder="Marche, football…" aria-label="Activité" required><input name="min" type="number" min="1" max="600" placeholder="min" aria-label="Minutes" required><button>Noter</button></form>
    ${DB.liste('sport').slice(-5).reverse().map(x => `<div class="sp-ligne"><span>${esc(x.nom)}<small>${esc(x.date)} · ≈ ${esc(x.kcal)} kcal</small></span><b>${Math.round(x.sec / 60)} min</b><button data-sup="${esc(x.id)}" aria-label="Supprimer">×</button></div>`).join('')}
    <p class="sp-credit">Illustrations : <a href="https://github.com/bryllim/workout-guide">Workout Guide</a> (Bryl Lim), d’après Everkinetic, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>`;
}
function lancer(el) {
  const s = SEANCES[choix], p = document.createElement('div');
  let i = 0, reste = s.ex[0][2] * 1000, avant = Date.now(), pause = false, fait = 0;
  p.className = 'sp-jeu'; document.body.appendChild(p);
  const fermer = () => { clearInterval(horloge); p.remove(); window.removeEventListener('hashchange', fermer); };
  const finir = () => { fermer(); if (fait >= 10000) { noter(s.nom, Math.round(fait / 1000), s.met); message('Séance enregistrée'); } if (el.isConnected) dessiner(el); };
  const montrer = () => {
    const e = s.ex[i];
    p.innerHTML = `<div class="sp-barres">${s.ex.map((_, k) => `<i><u style="width:${k < i ? 100 : 0}%"></u></i>`).join('')}</div>
      <button class="sp-x" data-a="fin" aria-label="Arrêter la séance">×</button>
      <div class="sp-vue" ${image(e[0])}></div><strong class="sp-n"></strong><h2>${e[1]}</h2><p>${e[3]}</p>
      <div class="sp-cmd"><button data-a="pause">${pause ? 'Reprendre' : 'Pause'}</button><button data-a="passer">Passer</button></div>`;
    tic();
  };
  const suivant = () => { if (++i >= s.ex.length) return finir(); reste = s.ex[i][2] * 1000; navigator.vibrate?.(200); montrer(); };
  const tic = () => {
    const t = Date.now(), pas = pause ? 0 : Math.min(t - avant, reste); avant = t; reste -= pas; fait += pas;
    if (reste <= 0) return suivant();
    p.querySelector('.sp-n').textContent = Math.ceil(reste / 1000);
    p.querySelectorAll('.sp-barres u')[i].style.width = 100 - reste / s.ex[i][2] / 10 + '%';
  };
  p.onclick = ev => {
    const a = ev.target.dataset.a;
    if (a === 'fin') finir();
    else if (a === 'passer') { tic(); if (p.isConnected && i < s.ex.length) suivant(); }
    else if (a === 'pause') { tic(); pause = !pause; ev.target.textContent = pause ? 'Reprendre' : 'Pause'; }
  };
  window.addEventListener('hashchange', fermer);
  montrer(); horloge = setInterval(tic, 200);
}
document.head.insertAdjacentHTML('beforeend', `<style>
body:has(.sp){background:#151618;color:#f4f5ef}
body:has(.sp) .retour,.sp p,.sp small{color:#a9ada4}
.sp small{display:block}
.sp button,.sp-jeu button,.sp input{font:inherit;font-weight:700;border:0;border-radius:999px;cursor:pointer}
.sp button{background:#26282b;color:#fff;padding:10px 16px}
.sp-choix{display:flex;gap:8px;overflow-x:auto;margin:14px 0}
.sp .sp-choix button{white-space:nowrap}
.sp .sp-choix button[aria-pressed=true],.sp .sp-go,.sp form button{background:#D4E157;color:#151618}
.sp-affiche{border-radius:28px;padding:20px;min-height:320px;background-size:cover;background-position:center;display:flex;flex-direction:column;margin-bottom:12px}
.sp-affiche strong{font-size:7rem;line-height:.9;font-weight:900}
.sp-affiche span{color:#D4E157;font-weight:800}
.sp-affiche h2{margin-top:auto;font-size:1.7rem}
.sp .sp-affiche p{color:#dde0d6}
.sp-ligne{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #2c2e31}
.sp-ligne i{width:40px;height:40px;border-radius:12px;background-size:cover}
.sp-ligne span{flex:1;min-width:0}
.sp-ligne b{color:#D4E157}
.sp .sp-go{width:100%;padding:16px;margin:16px 0}
.sp-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sp-stats div{background:#222427;border-radius:18px;padding:12px}
.sp-stats b{font-size:1.6rem}
.sp form{display:flex;gap:6px;margin-bottom:8px}
.sp input{background:#26282b;color:#fff;padding:10px 14px;min-width:0}
.sp input[name=min]{width:80px;flex:none}
.sp-jeu{position:fixed;inset:0;z-index:20;background:#151618;color:#fff;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top,0px)) 20px calc(20px + env(safe-area-inset-bottom,0px));max-width:560px;margin:auto;overflow-y:auto}
.sp-barres{display:flex;gap:6px}
.sp-barres i{flex:1;height:4px;background:#3a3d40;border-radius:4px;overflow:hidden}
.sp-barres u{display:block;height:100%;background:#D4E157}
.sp-jeu .sp-x{align-self:flex-end;background:none;color:#fff;font-size:2rem}
.sp-vue{flex:1;min-height:160px;border-radius:28px;background-size:cover;background-position:center}
.sp-n{font-size:9rem;line-height:1;font-weight:900;color:#D4E157;margin-top:-50px;padding-left:8px}
.sp-jeu p{color:#c4c8be;min-height:3em}
.sp-cmd{display:flex;gap:10px;margin-top:14px}
.sp-cmd button{flex:1;padding:15px;background:#26282b;color:#fff}
.sp-cmd button:first-child{background:#f4f5ef;color:#151618}
.sp-affiche,.sp-vue,.sp-ligne i{background-size:cover,contain,cover;background-repeat:no-repeat;background-position:center}
.sp .sp-credit,.sp-credit a{font-size:.72rem;color:#a9ada4;margin-top:16px}
</style>`);
registerModule({
  id: 'sport', titre: 'Sport', parent: 'bienetre', ordre: 5,
  afficher(el) {
    el.innerHTML = '<div class="sp"></div>';
    const boite = el.firstChild;
    boite.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { choix = +b.dataset.s; dessiner(el); }
      else if ('go' in b.dataset) lancer(el);
      else if (b.dataset.sup && confirm('Supprimer cette séance ?')) { DB.data.sport = DB.liste('sport').filter(x => String(x.id) !== b.dataset.sup); DB.enregistrer(); dessiner(el); }
    };
    boite.onsubmit = e => {
      e.preventDefault();
      const f = e.target.elements;
      noter(f.nom.value.trim(), Math.round(f.min.value * 60), 3.5); message('Activité notée'); dessiner(el);
    };
    dessiner(el);
  }
});
}
