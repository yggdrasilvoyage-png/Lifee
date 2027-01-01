/* Pas : comptés par le téléphone (window.Android), gardés dans DB.data.pas = { 'AAAA-MM-JJ': nombre }. */
{
ICONES.pas = '<path d="M8 3c2 0 3 3 3 6s-1 4-3 4-3-1-3-4 1-6 3-6z"/><path d="M16 8c2 0 3 3 3 6s-1 4-3 4-3-1-3-4 1-6 3-6z"/>';
const but = () => Number(DB.data.reglages.objectifPas) || 8000;
const km = n => n * (Number(DB.data.profil?.taille) * 0.414 / 100 || 0.7) / 1000;
const kcal = n => Math.round(km(n) * (Number(DB.data.reglages.poids) || 70) * 0.53);
const nb = n => Math.round(n).toLocaleString('fr-FR');
const dist = n => km(n).toFixed(2).replace('.', ',') + ' km';
const jourIl = k => { const d = new Date(); d.setDate(d.getDate() - k); return ymd(d); };
/* capteur ou saisie à la main dans Sport : on garde le plus grand, sans les additionner */
window.pasDu = j => Math.max(Number(DB.data.pas?.[j]) || 0, DB.liste('sport').filter(x => x.date === j).reduce((s, x) => s + (Number(x.pas) || 0), 0));

function synchroniser() {
  if (!window.Android?.pas) return false;
  let tel; try { tel = JSON.parse(Android.pas()); } catch (e) { return false; }
  const garde = DB.data.pas && !Array.isArray(DB.data.pas) ? DB.data.pas : {};
  let change = false;
  for (const [j, n] of Object.entries(tel)) if (n > (garde[j] || 0)) { garde[j] = n; change = true; }
  if (change) { DB.data.pas = garde; DB.enregistrer(); }
  return change;
}
const jauge = n => `<div class="lv-tube"><i style="width:${Math.min(100, n / but() * 100)}%"></i></div>`;
const resumeJour = () => { const n = pasDu(aujourdhui()); return `<small>👟 Pas aujourd’hui</small><strong>${nb(n)} <span>/ ${nb(but())}</span></strong>${jauge(n)}<small>${dist(n)} · ≈ ${kcal(n)} kcal</small>`; };
const etat = () => !window.Android?.pas ? 'Le comptage automatique fonctionne dans l’application Android.'
  : Android.pasEtat() === 'ok' ? '' : Android.pasEtat() === 'absent' ? 'Ce téléphone n’a pas de capteur de pas.' : '<button class="btn" data-autoriser>Activer le comptage des pas</button>';

let vue = 'jour';
function dessiner(el) {
  let barres = [];
  if (vue === 'annee') {
    const an = new Date().getFullYear();
    barres = [...Array(12)].map((_, m) => {
      const pre = `${an}-${String(m + 1).padStart(2, '0')}-`;
      let t = 0; for (let d = 1; d <= 31; d++) t += pasDu(pre + String(d).padStart(2, '0'));
      return [new Date(an, m, 1).toLocaleDateString('fr-FR', { month: 'long' }), t];
    });
  } else {
    const n = vue === 'mois' ? 30 : 7;
    barres = [...Array(n)].map((_, i) => { const j = jourIl(n - 1 - i); return [new Date(j + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }), pasDu(j)]; });
  }
  const total = vue === 'jour' ? pasDu(aujourdhui()) : barres.reduce((s, b) => s + b[1], 0), max = Math.max(1, ...barres.map(b => b[1]));
  el.innerHTML = `<h1>Pas</h1><p class="date">Comptés avec ton téléphone</p>
    <div class="lv-onglets">${[['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois'], ['annee', 'Année']].map(([id, t]) => `<button data-v="${id}" aria-pressed="${vue === id}">${t}</button>`).join('')}</div>
    <div class="pl-carte pas-gros">${vue === 'jour' ? resumeJour() : `<small>${{ semaine: '7 derniers jours', mois: '30 derniers jours', annee: 'Cette année' }[vue]}</small><strong>${nb(total)} <span>pas</span></strong><small>${dist(total)} · ≈ ${nb(kcal(total))} kcal</small>`}</div>
    ${etat() ? `<div class="pl-carte">${etat()}</div>` : ''}
    <h2>${vue === 'jour' ? '7 derniers jours' : 'Détail'}</h2>
    <div class="pl-carte">${[...barres].reverse().map(([t, n]) => `<div class="pas-ligne"><small>${t}</small><span><i style="width:${n / max * 100}%"></i></span><b>${nb(n)}</b></div>`).join('')}</div>
    <p class="date">Distance et calories sont des estimations, d’après ta taille et ton poids.</p>`;
}
registerModule({
  id: 'pas', titre: 'Pas', parent: 'accueil', ordre: 12,
  afficher(el) {
    const boite = document.createElement('div'); boite.className = 'pas-page'; el.replaceChildren(boite);
    boite.onclick = e => {
      if (e.target.dataset.v) { vue = e.target.dataset.v; dessiner(boite); }
      else if ('autoriser' in e.target.dataset) Android.permissionPas();
    };
    synchroniser(); dessiner(boite);
  }
});

const accueil = modules.find(m => m.id === 'accueil'), origine = accueil.afficher.bind(accueil);
accueil.afficher = el => {
  origine(el); synchroniser();
  el.querySelector('.ac-raccourcis')?.insertAdjacentHTML('afterend', `<a class="pl-carte pas-gros pas-accueil" href="#pas">${resumeJour()}</a>`);
};
/* mise à jour en direct */
let dernier = '';
setInterval(() => {
  if (document.hidden || !window.Android?.pas) return;
  const change = synchroniser(), e = Android.pasEtat();
  if (!change && e === dernier) return;
  dernier = e;
  const a = document.querySelector('.pas-accueil'), p = document.querySelector('.pas-page');
  if (a) a.innerHTML = resumeJour();
  if (p) dessiner(p);
}, 2000);
}
