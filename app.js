/* ===== NOYAU : base de données, navigation, sauvegarde, accueil, réglages ===== */

const CLE = 'vie2027';

/* --- Base de données (stockée uniquement dans le téléphone) ---
   DB.liste('depenses') renvoie un tableau (créé s'il n'existe pas).
   Après toute modification : DB.enregistrer(). */
const DB = {
  data: { version: 1, reglages: { prenom: '', poids: '', devise: 'DA' }, derniereSauvegarde: null },
  charger() {
    try {
      const brut = localStorage.getItem(CLE);
      if (brut) { const d = JSON.parse(brut); this.data = { ...this.data, ...d, reglages: { ...this.data.reglages, ...d.reglages } }; }
    } catch (e) { console.error(e); }
  },
  enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(this.data)); return true; }
    catch (e) { message("Enregistrement impossible : l'espace est plein ou bloqué."); return false; }
  },
  liste(nom) { return this.data[nom] || (this.data[nom] = []); }
};

/* --- Outils partagés par tous les modules --- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aujourdhui = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; // "2027-01-01"
const dateLongue = d => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function message(texte) {
  const t = document.getElementById('toast'); t.textContent = texte; t.classList.add('on');
  clearTimeout(message.t); message.t = setTimeout(() => t.classList.remove('on'), 2600);
}
const ecranVide = (titre, texte) => `<div class="carte vide"><h1>${esc(titre)}</h1><p>${esc(texte)}</p></div>`;

/* --- Modules : chaque fichier de modules/ appelle registerModule({...}) ---
   { id, titre, ordre, afficher(element) } */
const modules = [];
function registerModule(m) { modules.push(m); }

function naviguer() {
  const id = location.hash.slice(1) || 'accueil';
  const m = modules.find(x => x.id === id) || modules.find(x => x.id === 'accueil');
  const vue = document.getElementById('vue');
  vue.innerHTML = '';
  m.afficher(vue);
  document.querySelectorAll('#nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === m.id));
  if (m.id) document.querySelector('#nav a[data-id="' + m.id + '"]')?.setAttribute('aria-current', 'page');
  window.scrollTo(0, 0);
}

function démarrer() {
  DB.charger();
  modules.sort((a, b) => a.ordre - b.ordre);
  document.getElementById('nav').innerHTML = modules.map(m => `<a href="#${m.id}" data-id="${m.id}">${esc(m.titre)}</a>`).join('');
  window.addEventListener('hashchange', naviguer);
  naviguer();
  navigator.storage?.persist?.();               // demande au téléphone de ne pas effacer les données
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
}

/* --- Sauvegarde et restauration --- */
function exporter() {
  DB.data.derniereSauvegarde = new Date().toISOString();
  DB.enregistrer();
  const blob = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'vie2027-sauvegarde-' + aujourdhui() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  message('Sauvegarde téléchargée');
}
function importer(fichier) {
  const lecteur = new FileReader();
  lecteur.onload = () => {
    try {
      const d = JSON.parse(lecteur.result);
      if (!d || typeof d !== 'object' || !d.version) throw new Error('format');
      if (!confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
      DB.data = d; DB.enregistrer(); message('Données restaurées'); naviguer();
    } catch (e) { message("Ce fichier n'est pas une sauvegarde valide."); }
  };
  lecteur.readAsText(fichier);
}
function joursDepuisSauvegarde() {
  const s = DB.data.derniereSauvegarde;
  return s ? Math.floor((Date.now() - new Date(s)) / 86400000) : null;
}

/* --- Module Accueil (le tableau de bord complet viendra à la tâche 6) --- */
registerModule({
  id: 'accueil', titre: 'Accueil', ordre: 0,
  afficher(el) {
    const prenom = DB.data.reglages.prenom;
    const j = joursDepuisSauvegarde();
    const alerte = j === null || j >= 7;
    el.innerHTML = `
      <h1>${prenom ? 'Salut ' + esc(prenom) : 'Ma vie 2027'}</h1>
      <p class="date">${esc(dateLongue(new Date()))}</p>
      <div class="carte ${alerte ? 'alerte' : ''}">
        <p><strong>${alerte ? 'Pense à sauvegarder' : 'Sauvegarde à jour'}</strong></p>
        <p>${j === null ? "Aucune sauvegarde n'a encore été faite." : 'Dernière sauvegarde : il y a ' + j + ' jour' + (j > 1 ? 's' : '') + '.'}</p>
        <a class="btn second" href="#reglages">Aller aux réglages</a>
      </div>
      <div class="carte"><p>Les suivis (finances, sommeil, sport, repas) arrivent module par module.</p></div>`;
  }
});

/* --- Module Réglages --- */
registerModule({
  id: 'reglages', titre: 'Réglages', ordre: 99,
  afficher(el) {
    const r = DB.data.reglages;
    el.innerHTML = `
      <h1>Réglages</h1>
      <h2>Mon profil</h2>
      <label for="r-prenom">Prénom</label><input id="r-prenom" value="${esc(r.prenom)}" autocomplete="off">
      <label for="r-poids">Poids (kg), pour estimer les calories</label><input id="r-poids" type="number" inputmode="decimal" value="${esc(r.poids)}">
      <label for="r-devise">Devise</label><input id="r-devise" value="${esc(r.devise)}" maxlength="6">
      <h2>Sauvegarde</h2>
      <p>Tes données sont uniquement dans ce téléphone. Télécharge une sauvegarde régulièrement, et garde-la ailleurs (Drive, ordinateur).</p>
      <button class="btn" id="b-exp">Télécharger une sauvegarde</button>
      <button class="btn second" id="b-imp">Restaurer une sauvegarde</button>
      <input type="file" id="f-imp" accept="application/json,.json" hidden>`;
    const lier = (id, cle) => el.querySelector(id).addEventListener('change', e => { r[cle] = e.target.value.trim(); DB.enregistrer(); message('Enregistré'); });
    lier('#r-prenom', 'prenom'); lier('#r-poids', 'poids'); lier('#r-devise', 'devise');
    el.querySelector('#b-exp').onclick = exporter;
    el.querySelector('#b-imp').onclick = () => el.querySelector('#f-imp').click();
    el.querySelector('#f-imp').onchange = e => e.target.files[0] && importer(e.target.files[0]);
  }
});
