/* Défis du jour. « n » : défis de Bien-être (et tableau de bord), « m » : défis musulmans de l'onglet Prière.
   Données : DB.data.defis = { n: {jour, i, fait, hist: [{d, i, p}]}, m: {…} } */
(() => {
  const TYPES = { h: ['🚿', 'Hygiène', 20], f: ['🏃', 'Forme', 15], a: ['🧠', 'Apprendre', 15], g: ['🤝', 'Gentillesse', 20], r: ['😄', 'Pour rire', 10] };
  const T = {
    h: ['Termine ta douche par 30 secondes d’eau froide (pas en cas de problème cardiaque)', 'Brosse-toi les dents 2 minutes complètes', 'Change ta taie d’oreiller', 'Nettoie l’écran de ton téléphone', 'Coupe et nettoie tes ongles', 'Bois un verre d’eau au réveil', 'Range ton bureau pendant 5 minutes', 'Aère ta chambre 10 minutes', 'Passe un fil dentaire', 'Pose ton téléphone 30 minutes avant de dormir', 'Lave ta serviette', 'Vide et nettoie ton sac'],
    f: ['Fais 10 squats', 'Marche 20 minutes dehors', 'Étire-toi 5 minutes au réveil', 'Tiens la planche 20 secondes', 'Prends les escaliers aujourd’hui', 'Fais 10 pompes, sur les genoux si besoin', 'Lève-toi et bouge 2 minutes après chaque heure assise', 'Tiens sur un pied 30 secondes de chaque côté', 'Fais 5 minutes de respiration calme', 'Marche pendant un appel', 'Fais 20 levées de mollets', 'Essaie un nouvel exercice dans Sport'],
    a: ['Apprends 3 mots d’une autre langue', 'Lis 10 pages d’un livre', 'Apprends la capitale de 5 pays', 'Regarde une courte vidéo sur l’espace', 'Apprends un geste de premiers secours', 'Calcule de tête au lieu de sortir la calculatrice', 'Écris 5 lignes sur ce que tu as appris', 'Cuisine un plat que tu n’as jamais fait', 'Cherche l’origine d’un mot que tu utilises', 'Apprends à faire un nœud utile', 'Dessine un objet devant toi', 'Explique à quelqu’un une chose que tu sais'],
    g: ['Fais un vrai compliment à quelqu’un', 'Envoie un message à un ami perdu de vue', 'Aide à la maison sans qu’on te le demande', 'Dis merci à quelqu’un en précisant pourquoi', 'Écoute quelqu’un sans l’interrompre', 'Propose ton aide à un voisin', 'Laisse ta place ou le passage à quelqu’un', 'Donne un objet dont tu ne te sers plus', 'Note 3 bonnes choses de ta journée', 'Prépare un thé ou un café à un proche', 'Appelle un membre de ta famille', 'Ramasse un déchet dehors, avec un gant ou un sac'],
    r: ['Danse une chanson entière', 'Raconte une blague à quelqu’un', 'Dessine ton autoportrait les yeux fermés', 'Écris avec ta main non dominante', 'Invente le nom le plus drôle pour un chat', 'Chante sous la douche comme en concert', 'Fais la grimace la plus ridicule devant le miroir', 'Parle comme un présentateur télé pendant 1 minute', 'Fais un avion en papier et teste-le', 'Invente une recette imaginaire', 'Marche au ralenti comme dans un film', 'Remercie ton réfrigérateur avec un discours']
  };
  /* un défi de chaque catégorie à tour de rôle */
  const N = [...Array(12)].flatMap((_, k) => Object.keys(T).map(c => [c, T[c][k]]));
  const M = ['Lis sourate Al-Mulk avant de dormir', 'Récite Ayat al-Kursi après chaque prière obligatoire', 'Prie 2 rak’at de Duha', 'Prie les sunan rawatib autour des prières', 'Dis les adhkar du matin et du soir', 'Dis astaghfirullah 100 fois', 'Multiplie les salawat sur le Prophète ﷺ', 'Donne une sadaqa, même petite', 'Appelle ou aide tes parents', 'Apprends un verset avec son sens', 'Après la prière : 33 subhanallah, 33 alhamdulillah, 34 allahu akbar', 'Prie le Witr avant de dormir', 'Lis les deux derniers versets d’Al-Baqara ce soir', 'Lis Al-Ikhlas, Al-Falaq et An-Nas 3 fois matin et soir', 'Lis au moins une page du Coran', 'Fais une dou‘a pour quelqu’un, sans le lui dire', 'Passe la journée sans médire de personne', 'Souris aux personnes que tu croises', 'Fais le premier pas pour te réconcilier', 'Prends des nouvelles d’une personne malade', 'Mets de l’eau ou de la nourriture pour un animal', 'Prie 2 rak’at de nuit (qiyam)', 'Apprends un hadith et son sens', 'Prie chaque prière dès son heure'];
  const KAHF = M.length; M.push('C’est vendredi : lis sourate Al-Kahf');

  const etat = k => {
    const d = (DB.data.defis ||= {}), e = (d[k] ||= { i: -1, hist: [] }), h = aujourdhui();
    if (e.jour !== h) {
      e.jour = h; e.fait = false;
      if (k === 'm' && new Date(h + 'T12:00').getDay() === 5) e.cur = KAHF;
      else { e.i = (e.i + 1) % (k === 'm' ? KAHF : N.length); e.cur = e.i; }
      DB.enregistrer();
    }
    return e;
  };
  const points = () => etat('n').hist.reduce((s, x) => s + x.p, 0);
  const serie = k => {
    const j = new Set(etat(k).hist.map(x => x.d)), d = new Date(aujourdhui() + 'T12:00'); let n = 0;
    if (!j.has(ymd(d))) d.setDate(d.getDate() - 1);
    while (j.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  function carte(k) {
    const e = etat(k), n = k === 'n', [c, texte] = n ? N[e.cur] : ['', M[e.cur]];
    const [ico, nom, p] = n ? TYPES[c] : ['🌙', 'Prière', 0];
    const bonus = n && e.hist.some(x => x.d === aujourdhui());
    return `<div class="df-carte"><small>${bonus ? 'DÉFI BONUS DÉBLOQUÉ' : 'DÉFI DU JOUR'} · ${nom.toUpperCase()}</small><span>${ico}</span><h2>${texte}</h2>
      ${!n && e.fait ? '<p>✓ Fait. Qu’Allah accepte. Nouveau défi demain.</p>'
        : `<p>${n ? 'Gain : +' + p + ' points' : ''}</p><button class="df-ok" data-df="ok" data-k="${k}">Je l’ai fait ✓</button><button class="df-passe" data-df="passe" data-k="${k}">Passer ce défi</button>`}</div>`;
  }
  /* clic sur « Je l'ai fait » ou « Passer » ; renvoie vrai s'il faut redessiner */
  function agir(ev) {
    const b = ev.target.closest('[data-df]'); if (!b) return false;
    const k = b.dataset.k, e = etat(k), len = k === 'm' ? KAHF : N.length;
    if (b.dataset.df === 'ok') {
      e.hist.push({ d: aujourdhui(), i: e.cur, p: k === 'n' ? TYPES[N[e.cur][0]][2] : 0 });
      message(k === 'n' ? 'Bravo ! Défi suivant débloqué' : 'Défi accompli');
      if (k === 'm') e.fait = true;
    }
    if (k === 'n' || b.dataset.df === 'passe') { e.i = (e.i + 1) % len; e.cur = e.i; }
    DB.enregistrer(); return true;
  }

  function page(el) {
    const p = points(), niveau = Math.floor(p / 100) + 1, n = etat('n').hist.length, s = serie('n');
    const badges = [['🌱', 'Premier défi', n >= 1], ['🔥', '7 jours de suite', s >= 7], ['📚', '25 défis', n >= 25], ['🏆', '100 défis', n >= 100]];
    el.innerHTML = `<div class="df"><h1>Défis</h1><div class="df-carte"><h2>Niveau ${niveau}</h2><progress max="100" value="${p % 100}"></progress><p>${p} points · 🔥 ${s} jour${s > 1 ? 's' : ''} de suite</p></div>
      ${carte('n')}<div class="df-carte df-badges">${badges.map(b => `<div class="${b[2] ? '' : 'non'}"><span>${b[0]}</span><small>${b[1]}</small></div>`).join('')}</div></div>`;
    el.firstElementChild.onclick = ev => { if (agir(ev)) page(el); };
  }

  /* fenêtre ouverte depuis l'onglet Prière */
  window.ouvrirDefiPriere = () => {
    const f = document.createElement('dialog');
    f.className = 'df df-fen';
    const dessine = () => { const s = serie('m'); f.innerHTML = carte('m') + `<p>🔥 ${s} jour${s > 1 ? 's' : ''} de suite</p><button class="df-passe" data-fermer>Fermer</button>`; };
    f.onclick = ev => { if (ev.target.closest('[data-fermer]')) f.close(); else if (agir(ev)) dessine(); };
    f.onclose = () => f.remove();
    window.addEventListener('hashchange', () => f.close(), { once: true });
    dessine(); document.body.appendChild(f); f.showModal();
  };

  /* carte sur le tableau de bord */
  const accueil = modules.find(m => m.id === 'accueil'), avant = accueil.afficher;
  accueil.afficher = el => {
    avant(el);
    const petit = document.createElement('div'), jour = document.createElement('a');
    petit.className = 'df df-mini'; jour.className = 'df-jour'; jour.href = '#taches';
    const dessine = () => {
      const e = etat('n'), [c, texte] = N[e.cur], [ico, , p] = TYPES[c], h = aujourdhui();
      petit.innerHTML = `<span>${ico}</span><div><small>Défi du jour · +${p}</small><b>${texte}</b></div>
        <button class="df-non" data-df="passe" data-k="n" aria-label="Passer ce défi">↻</button><button class="df-fait" data-df="ok" data-k="n">Fait ✓</button>`;
      /* ta journée : tâches du jour, 5 prières et 1 défi */
      const taches = DB.liste('taches').filter(t => t.date === h), faites = taches.filter(t => t.fait).length;
      const prieres = Math.min(5, new Set(DB.liste('priere').filter(x => x.date === h).map(x => x.p)).size);
      const pas = window.pasDu ? pasDu(h) : 0, butPas = Number(DB.data.reglages.objectifPas) || 8000;
      const anneau = (v, c, r) => { const L = 2 * Math.PI * r; return `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="11"/>${v > 0 ? `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${L * Math.min(1, v)} ${L}" transform="rotate(-90 60 60)"/>` : ''}`; };
      const ligne = (c, t, v) => `<div><small style="color:${c}">${t}</small><strong>${v}</strong></div>`;
      jour.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${anneau(prieres / 5, '#34c759', 52)}${anneau(taches.length ? faites / taches.length : 0, '#007aff', 38)}${anneau(pas / butPas, '#ff9500', 24)}</svg>
        <div>${ligne('#248a3d', 'Prières', prieres + ' / 5')}${ligne('#007aff', 'Tâches', faites + ' / ' + taches.length)}${ligne('#c93400', 'Pas', pas.toLocaleString('fr-FR'))}</div>`;
    };
    petit.onclick = ev => { if (agir(ev)) dessine(); };
    dessine();
    el.querySelector('.ac-raccourcis')?.remove();
    const haut = el.querySelector('.ac-haut'), resume = el.querySelector('.ac-resume');
    if (haut) haut.after(petit); else el.prepend(petit);
    (resume || petit).after(jour);
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
.df-carte{background:#fff;color:#16191d;border-radius:24px;padding:18px;margin:12px 0;text-align:center;box-shadow:0 2px 10px #0000000d}
.df-carte small{display:block;color:#59636b}.df-carte>span{font-size:3rem;display:block}.df-carte h2{font-size:1.1rem;margin:8px 0;text-transform:none}.df-carte p{color:#59636b;margin:8px 0}
.df button{font:inherit;border:0;cursor:pointer;width:100%;border-radius:99px;padding:13px}
.df .df-ok{background:#16191d;color:#fff;font-weight:700}.df .df-passe{background:none;color:#59636b}
.df progress{width:100%;accent-color:#10cfb0}
.df-badges{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.df-badges span{font-size:1.8rem}.df-badges .non{opacity:.3;filter:grayscale(1)}
.df-fen{margin:auto;border:0;border-radius:28px;padding:12px;width:min(340px,90vw);background:#eef2f4;color:#16191d;text-align:center}.df-fen::backdrop{background:#0008}
.pr-haut .pr-defi{position:absolute;right:18px;top:18px;border:0;border-radius:99px;background:#fff;color:#16191d;text-shadow:none;box-shadow:0 2px 10px #0006;z-index:2;font:700 .8rem inherit;padding:8px 10px;cursor:pointer}
.df-mini{display:flex;align-items:center;gap:10px;background:#fff;color:#16191d;border-radius:18px;padding:10px 12px;margin:10px 0}
.df-mini>span{font-size:1.5rem}.df-mini div{flex:1;min-width:0}.df-mini small{display:block;color:#59636b;font-size:.72rem}.df-mini b{display:block;font-size:.85rem;line-height:1.25}
.df .df-fait,.df .df-non{width:auto;flex:none;padding:8px 11px;font-size:.8rem}.df .df-fait{background:#aef20c;color:#16191d;font-weight:700}.df .df-non{background:#f0f2ec;color:#16191d}
.df-jour{display:flex;align-items:center;gap:22px;background:#fff;color:#1c1c1e;border-radius:28px;padding:18px;margin:12px 0;text-decoration:none}
.df-jour svg{width:132px;height:132px;flex:none}.df-jour small{display:block;font-weight:700}.df-jour strong{display:block;font-size:1.2rem;margin-bottom:6px}
html[data-theme="sombre"] .df-mini,html[data-theme="sombre"] .df-jour,html[data-theme="sombre"] .df-carte{background:#1d202b;color:#fff}
html[data-theme="sombre"] .df-mini small,html[data-theme="sombre"] .df-carte small,html[data-theme="sombre"] .df-carte p,html[data-theme="sombre"] .df .df-passe{color:#9ca2b2}
html[data-theme="sombre"] .df .df-non{background:#272b38;color:#fff}
html[data-theme="sombre"] .df-carte .df-ok{background:#c2fb1f;color:#151715}
</style>`);
  registerModule({ id: 'defis', titre: 'Défis', parent: 'bienetre', ordre: 33, afficher: page });
})();
