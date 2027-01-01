/* Lecteur EPUB, ajouté à la rubrique Livres (modules/livres.js n'est pas modifié).
   Le fichier du livre est gardé dans IndexedDB ; la fiche (titre, progression) reste dans DB.liste('livres')
   avec { epub: true, pages: 100, page: pourcentage lu, pos: { partie, frac } }. */
(function () {
  const livres = () => DB.liste('livres');
  const livre = id => livres().find(l => l.id === id);

  /* --- Stockage des fichiers --- */
  function base(mode, action) {
    return new Promise((ok, ko) => {
      const o = indexedDB.open('lifee-livres', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('fichiers', { keyPath: 'id' });
      o.onerror = () => ko(o.error);
      o.onsuccess = () => {
        const t = o.result.transaction('fichiers', mode), r = action(t.objectStore('fichiers'));
        t.oncomplete = () => { o.result.close(); ok(r.result); };
        t.onabort = t.onerror = () => { o.result.close(); ko(t.error); };
      };
    });
  }

  /* --- Lecture de l'archive (un EPUB est un ZIP) --- */
  function ouvrirZip(tampon) {
    const v = new DataView(tampon), dec = new TextDecoder();
    let fin = tampon.byteLength - 22;
    while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
    if (fin < 0) throw new Error('Ce fichier n’est pas un EPUB');
    const liste = new Map();
    let p = v.getUint32(fin + 16, true);
    for (let i = v.getUint16(fin + 10, true); i > 0; i--) {
      const n = v.getUint16(p + 28, true);
      liste.set(dec.decode(new Uint8Array(tampon, p + 46, n)),
        { methode: v.getUint16(p + 10, true), taille: v.getUint32(p + 20, true), debut: v.getUint32(p + 42, true) });
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    async function octets(nom) {
      const e = liste.get(nom); if (!e) return null;
      const d = e.debut + 30 + v.getUint16(e.debut + 26, true) + v.getUint16(e.debut + 28, true);
      const brut = new Uint8Array(tampon, d, e.taille);
      if (e.methode === 0) return brut;
      if (e.methode !== 8) throw new Error('Compression non prise en charge');
      const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(flux).arrayBuffer());
    }
    return { octets, texte: async nom => { const o = await octets(nom); return o ? dec.decode(o) : ''; } };
  }
  const xml = t => new DOMParser().parseFromString(t, 'application/xml');
  const page = t => {
    let d = new DOMParser().parseFromString(t, 'application/xhtml+xml');
    if (d.getElementsByTagName('parsererror').length) d = new DOMParser().parseFromString(t, 'text/html');
    return d;
  };
  const tous = (d, nom) => [...d.getElementsByTagNameNS('*', nom)];
  function chemin(depuis, href) {
    const bouts = depuis.split('/').slice(0, -1);
    for (const b of decodeURIComponent(href.split('#')[0]).split('/')) {
      if (b === '..') bouts.pop(); else if (b && b !== '.') bouts.push(b);
    }
    return bouts.join('/');
  }

  async function analyser(tampon) {
    const zip = ouvrirZip(tampon);
    const racine = tous(xml(await zip.texte('META-INF/container.xml')), 'rootfile')[0]?.getAttribute('full-path');
    if (!racine) throw new Error('Ce fichier n’est pas un EPUB');
    const opf = xml(await zip.texte(racine));
    const manifeste = new Map(tous(opf, 'item').map(i => [i.getAttribute('id'),
      { href: chemin(racine, i.getAttribute('href') || ''), type: i.getAttribute('media-type') || '', props: i.getAttribute('properties') || '' }]));
    const ordre = tous(opf, 'itemref').map(i => manifeste.get(i.getAttribute('idref'))?.href).filter(Boolean);
    const chiffres = await zip.texte('META-INF/encryption.xml');
    if (chiffres && tous(xml(chiffres), 'CipherReference').some(c => ordre.includes(chemin('', c.getAttribute('URI') || ''))))
      throw new Error('Livre protégé (DRM) : impossible de l’ouvrir');
    const parties = [];
    for (const href of ordre) {
      const d = page(await zip.texte(href)), corps = tous(d, 'body')[0];
      const titre = corps && [...corps.getElementsByTagName('*')].find(e => /^h[1-3]$/i.test(e.localName))?.textContent.trim();
      const len = corps ? corps.textContent.replace(/\s+/g, ' ').trim().length : 0;
      parties.push({ href, titre: (titre || '').slice(0, 60), len: Math.max(len, 200) });
    }
    if (!parties.length) throw new Error('Aucun texte trouvé dans ce livre');
    const meta = nom => tous(opf, nom)[0]?.textContent.trim() || '';
    const idCouv = tous(opf, 'meta').find(m => m.getAttribute('name') === 'cover')?.getAttribute('content');
    const couv = [...manifeste.values()].find(i => i.props.includes('cover-image')) || manifeste.get(idCouv);
    /* Résumé et année, quand le fichier les contient */
    const brut = meta('description');
    const resume = brut ? new DOMParser().parseFromString(brut.replace(/<\/(p|div)>|<br\s*\/?>/gi, '$& '), 'text/html').body.textContent.replace(/\s+/g, ' ').trim().slice(0, 3000) : '';
    const dates = tous(opf, 'date').filter(d => !/modif/i.test(d.getAttribute('opf:event') || d.getAttribute('event') || ''));
    const an = Number(/\d{4}/.exec(dates[0]?.textContent || '')?.[0]);
    const annee = an > 1000 && an <= new Date().getFullYear() ? an : 0;
    return { zip, parties, resume, annee, titre: meta('title'), auteur: meta('creator'), couv: couv?.type.startsWith('image/') ? couv : null };
  }

  function vignette(octets, type) {
    return new Promise(ok => {
      const img = new Image(), url = URL.createObjectURL(new Blob([octets], { type }));
      img.onload = () => {
        const c = document.createElement('canvas'), W = 240, H = 360, e = Math.max(W / img.width, H / img.height);
        c.width = W; c.height = H;
        c.getContext('2d').drawImage(img, (W - img.width * e) / 2, (H - img.height * e) / 2, img.width * e, img.height * e);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .75));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ok(''); };
      img.src = url;
    });
  }

  async function importer(fichier) {
    const tampon = await fichier.arrayBuffer();
    const a = await analyser(tampon);
    const titre = (a.titre || fichier.name.replace(/\.epub$/i, '')).slice(0, 120), auteur = a.auteur.slice(0, 80);
    const deja = livres().find(l => l.epub && l.titre === titre && l.auteur === auteur);
    const id = deja ? deja.id : Date.now();
    await base('readwrite', s => s.put({ id, tampon, parties: a.parties }));
    if (!deja) {
      const photo = a.couv ? await vignette(await a.zip.octets(a.couv.href), a.couv.type) : '';
      const avant = livres();
      DB.data.livres = [...avant, { id, titre, auteur, info: a.resume, annee: a.annee, pages: 100, page: 0, photo, epub: true, pos: { partie: 0, frac: 0 } }];
      if (!DB.enregistrer()) { DB.data.livres = avant; await base('readwrite', s => s.delete(id)); return; }
    }
    else completer_(deja, a);
    message(deja ? 'Livre déjà là : fichier mis à jour' : 'Livre ajouté');
    navigator.storage?.persist?.();
  }

  /* Ajoute résumé et année à la fiche, sans écraser ce que la personne a écrit */
  function completer_(l, a) {
    const cible = livre(l.id); if (!cible) return;
    if (!cible.info || cible.info === 'Livre importé') cible.info = a.resume;
    cible.annee = a.annee;
    DB.enregistrer();
  }
  const nouveau = l => l.epub && !l.page && !l.pos?.partie && !l.pos?.frac;

  /* --- Le lecteur --- */
  const PERMIS = new Set('p h1 h2 h3 h4 h5 h6 div span section article em i strong b u sup sub br hr ul ol li blockquote table tbody thead tr td th figure figcaption small pre code'.split(' '));

  /* On recopie uniquement le texte, la mise en forme simple et les images du livre : aucun script, aucun lien extérieur. */
  async function recopier(source, cible, zip, href, urls) {
    for (const n of source.childNodes) {
      if (n.nodeType === 3) { cible.append(n.textContent); continue; }
      if (n.nodeType !== 1) continue;
      const nom = n.localName.toLowerCase();
      if (['script', 'style', 'iframe', 'object', 'noscript'].includes(nom)) continue;
      if (nom === 'img' || nom === 'image') {
        const src = n.getAttribute('src') || n.getAttribute('xlink:href') || n.getAttribute('href') || '';
        const octets = src && !/^[a-z]+:/i.test(src) ? await zip.octets(chemin(href, src)) : null;
        if (!octets) continue;
        const ext = src.split('.').pop().toLowerCase();
        const url = URL.createObjectURL(new Blob([octets], { type: 'image/' + ({ jpg: 'jpeg', svg: 'svg+xml' }[ext] || ext) }));
        urls.push(url);
        const img = document.createElement('img'); img.src = url; img.alt = n.getAttribute('alt') || '';
        cible.append(img); continue;
      }
      if (PERMIS.has(nom)) { const e = document.createElement(nom); cible.append(e); await recopier(n, e, zip, href, urls); }
      else await recopier(n, cible, zip, href, urls);
    }
  }

  let lecteur = null;

  function fermer() {
    if (!lecteur) return;
    lecteur.sauver?.();
    removeEventListener('pagehide', lecteur.sauver);
    lecteur.urls.forEach(URL.revokeObjectURL);
    lecteur.el.remove();
    removeEventListener('resize', lecteur.redim);
    removeEventListener('keydown', lecteur.touche);
    document.body.style.overflow = '';
    lecteur = null;
    if ((location.hash.slice(1) || 'accueil') === 'livres') naviguer();
  }
  addEventListener('popstate', fermer);
  addEventListener('hashchange', fermer);

  async function lire(id, fiche) {
    let donnees;
    try { donnees = await base('readonly', s => s.get(id)); } catch (e) { console.error(e); }
    if (!donnees) { message('Fichier absent : importe-le à nouveau'); fiche(); return; }
    if (lecteur) return;
    const x = livre(id), parties = donnees.parties, zip = ouvrirZip(donnees.tampon);
    const total = parties.reduce((s, p) => s + p.len, 0);
    const el = document.createElement('div');
    el.className = 'ep'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', x.titre);
    el.innerHTML = `<header><button data-a="sortir">← Livres</button><span><button data-a="reglages" aria-label="Taille du texte et options">Aa</button><button data-a="theme" aria-label="Mode clair ou sombre">☾</button></span></header>
      <div class="ep-menu" hidden><button data-a="moins">A−</button><button data-a="plus">A+</button><button data-a="fiche">Fiche du livre</button></div>
      <select class="ep-chapitre" aria-label="Chapitre">${parties.map((p, i) => `<option value="${i}">${esc(p.titre || 'Partie ' + (i + 1) + ' sur ' + parties.length)}</option>`).join('')}</select>
      <div class="ep-zone" tabindex="0"><button class="ep-precedent" data-a="precedent" hidden>↑ Chapitre précédent</button><div class="ep-texte"></div></div>
      <footer><div class="ep-barre"><i></i></div><div><span></span><strong></strong></div></footer>`;
    document.body.append(el);
    document.body.style.overflow = 'hidden';
    history.pushState({ lecteur: true }, '');
    const zone = el.querySelector('.ep-zone'), texte = el.querySelector('.ep-texte'), precedent = el.querySelector('.ep-precedent');
    const debut = Math.min(x.pos?.partie || 0, parties.length - 1);
    let occupe = false, pret = false, minuterie, generation = 0;
    const L = lecteur = { el, urls: [] };
    x.vu = Date.now(); DB.enregistrer();          // pour « Reprendre la lecture »

    const sections = () => [...texte.children];
    /* Position : le chapitre en haut de l'écran et la part déjà défilée dans ce chapitre */
    function position() {
      const haut = zone.scrollTop;
      const s = sections().filter(v => v.offsetTop <= haut + 2).pop() || sections()[0];
      if (!s) return null;
      return { partie: Number(s.dataset.i), frac: Math.max(0, Math.min(1, (haut - s.offsetTop) / Math.max(1, s.offsetHeight))) };
    }
    function montrer() {
      const p = position(); if (!p) return null;
      const dernier = sections().pop();
      const fini = Number(dernier.dataset.i) === parties.length - 1 && zone.scrollTop + zone.clientHeight >= zone.scrollHeight - 4;
      const avant = parties.slice(0, p.partie).reduce((s, v) => s + v.len, 0);
      const pc = fini ? 100 : Math.min(99, Math.round((avant + parties[p.partie].len * p.frac) / total * 100));
      el.querySelector('footer strong').textContent = pc + ' %';
      el.querySelector('footer span').textContent = 'Chapitre ' + (p.partie + 1) + ' sur ' + parties.length;
      el.querySelector('.ep-barre i').style.width = pc + '%';
      el.querySelector('.ep-chapitre').value = p.partie;
      return { pc, p };
    }
    L.sauver = () => {
      clearTimeout(minuterie);
      if (!pret) return;
      const v = montrer(), l = livre(id);
      if (v && l) { l.page = v.pc; l.pos = v.p; DB.enregistrer(); }
    };
    async function chapitre(i) {
      const d = page(await zip.texte(parties[i].href)), corps = tous(d, 'body')[0];
      const s = document.createElement('section'); s.dataset.i = i;
      if (corps) await recopier(corps, s, zip, parties[i].href, L.urls);
      await Promise.all([...s.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
      return s;
    }
    /* Quand on approche de la fin, le chapitre suivant s'ajoute en dessous */
    async function completer() {
      if (occupe) return;
      occupe = true;
      const g = generation;
      while (lecteur === L && g === generation) {
        const i = Number(sections().pop().dataset.i) + 1;
        if (i >= parties.length || zone.scrollHeight - zone.scrollTop - zone.clientHeight > zone.clientHeight * 1.5) break;
        const s = await chapitre(i);
        if (g === generation) texte.append(s);
      }
      if (g === generation) occupe = false;
    }
    async function aller(i, frac) {
      const g = ++generation;
      occupe = true; pret = false;
      const s = await chapitre(i);
      if (g !== generation || lecteur !== L) return;
      texte.replaceChildren(s);
      precedent.hidden = i === 0;
      zone.scrollTop = 0;
      occupe = false;
      await completer();
      if (g !== generation) return;
      zone.scrollTop = frac > 0 ? s.offsetTop + frac * s.offsetHeight : 0;
      pret = true;
      L.sauver();
    }
    async function remonter() {
      if (occupe) return;
      occupe = true;
      const g = generation, i = Number(sections()[0].dataset.i) - 1;
      const s = await chapitre(i);
      if (g !== generation) return;
      const avant = zone.scrollHeight, haut = zone.scrollTop;
      texte.prepend(s);
      precedent.hidden = i === 0;
      /* on reste à la jonction : la fin du chapitre précédent est juste au-dessus */
      zone.scrollTop = Math.max(0, haut + zone.scrollHeight - avant - zone.clientHeight * .7);
      occupe = false;
      L.sauver();
    }
    zone.onscroll = () => {
      if (!pret) return;
      montrer(); completer();
      clearTimeout(minuterie); minuterie = setTimeout(L.sauver, 300);
    };
    function taille(ajout) {
      const t = Math.min(28, Math.max(14, (DB.data.reglages.tailleLecture || 18) + ajout)), p = ajout && position();
      texte.style.fontSize = t + 'px';
      if (p) {
        DB.data.reglages.tailleLecture = t; DB.enregistrer();
        const s = sections().find(v => Number(v.dataset.i) === p.partie);
        zone.scrollTop = s.offsetTop + p.frac * s.offsetHeight;
        L.sauver();
      }
    }

    el.onclick = e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'sortir') history.back();
      else if (a === 'precedent') remonter();
      else if (a === 'reglages') el.querySelector('.ep-menu').hidden ^= 1;
      else if (a === 'moins') taille(-2);
      else if (a === 'plus') taille(2);
      else if (a === 'fiche') { addEventListener('popstate', fiche, { once: true }); history.back(); }
      else if (a === 'theme') {
        const t = document.documentElement.dataset.theme === 'sombre' ? 'clair' : 'sombre';
        DB.data.reglages.theme = t; DB.enregistrer(); document.documentElement.dataset.theme = t;
      }
    };
    el.querySelector('.ep-chapitre').onchange = e => aller(Number(e.target.value), 0).catch(console.error);
    addEventListener('pagehide', L.sauver);
    taille(0);
    zone.focus();
    aller(debut, x.pos?.frac || 0).catch(err => { console.error(err); occupe = false; message('Impossible d’ouvrir ce livre'); });
  }

  /* --- Nouvelle page Livres (la fiche d'un livre reste celle de modules/livres.js) ---
     L'ordre d'affichage est l'ordre de DB.data.livres. */
  const termine = l => l.page >= l.pages;
  const pc = l => l.pages > 0 ? Math.min(100, Math.round(l.page / l.pages * 100)) : 0;
  const barre = p => `<div class="bib-barre" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
  const couv = (l, cl) => l.photo ? `<img class="bib-couv ${cl}" src="${esc(l.photo)}" alt="">`
    : `<span class="bib-couv ${cl}" style="background:hsl(${[...l.titre].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)} 40% 34%)">${cl === 'mini' ? '' : esc(l.titre)}</span>`;

  const m = modules.find(v => v.id === 'livres'), origine = m.afficher;
  m.afficher = el => {
    origine.call(m, el);
    const r = el.querySelector('.lv'), ancien = r.onclick;
    let ouverte = null, onglet = 'encours', ranger = false, feuille = null, detail = null, deplie = false;
    const infos = {};   // nombre de parties et durée, relus dans le fichier

    /* Présentation d'un livre pas encore commencé */
    function presentation(x) {
      const i = infos[x.id], resume = x.info && x.info !== 'Livre importé' ? x.info : '';
      const cases = [[x.annee, 'Sortie'], [i?.parties, 'Parties'], [i?.duree, 'Lecture']].filter(c => c[0]);
      return `<div class="bib-detail"><div class="bib-lueur" style="${x.photo ? `background-image:url(${esc(x.photo)})` : ''}"></div>
        <div class="bib-corps"><div class="bib-tete"><button class="bib-pilule" data-b="retour">← Livres</button><button class="bib-pilule" data-b="menu" data-id="${x.id}" aria-label="Options">⋯</button></div>
        <div class="bib-zoom">${couv(x, '')}</div><h1>${esc(x.titre)}</h1><p class="bib-auteur">${esc(x.auteur || 'Auteur inconnu')}</p>
        ${cases.length ? `<div class="bib-faits">${cases.map(([v, t]) => `<div class="bib-carte"><b>${v}</b><small>${t}</small></div>`).join('')}</div>` : ''}
        <div class="bib-carte bib-resume"><b>De quoi ça parle ?</b>${resume
          ? `<p class="${deplie ? '' : 'court'}">${esc(resume)}</p>${resume.length > 200 ? `<button class="bib-suite" data-b="deplier">${deplie ? 'Réduire' : 'Lire la suite'}</button>` : ''}`
          : `<p>Ce fichier ne contient pas de résumé.</p><button class="bib-suite" data-b="fiche" data-id="${x.id}">+ Écrire un résumé</button>`}</div></div>
        <div class="bib-pied"><button class="bib-vert" data-b="lire" data-id="${x.id}">▶ Commencer</button></div></div>`;
    }
    async function relire(id) {
      try {
        const d = await base('readonly', s => s.get(id)); if (!d) return;
        const texte = d.parties.filter(p => p.len > 200), n = d.parties.reduce((s, p) => s + p.len, 0);
        const min = Math.max(1, Math.round(n / 1200));   // environ 200 mots par minute
        infos[id] = { parties: texte.length || d.parties.length, duree: min < 60 ? '≈ ' + min + ' min' : '≈ ' + Math.round(min / 60) + ' h' };
        if (livre(id)?.annee === undefined) completer_(livre(id), await analyser(d.tampon));   // livre importé avant cette version
      } catch (e) { console.error(e); }
      if (detail === id && r.isConnected && r.querySelector('.bib-detail')) biblio();
    }

    const duOnglet = () => DB.liste('livres').filter(l => termine(l) === (onglet === 'lus'));

    function biblio() {
      const tous_ = DB.liste('livres'), l = duOnglet();
      const encours = tous_.filter(x => !termine(x));
      const reprise = encours.filter(x => x.vu && !nouveau(x)).sort((a, b) => b.vu - a.vu)[0];
      const onglets = `<div class="lv-onglets">${[['encours', 'En cours', encours.length], ['lus', 'Lus', tous_.length - encours.length]].map(([k, t, n]) => `<button data-b="onglet" data-v="${k}" aria-pressed="${onglet === k}">${t} · ${n}</button>`).join('')}</div>`;
      let page_;
      const vu_ = detail && livre(detail);
      if (vu_) {
        page_ = presentation(vu_);
      } else if (ranger) {
        page_ = `<div class="bib-tete"><h1>Organiser</h1><button class="bib-vert" data-b="fin">Terminé</button></div><p class="date">Le premier de la liste s’affiche en premier.</p>${onglets}
          ${l.map((x, i) => `<div class="bib-carte bib-ligne">${couv(x, 'mini')}<div class="bib-nom"><b>${esc(x.titre)}</b><small>${esc(x.auteur)}</small></div>
            <button class="bib-rond" data-b="haut" data-id="${x.id}" aria-label="Monter ${esc(x.titre)}" ${i ? '' : 'disabled'}>▲</button>
            <button class="bib-rond" data-b="bas" data-id="${x.id}" aria-label="Descendre ${esc(x.titre)}" ${i < l.length - 1 ? '' : 'disabled'}>▼</button>
            <button class="bib-rond rouge" data-b="supprimer" data-id="${x.id}" aria-label="Supprimer ${esc(x.titre)}">🗑</button></div>`).join('') || '<p class="date">Aucun livre ici.</p>'}`;
      } else {
        page_ = `<div class="bib-tete"><h1>Livres</h1>${tous_.length ? '<button class="bib-pilule" data-b="ranger">⇅ Organiser</button>' : ''}</div>
          ${reprise ? `<div class="bib-carte bib-reprise">${couv(reprise, 'grande')}<div class="bib-nom"><small>REPRENDRE LA LECTURE</small><b>${esc(reprise.titre)}</b><small>${esc(reprise.auteur)}${reprise.auteur ? ' · ' : ''}${pc(reprise)} %</small>${barre(pc(reprise))}<button class="bib-vert" data-b="ouvrir" data-id="${reprise.id}">▶ Continuer</button></div></div>` : ''}
          ${onglets}<div class="bib-grille">${l.map(x => `<div class="bib-livre"><button class="bib-ouvrir" data-b="ouvrir" data-id="${x.id}" aria-label="${esc(x.titre)}">${couv(x, '')}</button>
            <button class="bib-points" data-b="menu" data-id="${x.id}" aria-label="Options : ${esc(x.titre)}">⋯</button>${barre(pc(x))}<small>${x.epub ? pc(x) + ' %' : 'p. ' + x.page + ' / ' + x.pages}</small></div>`).join('')}
            <div class="bib-livre"><button class="bib-couv bib-plus" data-b="ajouter">+<br>Ajouter</button></div></div>`;
      }
      let bas = '';
      const x = feuille && feuille.id ? livre(feuille.id) : null;
      if (feuille?.type === 'ajouter') bas = `<label class="btn ep-importer">📂 Importer un livre (EPUB)<input type="file" accept=".epub,application/epub+zip" hidden></label><button class="btn second" data-b="papier">+ Ajouter un livre papier</button>`;
      if (feuille?.type === 'menu' && x) bas = `<b>${esc(x.titre)}</b>${x.epub ? `<button class="btn" data-b="ouvrir" data-id="${x.id}">📖 Lire</button>` : ''}<button class="btn second" data-b="fiche" data-id="${x.id}">Modifier la fiche</button><button class="btn bib-danger" data-b="supprimer" data-id="${x.id}">🗑 Supprimer</button>`;
      if (feuille?.type === 'supprimer' && x) bas = `<b>Supprimer « ${esc(x.titre)} » ?</b><small>Le livre et sa progression seront effacés.</small><button class="btn bib-danger" data-b="confirmer" data-id="${x.id}">Supprimer</button>`;
      r.innerHTML = `<div class="bib">${page_}${bas ? `<div class="bib-fond" data-b="fermer"><div class="bib-feuille" role="dialog">${bas}<button class="btn second" data-b="fermer">Annuler</button></div></div>` : ''}</div>`;
    }

    function fiche_(id) {
      ouverte = id; feuille = null; ranger = false; detail = null;
      ancien.call(r, { target: { closest: () => ({ dataset: { ouvrir: String(id || 0) } }) } });
    }
    function ouvrir(id) {
      const l = livre(id); if (!l) return;
      feuille = null;
      if (nouveau(l)) { detail = id; deplie = false; biblio(); window.scrollTo(0, 0); return void relire(id); }
      if (l.epub) return commencer(id);
      l.vu = Date.now(); DB.enregistrer(); fiche_(id);
    }
    function commencer(id) { ouverte = id; feuille = null; detail = null; biblio(); lire(id, apresLecteur(id)); }
    /* après fermeture du lecteur la page est reconstruite : « Fiche du livre » vise la nouvelle */
    const apresLecteur = id => () => document.querySelector('#vue .lv')?.dispatchEvent(new CustomEvent('ep-fiche', { detail: id }));
    r.addEventListener('ep-fiche', e => fiche_(e.detail));

    function decorer() {
      if (r.querySelector('.bib')) return;
      if (r.querySelector('.btn[data-ouvrir="0"]')) return biblio();      // la liste d'origine : on la remplace
      const champs = r.querySelector('form .lv-2');
      r.querySelector('form textarea')?.setAttribute('maxlength', '3000');
      if (champs && ouverte && livre(ouverte)?.epub) {
        champs.hidden = true; champs.style.display = 'none';
        if (!r.querySelector('.ep-lire')) r.querySelector('form').insertAdjacentHTML('beforebegin', '<button class="btn second ep-lire" type="button">📖 Lire</button>');
      }
    }
    new MutationObserver(decorer).observe(r, { childList: true });
    decorer();

    r.onclick = e => {
      const c = e.target.closest('[data-b]');
      if (c) {
        const a = c.dataset.b, id = Number(c.dataset.id) || null;
        /* un clic dans la feuille ne la ferme pas, seulement le fond ou « Annuler » */
        if (a === 'fermer' && c.classList.contains('bib-fond') && e.target !== c) return;
        if (a === 'ouvrir') return ouvrir(id);
        if (a === 'lire') return commencer(id);
        if (a === 'fiche') return fiche_(id);
        if (a === 'papier') return fiche_(null);
        if (a === 'onglet') onglet = c.dataset.v;
        else if (a === 'retour') detail = null;
        else if (a === 'deplier') deplie = !deplie;
        else if (a === 'ranger') { ranger = true; window.scrollTo(0, 0); }
        else if (a === 'fin') ranger = false;
        else if (a === 'fermer') feuille = null;
        else if (a === 'ajouter') feuille = { type: 'ajouter' };
        else if (a === 'menu' || a === 'supprimer') feuille = { type: a, id };
        else if (a === 'confirmer') {
          DB.data.livres = DB.liste('livres').filter(l => l.id !== id); DB.enregistrer();
          base('readwrite', s => s.delete(id)).catch(console.error);
          feuille = null; detail = null; message('Livre supprimé');
        } else if (a === 'haut' || a === 'bas') {
          const l = duOnglet(), i = l.findIndex(x => x.id === id), autre = l[i + (a === 'haut' ? -1 : 1)];
          if (autre) {
            const t = DB.liste('livres'), p = t.findIndex(x => x.id === id), q = t.findIndex(x => x.id === autre.id);
            [t[p], t[q]] = [t[q], t[p]]; DB.enregistrer();
          }
        }
        return biblio();
      }
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-lire')) return void lire(ouverte, () => {});
      const supprime = 'sup' in b.dataset ? ouverte : null;
      ancien.call(r, e);
      if (supprime && !livre(supprime)) base('readwrite', s => s.delete(supprime)).catch(console.error);
    };
    const couverture = r.onchange;
    r.onchange = e => {
      if (!e.target.closest('.ep-importer')) return couverture.call(r, e);
      const f = e.target.files[0]; if (!f) return;
      message('Importation…');
      importer(f).then(() => naviguer()).catch(err => { console.error(err); message(err.message || 'Import impossible'); feuille = null; biblio(); });
    };
  };

  const style = document.createElement('style');
  style.textContent = `
  .lv .ep-importer{text-align:center;cursor:pointer;margin-bottom:8px;box-sizing:border-box}
  .ep-lire{margin-bottom:10px}
  .ep{--f:#f6f7f4;--c:#fff;--e:#17191a;--d:#6e736b;--t:#e3e6de;position:fixed;inset:0;z-index:900;display:flex;flex-direction:column;background:var(--f);color:var(--e);
    padding:calc(10px + env(safe-area-inset-top,0px)) 20px calc(10px + env(safe-area-inset-bottom,0px))}
  html[data-theme="sombre"] .ep{--f:#0b0d17;--c:#1d202b;--e:#fff;--d:#9ca2b2;--t:#2a2e3b;color-scheme:dark}
  .ep button,.ep select{font:inherit;font-weight:600;border:0;border-radius:999px;background:var(--c);color:var(--e);padding:10px 16px}
  .ep header,.ep footer>div:last-child{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ep header span{display:flex;gap:8px}
  .ep-menu{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}.ep-menu[hidden]{display:none}
  .ep-chapitre{align-self:center;max-width:100%;margin:8px 0;text-align:center;color:var(--d)!important;background:transparent!important;font-size:.85rem}
  .ep-zone{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;outline:0}
  .ep-texte{font-family:Georgia,'Noto Serif',serif;line-height:1.65;overflow-wrap:break-word}
  .ep-texte h1,.ep-texte h2,.ep-texte h3{line-height:1.3;font-size:1.3em;margin:.2em 0 .8em}
  .ep-texte p{margin:0 0 .8em}
  .ep .ep-texte *{color:var(--e)!important}
  .ep-texte img{display:block;max-width:100%;max-height:75vh;margin:0 auto}
  .ep-texte section{padding-bottom:32px}
  .ep .ep-precedent{display:block;margin:4px auto 16px}.ep .ep-precedent[hidden]{display:none}
  .ep footer span{color:var(--d);font-size:.85rem}
  .ep-texte table{max-width:100%}.ep-texte pre{white-space:pre-wrap}
  .ep-barre{height:8px;border-radius:999px;background:var(--t);overflow:hidden;margin:10px 0}
  .ep-barre i{display:block;height:100%;background:#aef20a}`;
  style.textContent += `
  .bib{--c:#fff;--e:#151715;--d:#6e736b;--t:#e3e6de}
  html[data-theme="sombre"] .bib{--c:#1d202b;--e:#fff;--d:#9ca2b2;--t:#2a2e3b}
  .bib button{font:inherit;color:inherit;cursor:pointer}
  .bib small{display:block;color:var(--d);font-size:.8rem;margin-top:3px}
  .bib-tete{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.bib-tete h1{margin:0}
  .bib .bib-pilule{border:0;border-radius:999px;background:var(--c);color:var(--e);font-weight:600;padding:10px 16px}
  .bib .bib-vert{border:0;border-radius:999px;background:#aef20a;color:#10140a;font-weight:700;padding:10px 18px}
  .bib-carte{background:var(--c);color:var(--e);border-radius:22px;padding:12px;margin-bottom:10px}
  .bib-reprise,.bib-ligne{display:flex;gap:14px;align-items:center}.bib-nom{flex:1;min-width:0;overflow-wrap:anywhere}
  .bib-reprise b{display:block;font-size:1.15rem;margin-top:4px}.bib-reprise .bib-vert{margin-top:8px}
  .bib-couv{display:block;width:100%;aspect-ratio:2/3;border-radius:10px;object-fit:cover;color:#fff;font-weight:700;font-size:.85rem;padding:8px;box-sizing:border-box;overflow:hidden;overflow-wrap:anywhere;text-align:left;box-shadow:0 5px 12px #0003}
  img.bib-couv{padding:0}.bib-couv.grande{width:96px;flex:none}.bib-couv.mini{width:40px;flex:none;padding:0}
  .bib-grille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}
  .bib-livre{position:relative;min-width:0}.bib .bib-ouvrir{display:block;width:100%;padding:0;border:0;background:none}
  .bib .bib-points{position:absolute;right:0;top:0;width:44px;height:36px;border:0;background:none;color:#fff;font-weight:700;text-shadow:0 0 4px #000,0 0 8px #000;font-size:1.3rem}
  .bib button.bib-plus{background:none;border:2px dashed var(--d);color:var(--d);text-align:center;box-shadow:none}
  .bib-barre{height:7px;border-radius:999px;background:var(--t);margin-top:8px;overflow:hidden}.bib-barre i{display:block;height:100%;background:#aef20a}
  .bib .bib-rond{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:var(--t);color:var(--e);padding:0}
  .bib .bib-rond.rouge{background:#ff4d4f33}.bib .bib-rond:disabled{opacity:.3}
  .bib-fond{position:fixed;inset:0;z-index:5000;background:#0009;display:flex;align-items:flex-end;justify-content:center}
  .bib-feuille{width:100%;max-width:520px;max-height:85vh;overflow-y:auto;box-sizing:border-box;background:var(--c);color:var(--e);border-radius:28px 28px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px;text-align:center}
  .bib-feuille .btn{margin:0;box-sizing:border-box}
  .bib .btn.bib-danger{background:#ff4d4f;border-color:#ff4d4f;color:#fff}
  body:has(.bib-fond) nav,body:has(.bib-detail) nav{display:none}
  .bib-detail{position:fixed;inset:0;z-index:700;overflow-y:auto;background:var(--f);color:var(--e);text-align:center}
  .bib{--f:#f6f7f4}html[data-theme="sombre"] .bib{--f:#0b0d17}
  .bib-lueur{position:absolute;left:0;right:0;top:0;height:360px;background:#276e78 center/cover;filter:blur(30px);opacity:.4;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
  .bib-corps{position:relative;max-width:520px;margin:0 auto;padding:calc(16px + env(safe-area-inset-top,0px)) 18px 110px}
  .bib-zoom{width:170px;margin:6px auto 14px;animation:bib-zoom .45s cubic-bezier(.2,.8,.2,1)}
  .bib-zoom .bib-couv{font-size:1.5rem;padding:20px 14px;box-shadow:0 22px 40px #0007}.bib-zoom img.bib-couv{padding:0}
  @keyframes bib-zoom{from{transform:scale(.55);opacity:.3}}
  @media (prefers-reduced-motion:reduce){.bib-zoom{animation:none}}
  .bib-detail h1{margin:0;overflow-wrap:anywhere}.bib .bib-auteur{color:var(--d);margin:4px 0 14px}
  .bib-faits{display:flex;gap:8px}.bib-faits>div{flex:1}.bib-faits b{font-size:1.05rem}
  .bib-resume{text-align:left;overflow-wrap:anywhere}.bib .bib-resume p{color:var(--d);font-size:.9rem;line-height:1.5;margin:6px 0}
  .bib .bib-resume p.court{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
  .bib .bib-suite{border:0;background:none;padding:6px 0;font-weight:700;font-size:.85rem}
  .bib-pied{position:fixed;left:18px;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));max-width:484px;margin:0 auto}
  .bib .bib-pied button{width:100%;padding:17px;font-size:1.05rem}`;
  document.head.append(style);
})();
