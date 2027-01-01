/* Module Objectifs 2027 — liste avec avance/retard, modèles, détail, suivi automatique.
   Données : DB.liste('objectifs') = { id, titre, cible, unite, actuel,            (anciens champs, gardés)
                                       ico, modele, debut, fin,                    (nouveaux, facultatifs)
                                       suivi:'auto'|'main', source:'livres'|'sport'|'epargne', compte, journal:[{d,v}] }
   Suivi automatique : livres lus (livres.js, date dans `fini`), séances de sport (sport.js), solde d'une carte (finances.js).
   Expose window.valeurObjectif(o) : avancement réel, utilisé par la rubrique Personnel. */
(function () {
  const AN_DEBUT = '2027-01-01', AN_FIN = '2027-12-31', MOIS_J = 30.4375;
  const dev = () => DB.data.reglages.devise || 'DA';
  const nb = v => { const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
  const fmtR = n => Math.abs(n) >= 100 ? fmtN(n) : (Math.round(n * 10) / 10).toLocaleString('fr-FR');
  const jours = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const longue = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const nomMois = m => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('fr-FR', { month: 'long' });
  const debutDe = o => o.debut || AN_DEBUT, finDe = o => o.fin || AN_FIN;
  const SV = p => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

  const MODELES = [
    { id: 'lecture', ico: '📚', nom: 'Lecture', titre: () => 'Lire 24 livres', cible: 24, unite: () => 'livres', source: 'livres' },
    { id: 'epargne', ico: '💰', nom: 'Épargne', titre: () => 'Épargner 300 000 ' + dev(), cible: 300000, unite: () => dev(), source: 'epargne' },
    { id: 'sport', ico: '🏃', nom: 'Sport', titre: () => '150 séances de sport', cible: 150, unite: () => 'séances', source: 'sport' },
    { id: 'coran', ico: '📖', nom: 'Coran', titre: () => 'Lire le Coran', cible: 30, unite: () => 'parties' },
    { id: 'omra', ico: '🕋', nom: 'Omra', titre: () => 'Préparer la Omra', cible: 100, unite: () => '%' },
    { id: 'libre', ico: '✏️', nom: 'Libre', titre: () => '', cible: '', unite: () => '' }
  ];
  const modeleDe = id => MODELES.find(m => m.id === id) || MODELES[5];
  const SOURCES = { livres: 'Compte les livres terminés dans « Livres »', sport: 'Compte tes séances dans « Sport »', epargne: 'Suit le solde d’une carte de « Finances »' };

  /* ---------- calculs ---------- */
  const comptes = () => DB.liste('comptes');
  function soldeCompte(id) {
    const cs = comptes(), c = cs.find(x => x.id === id);
    if (!c) return 0;
    const est = t => (t.compte && cs.some(x => x.id === t.compte)) ? t.compte === id : id === cs[0].id;
    return (c.solde0 || 0) + DB.liste('finances').filter(est).reduce((s, t) => s + (t.type === 'revenu' ? t.montant : -t.montant), 0);
  }
  const enPeriode = (d, o) => d >= debutDe(o) && d <= finDe(o);
  function evenements(o) {   /* [{d, v}] datés : de quoi tracer le mois par mois */
    if (o.suivi === 'auto') {
      if (o.source === 'livres') return DB.liste('livres').filter(l => l.page >= l.pages).map(l => ({ d: l.fini || ymd(new Date(l.id)), v: 1 }));
      if (o.source === 'sport') return DB.liste('sport').filter(x => !(x.pas > 0 && !(x.sec > 0))).map(x => ({ d: x.date, v: 1 }));
      if (o.source === 'epargne') {
        const cs = comptes();
        const est = t => (t.compte && cs.some(x => x.id === t.compte)) ? t.compte === o.compte : (cs[0] && o.compte === cs[0].id);
        return DB.liste('finances').filter(est).map(t => ({ d: t.date, v: t.type === 'revenu' ? t.montant : -t.montant }));
      }
      return [];
    }
    return o.journal || [];
  }
  function valeur(o) {
    if (o.suivi === 'auto') {
      if (o.source === 'epargne') return soldeCompte(o.compte);
      return evenements(o).filter(e => enPeriode(e.d, o)).reduce((s, e) => s + e.v, 0);
    }
    return Number(o.actuel) || 0;
  }
  window.valeurObjectif = valeur;
  const pct = o => o.cible > 0 ? Math.max(0, Math.min(100, Math.round(valeur(o) / o.cible * 100))) : 0;

  function statut(o) {
    const v = valeur(o), c = Number(o.cible) || 0;
    if (c > 0 && v >= c) return { k: 'atteint', txt: 'Atteint' };
    const auj = aujourdhui(), tot = Math.max(1, jours(debutDe(o), finDe(o)));
    const ecoule = Math.max(0, Math.min(tot, jours(debutDe(o), auj)));
    const attendu = c * ecoule / tot, ecart = v - attendu, tol = Math.max(c * 0.05, c <= 60 ? 0.5 : 0);
    const marque = ecoule / tot * 100;
    const u = o.unite ? ' ' + o.unite : '';
    if (ecart > tol) return { k: 'avance', txt: 'En avance', marque };
    if (ecart < -tol) return { k: 'retard', txt: 'En retard de ' + fmtR(Math.max(1, Math.round(-ecart))) + u, marque };
    return { k: 'temps', txt: 'Dans les temps', marque };
  }
  const moisRestants = o => Math.max(0, jours(aujourdhui(), finDe(o))) / MOIS_J;
  function serie(o) {
    const auj = aujourdhui().slice(0, 7), fin = finDe(o).slice(0, 7), dernier = auj < fin ? auj : fin;
    const mois = []; let m = debutDe(o).slice(0, 7);
    while (m <= dernier && mois.length < 24) { mois.push(m); const [y, b] = m.split('-').map(Number); m = b === 12 ? (y + 1) + '-01' : y + '-' + String(b + 1).padStart(2, '0'); }
    const vals = mois.map(() => 0);
    evenements(o).forEach(e => { const i = mois.indexOf(e.d.slice(0, 7)); if (i >= 0 && (o.suivi !== 'auto' || enPeriode(e.d, o) || o.source === 'epargne')) vals[i] += e.v; });
    return { mois, vals };
  }

  /* ---------- état de l'écran ---------- */
  let ecran = 'liste', onglet = 'cours', sel = null, form = null;

  /* ---------- pièces d'affichage ---------- */
  const anneau = (p, taille, ep) => {
    const r = (taille - ep) / 2, c = 2 * Math.PI * r, m = taille / 2;
    return `<svg width="${taille}" height="${taille}" viewBox="0 0 ${taille} ${taille}" aria-hidden="true"><circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="var(--piste)" stroke-width="${ep}"/>
      <circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="#AEF20A" stroke-width="${ep}" stroke-linecap="round" stroke-dasharray="${(c * p / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${m} ${m})"/></svg>`;
  };
  const barre = (o, s) => `<span class="ob-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(o)}" aria-label="Avancement de ${esc(o.titre)}"><i style="width:${pct(o)}%"></i>${s.marque !== undefined ? `<b style="left:${s.marque.toFixed(1)}%" title="Où tu devrais en être"></b>` : ''}</span>`;
  const puce = o => o.suivi === 'auto' ? '<span class="ob-tag">auto</span>' : (o.cible <= 1000 ? `<button type="button" class="ob-plus" data-a="plus" data-id="${o.id}" aria-label="Ajouter 1 à ${esc(o.titre)}">+1</button>` : '');
  const sousTitre = o => `${fmtR(valeur(o))} sur ${fmtR(o.cible)}${o.unite ? ' ' + esc(o.unite) : ''}`;

  function vueListe() {
    const tous = DB.liste('objectifs'), st = tous.map(o => ({ o, s: statut(o) }));
    const atteints = st.filter(x => x.s.k === 'atteint'), cours = st.filter(x => x.s.k !== 'atteint');
    const score = tous.length ? Math.round(tous.reduce((s, o) => s + pct(o), 0) / tous.length) : 0;
    const restants = jours(aujourdhui(), AN_FIN);
    const enRetard = cours.filter(x => x.s.k === 'retard').length, ok = cours.length - enRetard;
    const morceaux = [];
    if (atteints.length) morceaux.push(atteints.length + (atteints.length > 1 ? ' atteints' : ' atteint'));
    if (ok) morceaux.push(ok + ' dans les temps');
    if (enRetard) morceaux.push(enRetard + ' en retard');
    const liste = (onglet === 'cours' ? cours : atteints).map(({ o, s }) => `<div class="ob-item">
      <button type="button" class="ob-ouvrir" data-a="ouvrir" data-id="${o.id}"><span class="ob-ico" aria-hidden="true">${esc(o.ico || '🎯')}</span>
        <span class="ob-txt"><strong>${esc(o.titre)}</strong><small>${sousTitre(o)}</small></span>
        ${barre(o, s)}<span class="ob-pied"><em class="ob-${s.k}">${esc(s.txt)}</em><span>${pct(o)} %</span></span></button>${puce(o)}</div>`).join('');
    const vide = `<p class="ob-vide">${tous.length ? (onglet === 'cours' ? 'Tout est atteint, bravo !' : 'Aucun objectif atteint pour l’instant.') : 'Aucun objectif pour l’instant. Crée le premier !'}</p>`;
    return `<h1>Objectifs 2027</h1><p class="date">Ta progression sur l’année</p>
      <section class="ob-carte ob-score"><span class="ob-rond">${anneau(score, 86, 10)}<b>${score} %</b></span>
        <span><strong>Ton année</strong><small>${restants >= 0 ? restants + ' jour' + (restants > 1 ? 's' : '') + ' restant' + (restants > 1 ? 's' : '') : 'Année terminée'}</small>${morceaux.length ? `<small>${morceaux.join(' · ')}</small>` : ''}</span></section>
      <div class="ob-onglets" role="group" aria-label="Filtrer">${[['cours', 'En cours', cours.length], ['atteints', 'Atteints', atteints.length]].map(([v, t, n]) => `<button type="button" data-a="onglet" data-v="${v}" aria-pressed="${onglet === v}">${t} · ${n}</button>`).join('')}</div>
      ${liste || vide}
      <button type="button" class="ob-btn" data-a="nouveau">+ Nouvel objectif</button>`;
  }

  function vueDetail(o) {
    const s = statut(o), v = valeur(o), p = pct(o), { mois, vals } = serie(o), max = Math.max(1, ...vals);
    const depuis = Math.max(1, jours(debutDe(o), aujourdhui())) / MOIS_J;
    const rythme = v / Math.max(1, depuis), besoin = (o.cible - v) / Math.max(0.5, moisRestants(o));
    const u = o.unite ? ' ' + esc(o.unite) : '';
    const aria = 'Par mois : ' + mois.map((m, i) => nomMois(m) + ' ' + fmtR(vals[i])).join(', ');
    const graph = vals.some(x => x !== 0) ? `<div class="ob-graph" role="img" aria-label="${esc(aria)}">${mois.map((m, i) => `<span class="ob-col"><em>${vals[i] ? fmtR(vals[i]) : ''}</em><i class="${vals[i] > 0 ? '' : 'ob-zero'}" style="height:${vals[i] > 0 ? Math.max(14, vals[i] / max * 70) : 8}px"></i><small aria-hidden="true">${esc(nomMois(m).charAt(0).toUpperCase())}</small></span>`).join('')}</div>`
      : '<p class="ob-note">Le mois par mois apparaît au fil de tes mises à jour.</p>';
    /* étapes : quatre paliers, avec le mois où chacun a été atteint quand on le sait */
    let cumul = 0; const cum = vals.map(x => (cumul += x));
    const paliers = [1, 2, 3, 4].map(k => o.cible * k / 4);
    let prochain = true;
    const etapes = paliers.map((q, i) => {
      const atteint = v >= q, im = o.source === 'epargne' && o.suivi === 'auto' ? -1 : cum.findIndex(x => x >= q);
      let fin = '';
      if (atteint && im >= 0) fin = ' · ' + nomMois(mois[im]);
      else if (!atteint && prochain) { fin = ' · bientôt'; prochain = false; }
      else if (i === 3) fin = ' 🎉';
      return `<li>${atteint ? '✅' : '<span class="ob-case" aria-hidden="true"></span>'}<span>${fmtR(q)}${u}${fin}${atteint ? '' : ''}</span><span class="sr-only">${atteint ? ' (atteint)' : ' (à venir)'}</span></li>`;
    }).join('');
    const maj = o.suivi === 'auto'
      ? `<p class="ob-note">Suivi automatique. ${esc(SOURCES[o.source] || '')}.</p>`
      : `<div class="ob-maj"><label for="ob-val">Où j’en suis${o.unite ? ' (' + esc(o.unite) + ')' : ''}</label>
          <div class="ob-rang"><button type="button" class="ob-rond2" data-a="moins" data-id="${o.id}" aria-label="Retirer 1">−</button><input id="ob-val" type="text" inputmode="decimal" value="${String(v).replace('.', ',')}" autocomplete="off"><button type="button" class="ob-rond2" data-a="plus" data-id="${o.id}" data-d="1" aria-label="Ajouter 1">+</button></div>
          <button type="button" class="ob-btn second" data-a="enregval" data-id="${o.id}">Enregistrer</button></div>`;
    return `<button type="button" class="ob-retour" data-a="retour">← Objectifs</button>
      <h1><span aria-hidden="true">${esc(o.ico || '🎯')}</span> ${esc(o.titre)}</h1><p class="date">Avant le ${longue(finDe(o))}</p>
      <section class="ob-carte ob-grand"><span class="ob-rond ob-gros">${anneau(p, 160, 16)}<b>${fmtR(v)}<small>sur ${fmtR(o.cible)}${u}</small></b></span>
        <em class="ob-${s.k}">${s.k === 'atteint' ? 'Objectif atteint 🎉' : esc(s.txt)}</em></section>
      <div class="ob-duo"><div class="ob-carte"><small>Rythme actuel</small><strong>${fmtR(rythme)} / mois</strong></div>
        <div class="ob-carte"><small>Pour réussir</small><strong>${s.k === 'atteint' ? 'Atteint ✓' : fmtR(Math.max(0, besoin)) + ' / mois'}</strong></div></div>
      <section class="ob-carte"><h2>Mois par mois</h2>${graph}</section>
      <section class="ob-carte"><h2>Étapes</h2><ul class="ob-etapes">${etapes}</ul></section>
      <section class="ob-carte">${maj}</section>
      <div class="ob-actions"><button type="button" class="ob-btn second" data-a="modifier" data-id="${o.id}">Modifier</button><button type="button" class="ob-btn danger" data-a="sup" data-id="${o.id}">Supprimer</button></div>`;
  }

  function defautsForm(m) {
    return { id: null, modele: m.id, titre: m.titre(), cible: m.cible, unite: m.unite(), fin: AN_FIN, suivi: m.source ? 'auto' : 'main', source: m.source || '', compte: '' };
  }
  function indice(f) {
    const reste = nb(f.cible) - (f.id ? valeur(DB.liste('objectifs').find(x => x.id === f.id) || {}) : 0), mois = Math.max(0, jours(aujourdhui(), f.fin)) / MOIS_J;
    if (!(nb(f.cible) > 0)) return 'Indique ta cible pour voir le rythme à tenir.';
    if (jours(aujourdhui(), f.fin) <= 0) return 'Choisis une date limite à venir.';
    if (reste <= 0) return 'Déjà atteint !';
    return 'Il te faut ' + fmtR(reste / Math.max(0.5, mois)) + (f.unite ? ' ' + f.unite : '') + ' par mois';
  }
  function vueForm() {
    const f = form, m = modeleDe(f.modele), cs = comptes();
    const auto = !!m.source, libre = f.modele === 'libre';
    const choix = f.id ? '' : `<div class="ob-modeles" role="group" aria-label="Modèle">${MODELES.map(x => `<button type="button" data-a="modele" data-v="${x.id}" aria-pressed="${f.modele === x.id}"><span aria-hidden="true">${x.ico}</span>${x.nom}</button>`).join('')}</div>`;
    const suivi = auto ? `<p class="ob-lab">Comment le suivre ?</p>
      <button type="button" class="ob-choix" data-a="suivi" data-v="auto" aria-pressed="${f.suivi === 'auto'}"><strong>Automatique</strong><small>${esc(SOURCES[m.source])}</small></button>
      <button type="button" class="ob-choix" data-a="suivi" data-v="main" aria-pressed="${f.suivi === 'main'}"><strong>À la main</strong><small>Tu appuies sur +1</small></button>` : '';
    const compte = auto && m.source === 'epargne' && f.suivi === 'auto' ? (cs.length ? `<label for="ob-compte">Carte à suivre</label><select id="ob-compte">${cs.map(c => `<option value="${esc(c.id)}"${(f.compte || cs[0].id) === c.id ? ' selected' : ''}>${esc(c.nom)} (${esc(c.devise || dev())})</option>`).join('')}</select>`
      : '<p class="ob-note">Ouvre d’abord « Finances » pour créer tes cartes, ou choisis « À la main ».</p>') : '';
    return `<button type="button" class="ob-retour" data-a="${f.id ? 'ouvrir' : 'retour'}" data-id="${f.id || ''}">← ${f.id ? 'Retour' : 'Objectifs'}</button>
      <h1>${f.id ? 'Modifier l’objectif' : 'Nouvel objectif'}</h1>${f.id ? '' : '<p class="date">Choisis un modèle ou écris le tien</p>'}
      ${choix}
      <form class="ob-form" novalidate><label for="ob-titre">Mon objectif</label><input id="ob-titre" type="text" maxlength="80" autocomplete="off" value="${esc(f.titre)}">
        <div class="ob-2"><div><label for="ob-cible">Cible</label><input id="ob-cible" type="text" inputmode="decimal" autocomplete="off" value="${esc(f.cible)}"></div>
          <div><label for="ob-fin">Avant le</label><input id="ob-fin" type="date" value="${esc(f.fin)}"></div></div>
        ${libre || !m.unite() ? `<label for="ob-unite">Unité (livres, DA, km…)</label><input id="ob-unite" type="text" maxlength="20" autocomplete="off" value="${esc(f.unite)}">` : ''}
        ${suivi}${compte}
        <p class="ob-indice" id="ob-indice" aria-live="polite">💡 ${esc(indice(f))}</p>
        <p class="ob-err" id="ob-err" aria-live="polite"></p>
        <button class="ob-btn">${f.id ? 'Enregistrer' : 'Créer l’objectif'}</button></form>`;
  }

  /* ---------- module ---------- */
  function css() {
    if (document.getElementById('css-objectifs')) return;
    const s = document.createElement('style'); s.id = 'css-objectifs';
    s.textContent = `
.ob{--c:#fff;--t:#151715;--d:#6E736B;--f:#F1F3ED;--ok:#4E7000;--warn:#D9650F;--piste:#E4E6DF;--on:#151715;--ont:#fff;color:var(--t)}
html[data-theme="sombre"] .ob{--c:#1d202b;--t:#fff;--d:#a9afc4;--f:#272b38;--ok:#c2fb1f;--warn:#ff9a45;--piste:#2c3040;--on:#AEF20A;--ont:#151715}
#vue:has(.ob[data-sous]) > .retour{display:none}
.ob h1{margin:6px 0 2px}.ob h2{font-size:1.05rem;margin:0 0 10px}.ob small{display:block;color:var(--d)}.ob p.date{color:var(--d);margin:0 0 16px}
.ob button{font:inherit;color:inherit;cursor:pointer}
.ob-retour{border:0;background:none;padding:6px 0;color:var(--d)!important;font-size:.95rem}
.ob-carte{background:var(--c);border-radius:24px;padding:16px;margin-bottom:12px}
.ob-score{display:flex;align-items:center;gap:16px}.ob-score strong{font-size:1.2rem}
.ob-rond{position:relative;display:inline-grid;place-items:center;flex:none}.ob-rond svg{display:block}
.ob-rond>b{position:absolute;text-align:center;font-size:1.15rem}.ob-gros>b{font-size:2.6rem;line-height:1}.ob-gros>b small{font-size:.9rem;font-weight:400;margin-top:4px}
.ob-onglets{display:flex;background:var(--f);border-radius:999px;padding:5px;margin:0 0 12px}
.ob-onglets button{flex:1;border:0;background:none;border-radius:999px;padding:11px 0;font-weight:600}
.ob-onglets button[aria-pressed=true]{background:var(--on);color:var(--ont)}
.ob-item{position:relative;background:var(--c);border-radius:24px;margin-bottom:12px}
.ob-ouvrir{display:block;width:100%;text-align:left;border:0;background:none;padding:14px 14px 12px}
.ob-ico{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:14px;background:var(--f);font-size:1.5rem;vertical-align:top;margin-right:12px}
.ob-txt{display:inline-block;vertical-align:top;max-width:calc(100% - 140px)}.ob-txt strong{display:block;font-size:1.05rem;overflow-wrap:anywhere}
.ob-barre{position:relative;display:block;height:10px;border-radius:999px;background:var(--piste);margin:12px 0 8px}
.ob-barre i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#8FD000,#AEF20A)}
.ob-barre b{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--t)}
.ob-pied{display:flex;justify-content:space-between;font-size:.9rem;color:var(--d)}.ob-pied em{font-style:normal;font-weight:700}
.ob-avance,.ob-temps,.ob-atteint{color:var(--ok)}.ob-retard{color:var(--warn)}
.ob-tag,.ob-plus{position:absolute;top:16px;right:14px;border:0;border-radius:999px;padding:5px 12px;font-size:.85rem;font-weight:700}
.ob-tag{background:var(--f);color:var(--d)}.ob .ob-plus{background:#AEF20A;color:#151715}
.ob-btn{display:block;width:100%;border:0;border-radius:999px;padding:16px;background:#AEF20A;color:#151715!important;font-weight:700;font-size:1.05rem;margin:14px 0 0}
.ob-btn.second{background:var(--f);color:var(--t)!important}.ob-btn.danger{background:none;border:1px solid var(--warn);color:var(--warn)!important}
.ob-vide{text-align:center;color:var(--d);padding:20px 0}
.ob-grand{display:flex;flex-direction:column;align-items:center;gap:10px}.ob-grand>em{font-style:normal;font-weight:700}
.ob-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ob-duo .ob-carte{margin:0 0 12px}.ob-duo strong{font-size:1.3rem}
.ob-graph{display:flex;align-items:flex-end;justify-content:space-around;height:120px;gap:6px}
.ob-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;flex:1;gap:3px}
.ob-col i{display:block;width:26px;border-radius:999px;background:#AEF20A}.ob-col i.ob-zero{background:var(--piste)}
.ob-col em{font-style:normal;font-size:.7rem;color:var(--d)}.ob-col small{font-size:.8rem}
.ob-etapes{list-style:none;margin:0;padding:0}.ob-etapes li{display:flex;align-items:center;gap:10px;padding:5px 0}
.ob-case{width:18px;height:18px;border-radius:4px;border:1.5px solid var(--d);flex:none}
.ob-note{color:var(--d);margin:0}
.ob-maj label,.ob-form label,.ob-lab{display:block;color:var(--d);margin:14px 0 6px;font-size:.95rem}
.ob-rang{display:flex;gap:10px;align-items:center}.ob-rond2{width:46px;height:46px;border-radius:50%;border:0;background:var(--f);font-size:1.4rem;flex:none}
.ob input[type=text],.ob input[type=date],.ob select{width:100%;box-sizing:border-box;font:inherit;border:0;border-radius:16px;background:var(--f);color:var(--t);padding:14px 16px}
.ob-maj input{text-align:center}
.ob-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px}.ob-actions .ob-btn{margin:0}
.ob-modeles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:6px}
.ob-modeles button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 4px;border-radius:18px;border:2px solid transparent;background:var(--c);font-weight:700}
.ob-modeles button span{font-size:1.5rem}.ob-modeles button[aria-pressed=true],.ob-choix[aria-pressed=true]{border-color:#AEF20A}
.ob-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ob-choix{display:block;width:100%;text-align:left;border:2px solid transparent;border-radius:18px;background:var(--c);padding:12px 14px;margin-bottom:8px}.ob-choix strong{display:block}
.ob-indice{background:var(--c);border-radius:16px;padding:12px 14px;font-weight:600;margin:14px 0 0}
.ob-err{color:var(--warn);min-height:1.2em;margin:8px 0 0}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;
    document.head.appendChild(s);
  }

  function afficher(el) {
    css();
    el.innerHTML = '<div class="ob"></div>';
    const racine = el.firstChild;
    const liste = () => DB.liste('objectifs');
    let derniere = '';
    const trouver = id => liste().find(x => String(x.id) === String(id));
    const dessiner = () => {
      const o = ecran === 'detail' ? trouver(sel) : null;
      if (ecran === 'detail' && !o) ecran = 'liste';
      racine.innerHTML = ecran === 'form' ? vueForm() : ecran === 'detail' ? vueDetail(o) : vueListe();
      if (ecran === 'liste') racine.removeAttribute('data-sous'); else racine.setAttribute('data-sous', ecran);
      const cle = ecran + '|' + (ecran === 'detail' ? sel : ''); if (cle !== derniere) { derniere = cle; window.scrollTo(0, 0); }
    };
    const lireForm = () => {
      const g = id => racine.querySelector('#' + id);
      if (!g('ob-titre')) return;
      form.titre = g('ob-titre').value; form.cible = g('ob-cible').value; form.fin = g('ob-fin').value || form.fin;
      if (g('ob-unite')) form.unite = g('ob-unite').value;
      if (g('ob-compte')) form.compte = g('ob-compte').value;
    };
    const noter = (o, delta) => { o.actuel = Math.max(0, Math.round(((Number(o.actuel) || 0) + delta) * 100) / 100); (o.journal = o.journal || []).push({ d: aujourdhui(), v: delta }); };
    const sauver = texte => { if (DB.enregistrer() && texte) message(texte); };

    racine.onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const a = b.dataset.a, o = b.dataset.id ? trouver(b.dataset.id) : null;
      if (a === 'onglet') { onglet = b.dataset.v; }
      else if (a === 'ouvrir' && o) { ecran = 'detail'; sel = o.id; }
      else if (a === 'retour') { ecran = 'liste'; }
      else if (a === 'nouveau') { form = defautsForm(MODELES[0]); ecran = 'form'; }
      else if (a === 'modele') { form = defautsForm(modeleDe(b.dataset.v)); }
      else if (a === 'suivi') { lireForm(); form.suivi = b.dataset.v; }
      else if (a === 'modifier' && o) { form = { id: o.id, modele: o.modele || 'libre', titre: o.titre, cible: o.cible, unite: o.unite || '', fin: finDe(o), suivi: o.suivi || 'main', source: o.source || '', compte: o.compte || '' }; ecran = 'form'; }
      else if (a === 'plus' && o) { noter(o, 1); sauver(); }
      else if (a === 'moins' && o) { noter(o, -1); sauver(); }
      else if (a === 'enregval' && o) {
        const n = Math.max(0, nb(racine.querySelector('#ob-val').value)), d = n - (Number(o.actuel) || 0);
        if (d) noter(o, d); sauver('Enregistré');
      }
      else if (a === 'sup' && o) { if (!confirm('Supprimer cet objectif ?')) return; DB.data.objectifs = liste().filter(x => x.id !== o.id); sauver('Objectif supprimé'); ecran = 'liste'; }
      else return;
      dessiner();
    };
    racine.oninput = e => {
      if (ecran !== 'form') return;
      lireForm();
      const i = racine.querySelector('#ob-indice'); if (i) i.textContent = '💡 ' + indice(form);
    };
    racine.onchange = e => { if (ecran === 'form' && e.target.id === 'ob-compte') lireForm(); };
    racine.onsubmit = e => {
      e.preventDefault(); lireForm();
      const f = form, m = modeleDe(f.modele), err = racine.querySelector('#ob-err'), cible = nb(f.cible), titre = f.titre.trim();
      if (!titre) { err.textContent = 'Donne un nom à ton objectif.'; racine.querySelector('#ob-titre').focus(); return; }
      if (!(cible > 0)) { err.textContent = 'La cible doit être un nombre supérieur à 0.'; racine.querySelector('#ob-cible').focus(); return; }
      if (!f.fin || f.fin < aujourdhui()) { err.textContent = 'Choisis une date limite à venir.'; racine.querySelector('#ob-fin').focus(); return; }
      const auto = f.suivi === 'auto' && !!m.source, cs = comptes();
      if (auto && m.source === 'epargne' && !cs.length) { err.textContent = 'Aucune carte trouvée : ouvre « Finances » ou choisis « À la main ».'; return; }
      const compte = auto && m.source === 'epargne' ? (f.compte || cs[0].id) : '';
      let unite = f.unite.trim();
      if (compte) unite = (cs.find(c => c.id === compte) || {}).devise || dev();
      const champs = { titre, cible, unite, fin: f.fin, suivi: auto ? 'auto' : 'main', source: auto ? m.source : '', compte };
      if (f.id) Object.assign(trouver(f.id), champs);
      else { const o = { id: Date.now(), actuel: 0, modele: f.modele, ico: m.ico, debut: AN_DEBUT, journal: [], ...champs }; liste().push(o); sel = o.id; }
      sauver(f.id ? 'Objectif modifié' : 'Objectif créé');
      ecran = f.id ? 'detail' : 'liste'; onglet = 'cours'; if (f.id) sel = f.id;
      dessiner();
    };
    ecran = 'liste'; onglet = 'cours'; dessiner();
  }

  registerModule({ id: 'objectifs', titre: 'Objectifs 2027', parent: 'personnel', ordre: 10, afficher });
})();
