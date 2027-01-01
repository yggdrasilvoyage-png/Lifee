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
    return { zip, parties, titre: meta('title'), auteur: meta('creator'), couv: couv?.type.startsWith('image/') ? couv : null };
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
      DB.data.livres = [...avant, { id, titre, auteur, info: 'Livre importé', pages: 100, page: 0, photo, epub: true, pos: { partie: 0, frac: 0 } }];
      if (!DB.enregistrer()) { DB.data.livres = avant; await base('readwrite', s => s.delete(id)); return; }
    }
    message(deja ? 'Livre déjà là : fichier mis à jour' : 'Livre ajouté');
    navigator.storage?.persist?.();
  }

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
      <div class="ep-zone"><div class="ep-texte"></div></div>
      <footer><div class="ep-barre"><i></i></div><div><button data-a="avant">‹ Précédent</button><strong></strong><button data-a="apres">Suivant ›</button></div></footer>`;
    document.body.append(el);
    document.body.style.overflow = 'hidden';
    history.pushState({ lecteur: true }, '');
    const zone = el.querySelector('.ep-zone'), texte = el.querySelector('.ep-texte');
    let partie = Math.min(x.pos?.partie || 0, parties.length - 1), frac = x.pos?.frac || 0, n = 0, nb = 1, pas = 0, occupe = false;
    const L = lecteur = { el, urls: [] };

    function montrer() {
      texte.style.transform = `translateX(${-n * pas}px)`;
      const avant = parties.slice(0, partie).reduce((s, p) => s + p.len, 0);
      const fini = partie === parties.length - 1 && n === nb - 1;
      const pc = fini ? 100 : Math.min(99, Math.round((avant + parties[partie].len * n / nb) / total * 100));
      el.querySelector('footer strong').textContent = pc + ' %';
      el.querySelector('.ep-barre i').style.width = pc + '%';
      const l = livre(id);
      if (l) { l.page = pc; l.pos = { partie, frac: n / nb }; DB.enregistrer(); }
    }
    function mesurer() {
      texte.style.transform = 'none';
      texte.style.setProperty('--h', zone.clientHeight + 'px');
      texte.style.columnWidth = zone.clientWidth + 'px';
      pas = zone.clientWidth + 40;
      nb = Math.max(1, Math.round((texte.scrollWidth + 40) / pas));
      n = Math.min(nb - 1, Math.max(0, Math.round(frac * nb)));
      montrer();
    }
    async function charger() {
      occupe = true;
      const d = page(await zip.texte(parties[partie].href)), corps = tous(d, 'body')[0];
      const anciennes = L.urls.splice(0), neuf = document.createDocumentFragment();
      if (corps) await recopier(corps, neuf, zip, parties[partie].href, L.urls);
      texte.replaceChildren(neuf);
      anciennes.forEach(URL.revokeObjectURL);
      await Promise.all([...texte.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
      el.querySelector('.ep-chapitre').value = partie;
      if (lecteur === L) mesurer();
      occupe = false;
    }
    function tourner(sens) {
      if (occupe) return;
      if (n + sens >= 0 && n + sens < nb) { n += sens; frac = n / nb; montrer(); return; }
      if (partie + sens < 0 || partie + sens >= parties.length) return;
      partie += sens; frac = sens > 0 ? 0 : 1; charger();
    }
    function taille(pas_) {
      const t = Math.min(28, Math.max(14, (DB.data.reglages.tailleLecture || 18) + pas_));
      texte.style.fontSize = t + 'px';
      if (pas_) { DB.data.reglages.tailleLecture = t; DB.enregistrer(); frac = n / nb; mesurer(); }
    }

    el.onclick = e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'sortir') history.back();
      else if (a === 'avant') tourner(-1);
      else if (a === 'apres') tourner(1);
      else if (a === 'reglages') el.querySelector('.ep-menu').hidden ^= 1;
      else if (a === 'moins') taille(-2);
      else if (a === 'plus') taille(2);
      else if (a === 'fiche') { addEventListener('popstate', fiche, { once: true }); history.back(); }
      else if (a === 'theme') {
        const t = document.documentElement.dataset.theme === 'sombre' ? 'clair' : 'sombre';
        DB.data.reglages.theme = t; DB.enregistrer(); document.documentElement.dataset.theme = t;
      }
    };
    el.querySelector('.ep-chapitre').onchange = e => { partie = Number(e.target.value); frac = 0; charger(); };
    let x0 = null;
    zone.ontouchstart = e => { x0 = e.touches[0].clientX; };
    zone.ontouchend = e => {
      const d = x0 === null ? 0 : e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(d) > 45) tourner(d < 0 ? 1 : -1);
    };
    L.redim = () => { frac = n / nb; mesurer(); };
    L.touche = e => { if (e.key === 'ArrowRight') tourner(1); else if (e.key === 'ArrowLeft') tourner(-1); };
    addEventListener('resize', L.redim);
    addEventListener('keydown', L.touche);
    taille(0);
    charger().catch(err => { console.error(err); occupe = false; message('Impossible d’ouvrir ce livre'); });
  }

  /* --- Branchement sur la page Livres --- */
  const m = modules.find(v => v.id === 'livres'), origine = m.afficher;
  m.afficher = el => {
    origine.call(m, el);
    const r = el.querySelector('.lv'), ancien = r.onclick;
    let ouverte = null;

    function decorer() {
      const ajout = r.querySelector('.btn[data-ouvrir="0"]');
      if (ajout && !r.querySelector('.ep-importer')) {
        r.querySelectorAll('.lv-livre').forEach(b => {
          const l = livre(Number(b.dataset.ouvrir)), s = b.querySelector('.lv-tube + small');
          if (l && s) s.textContent = l.epub ? l.page + ' % · automatique' : s.textContent + ' · à la main';
        });
        ajout.textContent = '+ Ajouter un livre papier'; ajout.classList.add('second');
        ajout.insertAdjacentHTML('beforebegin', '<label class="btn ep-importer">📂 Importer un livre (EPUB)<input type="file" accept=".epub,application/epub+zip" hidden></label>');
      }
      const champs = r.querySelector('form .lv-2');
      if (champs && ouverte && livre(ouverte)?.epub) {
        champs.hidden = true; champs.style.display = 'none';
        if (!r.querySelector('.ep-lire')) r.querySelector('form').insertAdjacentHTML('beforebegin', '<button class="btn second ep-lire" type="button">📖 Lire</button>');
      }
    }
    new MutationObserver(decorer).observe(r, { childList: true });
    decorer();

    const fiche = id => () => {
      const vue = document.querySelector('#vue .lv'); if (!vue) return;
      vue.dispatchEvent(new CustomEvent('ep-fiche', { detail: id }));
    };
    r.addEventListener('ep-fiche', e => { ouverte = e.detail; ancien.call(r, { target: { closest: () => ({ dataset: { ouvrir: String(e.detail) } }) } }); });

    r.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ep-lire')) return void lire(ouverte, () => {});
      if (b.dataset.ouvrir !== undefined) {
        ouverte = Number(b.dataset.ouvrir) || null;
        /* après fermeture du lecteur la page est reconstruite : « Fiche du livre » vise la nouvelle */
        if (ouverte && livre(ouverte)?.epub) { const id = ouverte; return void lire(id, fiche(id)); }
      }
      const supprime = 'sup' in b.dataset ? ouverte : null;
      ancien.call(r, e);
      if (supprime && !livre(supprime)) base('readwrite', s => s.delete(supprime)).catch(console.error);
    };
    const couverture = r.onchange;
    r.onchange = e => {
      if (!e.target.closest('.ep-importer')) return couverture.call(r, e);
      const f = e.target.files[0]; if (!f) return;
      message('Importation…');
      importer(f).then(() => naviguer()).catch(err => { console.error(err); message(err.message || 'Import impossible'); e.target.value = ''; });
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
  .ep-zone{flex:1;min-height:0;overflow:hidden;touch-action:pan-y}
  .ep-texte{height:100%;column-gap:40px;column-fill:auto;font-family:Georgia,'Noto Serif',serif;line-height:1.65;overflow-wrap:break-word}
  .ep-texte h1,.ep-texte h2,.ep-texte h3{line-height:1.3;font-size:1.3em;margin:.2em 0 .8em}
  .ep-texte p{margin:0 0 .8em}
  .ep .ep-texte *{color:var(--e)!important}
  .ep-texte img{display:block;max-width:100%;max-height:var(--h);margin:0 auto;break-inside:avoid}
  .ep-texte table{max-width:100%}.ep-texte pre{white-space:pre-wrap}
  .ep-barre{height:8px;border-radius:999px;background:var(--t);overflow:hidden;margin:10px 0}
  .ep-barre i{display:block;height:100%;background:#aef20a}`;
  document.head.append(style);
})();
