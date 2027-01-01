/* Module Sommeil. Données : DB.liste('sommeil') = [{ id, date:'2026-12-30', coucher:'23:30', reveil:'07:00', minutes:450, note:1 à 5 }]
   - date = le jour du réveil ; une seule nuit par date.
   - Objectif d'heures : DB.data.reglages.objectifSommeil (8 par défaut).
   Conçu d'après docs/sommeil-design.md. */
(function () {
  const pad = n => String(n).padStart(2, '0');
  const date = j => new Date(j + 'T12:00');
  const plus = (j, n) => { const d = date(j); d.setDate(d.getDate() + n); return ymd(d); };
  const hm = m => { m = Math.round(m); return Math.floor(m / 60) + ' h ' + pad(m % 60); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const court = j => cap(date(j).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''));
  const longue = j => cap(date(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));

  /* --- Données et calculs --- */
  const nuits = () => DB.liste('sommeil').filter(n => n && n.date && Number(n.minutes) > 0);
  const duJour = j => nuits().find(n => n.date === j);
  const objectifH = () => { const v = Number(DB.data.reglages.objectifSommeil); return v >= 4 && v <= 14 ? v : 8; };
  /* Durée entre le coucher et le réveil, en minutes (modulo 24 h). 0 si les deux heures sont identiques. */
  const dureeMin = (c, r) => {
    const [ch, cm] = c.split(':').map(Number), [rh, rm] = r.split(':').map(Number);
    return ((rh * 60 + rm) - (ch * 60 + cm) + 1440) % 1440;
  };
  const sept = fin => [...Array(7)].map((_, k) => plus(fin, k - 6));            // les 7 jours qui se terminent à "fin"
  const moyenne = jours => { const l = jours.map(duJour).filter(Boolean); return l.length ? l.reduce((s, n) => s + Number(n.minutes), 0) / l.length : null; };

  /* --- Durée conseillée selon l'âge (AASM, National Sleep Foundation) --- */
  const age = () => {
    const n = DB.data.profil?.naissance; if (!n) return null;
    const d = new Date(n), t = new Date(); let a = t.getFullYear() - d.getFullYear();
    if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) a--;
    return a > 0 ? a : null;
  };
  const conseil = () => { const a = age(); return a && a < 14 ? [9, 11] : a && a < 18 ? [8, 10] : a >= 65 ? [7, 8] : [7, 9]; };
  const pourAge = () => age() ? `à ${age()} ans` : 'aux adultes';
  function avertissement(n) {
    if (!n) return '';
    const [mini_, maxi] = conseil(), m = Number(n.minutes);
    if (m > maxi * 60) return `<div class="sm-alerte rouge" role="alert"><b>⚠️ Tu as trop dormi</b><p>${hm(m)}, soit ${ecart(m - maxi * 60)} de plus que le maximum conseillé ${pourAge()} (${maxi} h). Une fois de temps en temps, ce n’est pas grave.</p></div>`;
    if (m < mini_ * 60) return `<div class="sm-alerte ${m < (mini_ - 1) * 60 ? 'rouge' : 'orange'}" role="alert"><b>⚠️ Tu n’as pas assez dormi</b><p>${hm(m)}, il te manque ${ecart(mini_ * 60 - m)} pour le minimum conseillé (${mini_} h).${n.date === aujourdhui() ? ' Essaie de te coucher plus tôt ce soir.' : ''}</p></div>`;
    return '';
  }
  const ecart = m => m < 60 ? m + ' min' : hm(m);

  /* --- « Je vais dormir » : on garde seulement l'heure du clic (DB.data.dodo), le compteur continue même appli fermée --- */
  const heure = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
  const heureFR = d => heure(d).replace(':', ' h ');
  const chrono = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return pad(Math.floor(t / 3600)) + ':' + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60); };
  let minuteur;
  function ecranNuit(r) {
    const debut = new Date(DB.data.dodo), [a, b] = conseil();
    const apres = h => heureFR(new Date(debut.getTime() + h * 3600000));
    r.innerHTML = `<h1>Sommeil</h1><div class="sm-nuit"><div class="lune" aria-hidden="true">🌙</div><p>Bonne nuit. Tu dors depuis</p>
      <div class="sm-chrono" role="timer">${chrono(Date.now() - DB.data.dodo)}</div>
      <p>Couché à ${heureFR(debut)}<br>Réveil conseillé entre ${apres(a)} et ${apres(b)}</p>
      <button class="sm-btn" data-act="reveil">☀️ Je me suis réveillé</button>
      <button class="sm-lien" data-act="annuler-dodo">Annuler (je ne dors pas)</button></div>`;
    minuteur = setInterval(() => {
      const c = r.querySelector('.sm-chrono');
      if (!r.isConnected || !c || !DB.data.dodo) return clearInterval(minuteur);
      c.textContent = chrono(Date.now() - DB.data.dodo);
    }, 1000);
  }
  function reveil(r) {
    const debut = new Date(DB.data.dodo), fin = new Date(), min = Math.round((fin - debut) / 60000);
    const auj = aujourdhui(), liste = DB.liste('sommeil'), ancienne = liste.find(x => x.date === auj);
    const finir = () => { delete DB.data.dodo; DB.enregistrer(); jour = auj; animer = true; dessiner(r); window.scrollTo(0, 0); };
    if (min < 1) { message('Moins d’une minute : rien à enregistrer.'); return finir(); }
    /* Bouton oublié : on propose de corriger l'heure avant d'enregistrer */
    if (min > 840) {
      message('Plus de 14 h : corrige l’heure du réveil.');
      forme = { coucher: heure(debut), reveil: heure(fin) }; return finir();
    }
    if (ancienne && min < 180) { ancienne.minutes = Number(ancienne.minutes) + min; message('Sieste ajoutée à ta journée'); return finir(); }
    if (ancienne && !confirm('Une nuit est déjà notée aujourd’hui. La remplacer ?')) return finir();
    if (ancienne) liste.splice(liste.indexOf(ancienne), 1);
    liste.push({ id: Date.now(), date: auj, coucher: heure(debut), reveil: heure(fin), minutes: min, note: 0 });
    message('Nuit enregistrée'); finir();
  }

  /* --- État de l'écran --- */
  let jour, forme, reglages, animer;
  function initial() {
    const auj = aujourdhui(), dernier = [...nuits()].sort((a, b) => b.date.localeCompare(a.date))[0];
    jour = duJour(auj) ? auj : (dernier ? dernier.date : auj);
    forme = null; reglages = false; animer = true;
  }

  /* --- Dessin --- */
  const IC = {
    etoile: '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    lit: '<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
    onde: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    lune: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    roue: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  const mini = (ic, lib, val, plusHtml = '') =>
    `<div class="sm-mini"><span class="ic">${SVG(IC[ic], 18)}</span><div><small>${lib}</small><strong>${val}</strong>${plusHtml}</div></div>`;

  function anneau(n, objMin) {
    const C = 2 * Math.PI * 100, part = n ? Math.min(1, n.minutes / objMin) : 0, len = part * C;
    const h = n ? Math.floor(n.minutes / 60) : '—', mn = n ? (n.minutes % 60) + ' min' : '';
    const lib = n ? `${hm(n.minutes)} dormies sur ${hm(objMin)}` : 'Aucune nuit enregistrée pour ce jour';
    return `<div class="sm-anneau" role="img" aria-label="${esc(lib)}">
      <svg viewBox="0 0 250 250" aria-hidden="true">
        <circle cx="125" cy="125" r="100" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="26"/>
        ${len > 0 ? `<circle class="${animer ? 'anime' : ''}" cx="125" cy="125" r="100" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 125 125)"/>` : ''}
        <circle cx="125" cy="25" r="19" fill="#fff"/>
        <path d="M130 17a9 9 0 1 0 5 15 7 7 0 0 1-5-15z" fill="#202020" transform="translate(-4 0)"/>
      </svg>
      <div class="centre"><b>${h}${n ? '<small>h</small>' : ''}</b><span>${mn}</span></div></div>`;
  }

  function graphique(jours, objMin) {
    const mins = jours.map(j => (duJour(j) || {}).minutes || 0), max = Math.max(objMin, ...mins);
    const base = 120, haut = 100, yObj = base - objMin / max * haut;
    const barres = jours.map((j, i) => {
      const m = mins[i], x = 6 + i * 45, h = m / max * haut;
      const coul = j === jour ? '#AEF20A' : m >= objMin ? '#AEF20A' : m >= objMin * .85 ? '#9fdcff' : '#ffe9a0';
      return (m ? `<rect x="${x}" y="${(base - h).toFixed(1)}" width="30" height="${h.toFixed(1)}" rx="9" fill="${coul}"/>`
               : `<rect x="${x + 9}" y="${base - 3}" width="12" height="3" rx="1.5" fill="rgba(255,255,255,.25)"/>`)
        + `<text x="${x + 15}" y="140" text-anchor="middle" font-size="11" fill="#A6A6A2">${court(j)}</text>`;
    }).join('');
    const lib = 'Durée de sommeil des 7 derniers jours : ' + jours.map((j, i) => court(j) + ' ' + (mins[i] ? hm(mins[i]) : 'rien')).join(', ') + '. Objectif ' + hm(objMin) + '.';
    return `<svg viewBox="0 0 320 146" role="img" aria-label="${esc(lib)}">
      <line x1="0" x2="320" y1="${yObj.toFixed(1)}" y2="${yObj.toFixed(1)}" stroke="#ff9a7a" stroke-width="2" stroke-dasharray="6 5"/>${barres}</svg>`;
  }

  function formulaire() {
    const auj = aujourdhui(), n = forme.id ? nuits().find(x => x.id === forme.id) : null;
    const prec = [...nuits()].sort((a, b) => b.date.localeCompare(a.date))[0];
    const d = n ? n.date : (jour <= auj ? jour : auj);
    const c = n ? n.coucher : forme.coucher || (prec ? prec.coucher : '23:00'), v = n ? n.reveil : forme.reveil || (prec ? prec.reveil : '07:00');
    const note = n ? Number(n.note) || 3 : 3;
    return `<form class="sm-form" id="sm-form" novalidate>
      <h2>${n ? 'Modifier la nuit' : 'Enregistrer ma nuit'}</h2>
      <label for="sm-date">Date du réveil</label><input id="sm-date" type="date" max="${auj}" value="${esc(d)}">
      <div class="sm-2">
        <div><label for="sm-c">Coucher</label><input id="sm-c" type="time" value="${esc(c)}"></div>
        <div><label for="sm-r">Réveil</label><input id="sm-r" type="time" value="${esc(v)}"></div>
      </div>
      <p class="sm-q" id="sm-note-l">Repos ressenti</p>
      <div class="sm-notes" role="group" aria-labelledby="sm-note-l">${[1, 2, 3, 4, 5].map(k =>
        `<button type="button" data-act="note" data-note="${k}" aria-pressed="${k === note}" aria-label="${k} sur 5">${k}</button>`).join('')}</div>
      <button class="sm-btn" type="submit">Enregistrer</button>
      <button class="sm-lien" type="button" data-act="annuler">Annuler</button>
    </form>`;
  }

  function dessiner(r) {
    clearInterval(minuteur);
    if (DB.data.dodo) return ecranNuit(r);
    const auj = aujourdhui(), objH = objectifH(), objMin = objH * 60;
    const jours = sept(auj), n = duJour(jour);
    const m7 = moyenne(jours), m7avant = moyenne(sept(plus(auj, -7)));
    const dette = jours.map(duJour).filter(Boolean).reduce((s, x) => s + Math.max(0, objMin - Number(x.minutes)), 0);
    const vide = !nuits().length;
    let variation = '';
    if (m7 !== null && m7avant !== null) {
      const p = Math.round((m7 - m7avant) / m7avant * 100);
      variation = p === 0 ? '<span class="sm-var">stable</span>' : `<span class="sm-var ${p > 0 ? 'h' : 'b'}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)} %</span>`;
    }
    const surCoul = n ? Math.min(100, Math.round(n.minutes / objMin * 100)) + ' %' : '—';

    r.innerHTML = `
      <div class="sm-titre"><h1>Sommeil</h1>
        <button class="sm-rond" data-act="reglages" aria-label="Régler l'objectif de sommeil" aria-expanded="${reglages}">${SVG(IC.roue, 20)}</button></div>
      ${reglages ? `<div class="sm-reg"><label for="sm-obj">Objectif de sommeil (heures par nuit)</label>
        <input id="sm-obj" type="number" min="4" max="14" step="0.5" inputmode="decimal" value="${objH}"></div>` : ''}

      <div class="sm-soir"><b>Prêt pour la nuit ?</b><p>Conseillé ${pourAge()} : ${conseil().join(' à ')} h${age() ? '' : ' (ajoute ta date de naissance dans ton profil)'}</p>
        <button class="sm-btn vert" data-act="dormir">🌙 Je vais dormir</button></div>
      ${avertissement(n)}

      ${anneau(n, objMin)}
      <p class="sm-heures">${n ? `${longue(n.date)}<br>Coucher ${esc(n.coucher)} · Réveil ${esc(n.reveil)}${n.note ? ' · Repos ' + esc(n.note) + '/5' : ''}`
        : vide ? 'Aucune nuit enregistrée pour l\'instant.<br>Ajoute la première avec le bouton ci-dessous.'
        : `${longue(jour)}<br>Pas de nuit enregistrée ce jour-là.`}</p>
      ${n ? `<div class="sm-actions"><button class="sm-lien" data-act="modifier">Modifier</button><button class="sm-lien sup" data-act="supprimer">Supprimer</button></div>` : ''}

      <h2>7 derniers jours</h2>
      <div class="sm-jours" role="group" aria-label="Choisir un jour">${jours.map(j =>
        `<button data-act="jour" data-j="${j}" aria-pressed="${j === jour}"><small>${court(j)}</small>${Number(j.slice(8))}${duJour(j) ? '<i></i>' : ''}</button>`).join('')}</div>

      <h2>Résumé</h2>
      <div class="sm-resume">
        ${mini('etoile', 'Note de la nuit', surCoul)}
        ${mini('lit', 'Durée', n ? hm(n.minutes) : '—')}
        ${mini('onde', 'Moyenne 7 jours', m7 !== null ? hm(m7) : '—', variation)}
        ${mini('lune', 'Dette de sommeil', m7 !== null ? hm(dette) : '—')}
      </div>

      <h2>Cette semaine</h2>
      <div class="sm-carte"><p class="sm-leg"><span></span>Objectif ${hm(objMin).replace(' 00', '')}</p>${graphique(jours, objMin)}</div>

      ${forme ? formulaire() : `<button class="sm-btn" data-act="ouvrir">+ Enregistrer ${n ? 'une autre nuit' : 'ma nuit'}</button>`}`;
    animer = false;
    if (forme) r.querySelector('#sm-form').scrollIntoView({ block: 'nearest' });
  }

  /* --- Actions --- */
  function enregistrer(r) {
    const f = r.querySelector('#sm-form'), liste = DB.liste('sommeil');
    const d = f.querySelector('#sm-date').value, c = f.querySelector('#sm-c').value, v = f.querySelector('#sm-r').value;
    const note = Number(f.querySelector('[data-note][aria-pressed="true"]')?.dataset.note) || 3;
    if (!d) return message('Choisis une date.');
    if (d > aujourdhui()) return message("Cette date n'est pas encore arrivée.");
    if (!c || !v) return message("Entre l'heure de coucher et l'heure de réveil.");
    const min = dureeMin(c, v);
    if (!min) return message('Le coucher et le réveil sont à la même heure.');
    if (min > 840 && !confirm('Cette nuit dépasse 14 h. La garder ?')) return;
    const autre = liste.find(x => x.date === d && x.id !== forme.id);
    if (autre && !confirm('Une nuit existe déjà à cette date. La remplacer ?')) return;
    if (autre) liste.splice(liste.indexOf(autre), 1);
    const actuelle = forme.id && liste.find(x => x.id === forme.id);
    if (actuelle) Object.assign(actuelle, { date: d, coucher: c, reveil: v, minutes: min, note });
    else liste.push({ id: Date.now(), date: d, coucher: c, reveil: v, minutes: min, note });
    if (!DB.enregistrer()) return;
    message(actuelle ? 'Nuit modifiée' : 'Nuit enregistrée');
    jour = d; forme = null; animer = true; dessiner(r);
  }

  function agir(r, e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'dormir') { DB.data.dodo = Date.now(); if (DB.enregistrer()) { forme = null; dessiner(r); window.scrollTo(0, 0); } }
    else if (a === 'reveil') reveil(r);
    else if (a === 'annuler-dodo') { delete DB.data.dodo; DB.enregistrer(); dessiner(r); }
    else if (a === 'jour') { jour = b.dataset.j; animer = true; dessiner(r); }
    else if (a === 'ouvrir') { forme = {}; dessiner(r); }
    else if (a === 'modifier') { forme = { id: duJour(jour).id }; dessiner(r); }
    else if (a === 'annuler') { forme = null; dessiner(r); }
    else if (a === 'reglages') { reglages = !reglages; dessiner(r); }
    else if (a === 'note') { r.querySelectorAll('[data-note]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (a === 'supprimer') {
      if (!confirm('Supprimer cette nuit ?')) return;
      const l = DB.liste('sommeil'), i = l.findIndex(x => x.id === duJour(jour).id);
      if (i >= 0) l.splice(i, 1);
      DB.enregistrer(); message('Nuit supprimée'); dessiner(r);
    }
  }

  /* --- Style (injecté une seule fois, uniquement pour cette rubrique) --- */
  function css() {
    if (document.getElementById('css-sommeil')) return;
    const s = document.createElement('style'); s.id = 'css-sommeil';
    s.textContent = `
body:has(.sm){background:#000000 linear-gradient(180deg,#202020 0,#101010 240px,#0A0A0A 520px,#000000 100%) no-repeat;color-scheme:dark}
body:has(.sm) .retour{color:#A6A6A2}
.sm{color:#fff}
.sm p{color:#A6A6A2}
.sm h1{margin:0}
.sm h2{margin:22px 0 10px}
.sm :focus-visible{outline:3px solid #fff;outline-offset:2px}
.sm button{font:inherit;color:inherit;cursor:pointer}
.sm-titre{display:flex;justify-content:space-between;align-items:center}
.sm-rond{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);display:grid;place-items:center}
.sm-reg{background:rgba(255,255,255,.08);border-radius:22px;padding:4px 16px 16px;margin-top:10px}
.sm input{width:100%;font:inherit;padding:12px 14px;border:1px solid rgba(255,255,255,.22);border-radius:14px;background:rgba(255,255,255,.08);color:#fff;min-height:48px}
.sm label{color:#fff}
.sm-anneau{position:relative;width:250px;height:250px;margin:8px auto 4px}
.sm-anneau svg{width:250px;height:250px;display:block}
.sm-anneau .centre{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.sm-anneau b{font-size:3.6rem;font-weight:500;line-height:1}
.sm-anneau b small{font-size:1.1rem;margin-left:4px;font-weight:500}
.sm-anneau .centre span{font-size:1.15rem;margin-top:4px}
.sm-anneau .anime{animation:sm-arc .8s ease-out}
@keyframes sm-arc{from{stroke-dasharray:0 629}}
@media (prefers-reduced-motion:reduce){.sm-anneau .anime{animation:none}}
.sm-heures{text-align:center;margin-bottom:6px}
.sm-actions{display:flex;justify-content:center;gap:8px}
.sm-lien{border:0;background:none;padding:12px 16px;min-height:44px;font-weight:600;color:#A6A6A2!important;text-decoration:underline}
.sm-lien.sup{color:#ff9a9a!important}
.sm-jours{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.sm-jours button{border:0;background:rgba(255,255,255,.09);border-radius:16px;padding:8px 0;min-height:60px;text-align:center}
.sm-jours small{display:block;font-size:.72rem;color:#A6A6A2}
.sm-jours i{display:block;width:5px;height:5px;border-radius:50%;background:#AEF20A;margin:3px auto 0}
.sm-jours button[aria-pressed="true"]{background:#fff;color:#0A0A0A}
.sm-jours button[aria-pressed="true"] small{color:#202020}
.sm-jours button[aria-pressed="true"] i{background:#202020}
.sm-resume{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sm-mini{background:rgba(255,255,255,.08);border-radius:22px;padding:12px 14px;display:flex;gap:10px;align-items:center;min-width:0}
.sm-mini .ic{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.12)}
.sm-mini small{display:block;color:#A6A6A2;font-size:.78rem;line-height:1.2}
.sm-mini strong{font-size:1.05rem}
.sm-var{margin-left:6px;font-size:.78rem}
.sm-var.h{color:#AEF20A}.sm-var.b{color:#ff9a9a}
.sm-carte{background:rgba(255,255,255,.07);border-radius:26px;padding:14px 14px 8px}
.sm-carte svg{display:block;width:100%;height:auto}
.sm-leg{display:flex;align-items:center;gap:8px;font-size:.8rem;margin-bottom:6px}
.sm-leg span{width:22px;border-top:2px dashed #ff9a7a}
.sm-btn{display:block;width:100%;margin-top:18px;padding:15px;min-height:52px;border-radius:999px;border:0;background:#fff;color:#0A0A0A!important;font-weight:700;text-align:center}
.sm-form{margin-top:18px;background:rgba(255,255,255,.08);border-radius:26px;padding:6px 16px 16px}
.sm-form h2{margin-top:14px}
.sm-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sm-q{margin:14px 0 6px;font-weight:600;color:#fff!important}
.sm-notes{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.sm-notes button{min-height:48px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);font-weight:700}
.sm-notes button[aria-pressed="true"]{background:#AEF20A;border-color:#AEF20A;color:#0A0A0A}
.sm-form .sm-lien{display:block;margin:6px auto 0}
.sm-soir,.sm-alerte{border-radius:24px;padding:16px;margin:12px 0;text-align:center}
.sm-soir{background:rgba(255,255,255,.08)}.sm-soir>b{font-size:1.15rem}.sm-soir p{margin:4px 0 0}
.sm .sm-btn.vert{background:#AEF20A;margin-top:12px}
.sm-alerte{border:2px solid}.sm-alerte p{color:#fff;margin:6px 0 0}.sm-alerte b{font-size:1.1rem}
.sm-alerte.rouge{background:#3a1214;border-color:#ff4d4f}.sm-alerte.rouge b{color:#ff7b7d}
.sm-alerte.orange{background:#38240a;border-color:#ffa726}.sm-alerte.orange b{color:#ffb74d}
.sm-nuit{text-align:center;padding-top:32px}.sm-nuit .lune{font-size:64px}
.sm-chrono{font-size:4rem;font-weight:600;font-variant-numeric:tabular-nums;color:#fff}
.sm-nuit .sm-btn{margin-top:40px}
`;
    document.head.appendChild(s);
  }

  registerModule({
    id: 'sommeil', titre: 'Sommeil', parent: 'bienetre', ordre: 2,
    afficher(el) {
      css(); initial();
      el.innerHTML = '<div class="sm"></div>';
      const r = el.firstChild;
      r.addEventListener('click', e => agir(r, e));
      r.addEventListener('submit', e => { e.preventDefault(); enregistrer(r); });
      r.addEventListener('change', e => {
        if (e.target.id !== 'sm-obj') return;
        const v = Number(e.target.value);
        if (!(v >= 4 && v <= 14)) return message("L'objectif doit être entre 4 h et 14 h.");
        DB.data.reglages.objectifSommeil = v; DB.enregistrer(); message('Objectif enregistré'); dessiner(r);
      });
      dessiner(r);
    }
  });
})();
