/* Habitude à réduire. Données : DB.liste('habitudes'). Le nom n'est affiché qu'à l'intérieur de l'habitude. */
(function () {
  let ouvert = null, forme = '', chrono = null;
  const st = document.createElement('style');
  st.textContent = '.hb-rond{width:160px;height:160px;border-radius:50%;margin:0 auto 10px;display:grid;place-items:center}.hb-rond div{width:132px;height:132px;border-radius:50%;background:var(--carte);display:grid;place-content:center;text-align:center}.hb-rond b{font-size:2.6rem;line-height:1}.hb-2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.hb-2>*{margin:0}.hb-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:8px}.hb-cal i{font-style:normal;text-align:center;font-size:.75rem;padding:4px 0;border-radius:6px;background:var(--accent-clair)}.hb-cal .ok{background:var(--accent);color:#AEF20A}.hb-cal .ko{background:var(--alerte);color:#fff}';
  document.head.appendChild(st);
  const jour = s => Math.round(Date.parse(s) / 864e5);
  const date = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const liste = () => DB.liste('habitudes');
  const nom = h => 'Habitude ' + h.n;
  const champ = (id, t, extra) => `<label for="${id}">${t}</label><input id="${id}" autocomplete="off" ${extra || ''}>`;

  function stats(h) {
    const debut = jour(h.debut), auj = jour(aujourdhui());
    const ko = [...new Set(h.ecarts.map(e => jour(e.d)))].sort((a, b) => a - b);
    let record = 0, depart = debut;
    ko.forEach(k => { record = Math.max(record, k - depart); depart = k + 1; });
    const serie = Math.max(0, auj - depart);
    return { debut, auj, ko, serie, record: Math.max(record, serie), tenus: Math.max(0, auj - debut - ko.filter(k => k < auj).length) };
  }
  const frequent = h => {
    const c = {}; h.ecarts.forEach(e => { const k = e.quand + ' · ' + e.raison; c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  };

  function accueil(el) {
    el.innerHTML = '<h1>Habitude à réduire</h1><p class="date">Les noms restent cachés tant que tu n’entres pas.</p>' +
      liste().map(h => `<button class="btn second" data-h="${h.id}">${nom(h)}</button>`).join('') +
      (forme === 'ajout' ? `<div class="carte">${champ('hb-nom', 'Nom (visible seulement à l’intérieur)', 'maxlength="60"')}${champ('hb-obj', 'Objectif (jours)', 'type="number" min="1" value="10"')}${champ('hb-cout', 'Coût par jour en ' + esc(DB.data.reglages.devise || 'DA') + ' (facultatif)', 'type="number" min="0"')}<button class="btn" data-a="creer">Enregistrer</button></div>`
        : '<button class="btn" data-a="ajout">+ Ajouter une habitude</button>');
  }
  function detail(el, h) {
    const s = stats(h), pct = Math.min(100, s.serie / h.objectif * 100), mois = aujourdhui().slice(0, 7);
    const nb = new Date(+mois.slice(0, 4), +mois.slice(5), 0).getDate();
    let cal = '';
    for (let i = 1; i <= nb; i++) { const j = jour(mois + '-' + String(i).padStart(2, '0'));
      cal += `<i class="${s.ko.includes(j) ? 'ko' : j >= s.debut && j < s.auj ? 'ok' : ''}">${i}</i>`; }
    const choix = (id, t, o) => `<label for="${id}">${t}</label><select id="${id}">${o.map(x => `<option>${x}</option>`).join('')}</select>`;
    el.innerHTML = `<button class="btn second" data-a="retour">‹ Mes habitudes</button><h1 style="margin-top:14px">${esc(h.nom)}</h1><p class="date">${nom(h)}</p>
      <div class="carte" style="text-align:center"><div class="hb-rond" style="background:conic-gradient(var(--accent) ${pct}%,var(--accent-clair) 0)"><div><b>${s.serie}</b><small>jours sans</small></div></div><p>Objectif : ${h.objectif} jours · Record : ${s.record}</p></div>
      <div class="hb-2"><button class="btn" data-a="resiste">✓ J’ai résisté</button><button class="btn second" data-a="craque">J’ai craqué</button></div>
      ${forme === 'ecart' ? `<div class="carte">${choix('hb-quand', 'Quand ?', ['Matin', 'Après-midi', 'Soir', 'Nuit'])}${choix('hb-raison', 'Pourquoi ?', ['Ennui', 'Stress', 'Solitude', 'Fatigue', 'Autre'])}<button class="btn" data-a="noter">Noter</button></div>` : ''}
      <div class="hb-2"><div class="carte"><p>Envies surmontées</p><h2 style="margin:0">${h.resiste.length}</h2></div>${h.cout ? `<div class="carte"><p>Argent économisé</p><h2 style="margin:0">${(s.tenus * h.cout).toLocaleString('fr-FR')} ${esc(DB.data.reglages.devise || 'DA')}</h2></div>` : ''}</div>
      <div class="carte"><strong>Ce mois-ci</strong><div class="hb-cal">${cal}</div></div>
      <div class="carte"><p>Déclencheur le plus fréquent</p><strong>${esc(frequent(h) || 'Pas encore de donnée')}</strong></div>
      <button class="btn" data-a="souffle">J’ai une envie : respirer 2 minutes</button><div class="carte" id="hb-souffle" hidden style="text-align:center;margin-top:10px"></div>
      ${forme === 'modif' ? `<div class="carte">${champ('hb-nom', 'Nom', `maxlength="60" value="${esc(h.nom)}"`)}${champ('hb-obj', 'Objectif (jours)', `type="number" min="1" value="${esc(h.objectif)}"`)}${champ('hb-cout', 'Coût par jour (facultatif)', `type="number" min="0" value="${esc(h.cout || '')}"`)}<button class="btn" data-a="garder">Enregistrer les changements</button></div>` : ''}
      <button class="btn second" data-a="modif">Modifier les informations</button>
      <button class="sup" data-a="supprimer">Supprimer cette habitude</button>`;
  }
  function rendre(el) {
    clearInterval(chrono);
    const h = liste().find(x => x.id === ouvert);
    h ? detail(el, h) : accueil(el);
    el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { ouvert = +b.dataset.h; forme = ''; rendre(el); });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => agir(el, h, b.dataset.a));
  }
  function agir(el, h, a) {
    const v = id => el.querySelector('#' + id).value.trim();
    if (a === 'ajout') forme = 'ajout';
    if (a === 'retour') { ouvert = null; forme = ''; }
    if (a === 'craque') forme = 'ecart';
    if (a === 'creer') {
      if (!v('hb-nom')) return message('Écris un nom.');
      liste().push({ id: Date.now(), n: Math.max(0, ...liste().map(x => x.n)) + 1, nom: v('hb-nom'), objectif: +v('hb-obj') || 10, cout: +v('hb-cout') || 0, debut: aujourdhui(), ecarts: [], resiste: [] });
      forme = '';
    }
    if (a === 'modif') forme = forme === 'modif' ? '' : 'modif';
    if (a === 'garder') {
      if (!v('hb-nom')) return message('Écris un nom.');
      Object.assign(h, { nom: v('hb-nom'), objectif: +v('hb-obj') || h.objectif, cout: +v('hb-cout') || 0 });
      forme = ''; message('Habitude modifiée');
    }
    if (a === 'resiste') { h.resiste.push(aujourdhui()); message('Bravo, envie surmontée.'); }
    if (a === 'noter') { h.ecarts.push({ d: aujourdhui(), quand: v('hb-quand'), raison: v('hb-raison') }); forme = ''; message('Noté. Tu repars dès maintenant.'); }
    if (a === 'supprimer') { if (!confirm('Supprimer cette habitude et son historique ?')) return; liste().splice(liste().indexOf(h), 1); ouvert = null; }
    if (a === 'souffle') {
      clearInterval(chrono); let t = 120; const z = el.querySelector('#hb-souffle'); z.hidden = false;
      const pas = () => { z.innerHTML = t > 0 ? `<h2 style="margin:0">${(120 - t) % 10 < 4 ? 'Inspire' : 'Expire'}</h2><p>${t} s</p>` : '<h2 style="margin:0">Terminé. L’envie a-t-elle baissé ?</h2>'; if (t-- <= 0 || !z.isConnected) clearInterval(chrono); };
      pas(); chrono = setInterval(pas, 1000); return;
    }
    DB.enregistrer(); rendre(el);
  }
  registerModule({ id: 'habitude', titre: 'Habitude à réduire', parent: 'personnel', ordre: 32,
    afficher(el) { ouvert = null; forme = ''; rendre(el); } });
})();
