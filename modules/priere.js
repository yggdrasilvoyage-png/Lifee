/* Rubrique Prière. Données : DB.liste('priere') = {date, p, h, retard}. Horaires : api.aladhan.com (méthode 19 = Algérie), gardés pour le hors-ligne. */
(function () {
  const NOMS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], SEUIL = 15; // « en retard » au-delà de SEUIL minutes
  const LIEU = 'latitude=36.133&longitude=4.673&method=19&timezonestring=Africa/Algiers'; // Medjana
  let chrono = null, essaye = {}, vue = 'jour';
  const st = document.createElement('style');
  st.textContent = `.pr-haut{position:relative;margin:-20px -18px 0;padding:16px 18px 48px;color:#fff;text-align:center;text-shadow:0 1px 6px rgba(0,0,0,.6);background:linear-gradient(rgba(8,12,18,.45),rgba(8,12,18,.6)),url(img/priere-fond.jpg) center/cover #3a4a5a}
.pr-haut a{position:absolute;left:18px;top:14px;width:42px;height:42px;border-radius:50%;border:1px solid #fff;color:#fff;text-decoration:none;display:grid;place-items:center}
.pr-haut h1{font-size:1.2rem;line-height:42px}.pr-haut p{color:#fff}.pr-haut b{display:block;font-size:3rem;line-height:1.1}
.pr-cadran{position:relative;max-width:320px;margin:8px auto 0}.pr-cadran svg{display:block;width:100%}.pr-cadran div{position:absolute;left:0;right:0;bottom:0}
.pr-feuille{position:relative;margin:-28px -18px 0;background:#fff;border-radius:30px 30px 0 0;padding:18px}
.pr-l{display:flex;align-items:center;gap:12px;background:#F6F7F4;border-radius:20px;padding:12px 14px;margin-bottom:10px}
.pr-l>div{flex:1}.pr-l small{display:block;color:var(--doux)}
.pr-l button{font:inherit;font-weight:600;border:0;border-radius:999px;padding:9px 14px;background:#AEF20A;color:#141414;cursor:pointer}
.pr-l button:disabled{background:#E4E6E0;color:#6E736B}
.pr-l .pr-tard{background:#FCE7E3;color:#A82F2A}.pr-l .pr-autre{background:none;padding:2px 0;font-size:.8rem;font-weight:400;text-decoration:underline;color:var(--doux)}
.pr-bilan{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;margin:18px 0}
.pr-bilan div{background:#F6F7F4;border-radius:18px;padding:10px}.pr-bilan b{display:block;font-size:1.5rem}.pr-bilan small{color:var(--doux)}
.pr-grille{display:grid;grid-template-columns:70px repeat(7,1fr);gap:8px 4px;align-items:center;text-align:center;font-size:.8rem}
.pr-grille i{width:24px;height:24px;border-radius:50%;margin:auto;background:#E4E6E0;display:grid;place-items:center;font-style:normal;font-weight:700}
.pr-grille i.ok{background:#AEF20A}.pr-grille i.tard{background:#F2A93B}.pr-grille i.non{background:#C9403A;color:#fff}`;
  document.head.appendChild(st);

  const decale = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return ymd(x); };
  const quand = (d, h) => new Date(d + 'T' + h);
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const cache = () => DB.data.priereHoraires || (DB.data.priereHoraires = {});
  const horaires = d => cache()[d.slice(0, 7)]?.[d];
  const trouve = (d, p) => DB.liste('priere').find(x => x.date === d && x.p === p);

  async function charger(d, el) {
    const mois = d.slice(0, 7);
    if (cache()[mois] || essaye[mois]) return;
    essaye[mois] = true;
    try {
      const r = await fetch(`https://api.aladhan.com/v1/calendar/${+d.slice(0, 4)}/${+d.slice(5, 7)}?${LIEU}`);
      const j = await r.json(), m = {};
      j.data.forEach(x => { const [jj, mm, aa] = x.date.gregorian.date.split('-'); m[`${aa}-${mm}-${jj}`] = NOMS.map(n => x.timings[n].slice(0, 5)); });
      if (!m[d]) throw new Error('réponse');
      cache()[mois] = m;
      Object.keys(cache()).sort().slice(0, -3).forEach(k => delete cache()[k]);
      DB.enregistrer();
    } catch (e) { essaye[mois] = 'echec'; }
    if (location.hash === '#priere') afficher(el);
  }

  function noter(date, p, moment, el) {
    const prevu = quand(date, horaires(date)[p]);
    if (moment < prevu) return message("Ce n'est pas encore l'heure de cette prière.");
    if (moment > new Date()) return message('Cette heure est dans le futur.');
    DB.liste('priere').push({ date, p, h: hhmm(moment), retard: Math.round((moment - prevu) / 60000) });
    DB.enregistrer(); afficher(el);
  }

  function afficher(el) {
    clearTimeout(chrono);
    const now = new Date(), auj = aujourdhui();
    charger(auj, el);
    // Avant le Fajr, on reste sur la journée d'hier (pour pouvoir noter l'Isha après minuit).
    const th = horaires(auj), jour = th && now < quand(auj, th[0]) ? decale(auj, -1) : auj;
    charger(jour, el);
    const h = horaires(jour);
    let cadran = '<p>' + (essaye[auj.slice(0, 7)] === 'echec' ? 'Horaires indisponibles. Vérifie ta connexion puis rouvre la page.' : 'Chargement des horaires…') + '</p>';
    if (th) {
      let d = auj, i = th.findIndex(x => quand(auj, x) > now);
      if (i < 0) { d = decale(auj, 1); i = 0; charger(d, el); }
      const heure = horaires(d)?.[i];
      if (heure) {
        const min = Math.ceil((quand(d, heure) - now) / 60000), part = Math.max(0, 1 - min / 480);
        const traits = [...Array(46)].map((_, k) => { const a = Math.PI * (1 - k / 45), c = Math.cos(a), s = Math.sin(a);
          return `<line x1="${160 + 130 * c}" y1="${160 - 130 * s}" x2="${160 + 150 * c}" y2="${160 - 150 * s}" stroke="${k / 45 <= part ? '#AEF20A' : 'rgba(255,255,255,.45)'}" stroke-width="2.5"/>`; }).join('');
        cadran = `<div class="pr-cadran"><svg viewBox="0 0 320 165" aria-hidden="true">${traits}</svg><div><p>Medjana · ${NOMS[i]}</p><b>${heure}</b><p>dans ${min >= 60 ? Math.floor(min / 60) + ' h ' : ''}${min % 60} min</p></div></div>`;
      }
    }
    const lignes = NOMS.map((n, p) => {
      const fait = trouve(jour, p), pret = h && now >= quand(jour, h[p]);
      const droite = fait ? `<button data-annuler="${p}" class="${fait.retard > SEUIL ? 'pr-tard' : ''}">+${fait.retard < 60 ? fait.retard + ' min' : Math.floor(fait.retard / 60) + ' h ' + fait.retard % 60}</button>`
        : `<button data-prie="${p}" ${pret ? '' : 'disabled'}>J'ai prié</button>`;
      return `<div class="pr-l"><div><strong>${n}</strong> ${h ? h[p] : '--:--'}<small>${fait ? 'Prié à ' + fait.h : pret ? 'En attente' : 'Pas encore l’heure'}</small>${!fait && pret ? `<button class="pr-autre" data-autre="${p}">J'ai prié à une autre heure</button>` : ''}</div>${droite}</div>`;
    }).join('');
    const tout = DB.liste('priere'), debut = tout.map(x => x.date).sort()[0];
    const sept = [...Array(7)].map((_, k) => decale(jour, k - 6));
    let ok = 0, tard = 0, non = 0;
    const etats = NOMS.map((n, p) => sept.map(d => {
      const f = trouve(d, p);
      if (f) { if (f.retard > SEUIL) { tard++; return ['tard', '!', 'en retard']; } ok++; return ['ok', '✓', 'à l’heure']; }
      if (debut && d >= debut && d < jour) { non++; return ['non', '✕', 'manquée']; }
      return ['', '', 'non notée'];
    }));
    const duJour = tout.filter(x => x.date === jour);
    el.innerHTML = `<div class="pr-haut"><a href="#bienetre" aria-label="Retour">←</a><h1>Prière</h1><button type="button" class="pr-defi" onclick="ouvrirDefiPriere()">🌙 Défi du jour</button>${cadran}<p>${duJour.length} prière${duJour.length > 1 ? 's' : ''} sur 5 · ${esc(dateLongue(jour + 'T12:00'))}</p></div>
      <div class="pr-feuille">${lignes}
      <h2>Mon suivi (7 jours)</h2>
      <div class="pr-bilan"><div><b>${ok}</b><small>À l'heure</small></div><div><b>${tard}</b><small>En retard</small></div><div><b>${non}</b><small>Manquées</small></div></div>
      <div class="pr-grille"><span></span>${sept.map(d => `<span>${'DLMMJVS'[new Date(d + 'T12:00').getDay()]}</span>`).join('')}
      ${NOMS.map((n, p) => `<strong>${n}</strong>` + etats[p].map(([c, s, t]) => `<i class="${c}" role="img" aria-label="${t}">${s}</i>`).join('')).join('')}</div>
      <p style="margin-top:14px">Retard moyen du jour : <strong>${duJour.length ? Math.round(duJour.reduce((s, x) => s + x.retard, 0) / duJour.length) + ' min' : '—'}</strong></p></div>`;
    el.querySelectorAll('[data-prie]').forEach(b => b.onclick = () => noter(jour, +b.dataset.prie, new Date(), el));
    el.querySelectorAll('[data-autre]').forEach(b => b.onclick = () => {
      const p = +b.dataset.autre, s = prompt('À quelle heure as-tu prié ? (ex. 13:05)', hhmm(new Date()));
      if (s === null) return;
      const m = s.trim().match(/^([01]?\d|2[0-3])[:h]([0-5]\d)$/);
      if (!m) return message('Écris l’heure comme ceci : 13:05');
      const t = m[1].padStart(2, '0') + ':' + m[2];
      noter(jour, p, quand(p === 4 && t < '12:00' ? decale(jour, 1) : jour, t), el);
    });
    el.querySelectorAll('[data-annuler]').forEach(b => b.onclick = () => {
      if (!confirm('Annuler cette prière ?')) return;
      tout.splice(tout.indexOf(trouve(jour, +b.dataset.annuler)), 1); DB.enregistrer(); afficher(el);
    });
    chrono = setTimeout(() => { if (location.hash === '#priere') afficher(el); }, 30000);
  }
  window.addEventListener('online', () => { essaye = {}; });
  registerModule({ id: 'priere', titre: 'Prière', parent: 'bienetre', sansRetour: true, ordre: 30, afficher });
})();
