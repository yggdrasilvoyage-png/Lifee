/* Thème « verre sombre » (inspiré d'iOS 27, mode sombre) : noir profond, cartes en verre dépoli, bleu système.
   Pendant du thème « verre » (modules/verre.js), mais uniquement quand <html data-theme="sombre">. */
(() => {
  const D = 'html[data-theme="sombre"]';
  const NUIT = ':not(:has(.sm-btn,.sm-anneau,.sm-nuit,.sm-jours))';   // la page Sommeil garde son ambiance de nuit
  const liste = s => s.split(' ').map(c => `${D} body ${c}:not(.zz)`).join(',');
  const cartes = liste('.df-mini .df-carte .df-jour .ac-resume .ac-op .aj-carte .tuile .pl-carte .carte .f-ajout .f-bilan .f-ligne .f-onglets .f-panneau .lv-livre .pf-lignes .pf-reg .pf-stats>div .pr-l .pr-bilan>div .rp-feuille .rp-resume .rp-carte .sp-bloc .sp-carte .sp-onglets .ta-ligne .jx-jeu .hp-vide .nt-feuille .pr-feuille');
  const boutons = liste('.btn:not(.second) .sp-go:not(.sp-blanc) .df-ok .df-fait .bu-form>button .pl-bilan .pr-l>button:not(:disabled) .sp-carte-eau>button .rp-ok');
  const VERRE = 'linear-gradient(160deg,rgba(96,96,100,.42),rgba(44,44,46,.58))';
  document.head.insertAdjacentHTML('beforeend', `<style id="verre-sombre">
${D}{--fond:#000;--carte:rgba(44,44,46,.72);--encre:#fff;--doux:#98989f;--trait:rgba(255,255,255,.12);--accent:#0a84ff;--turquoise:#30d158;
  --pêche:#0a84ff;--lime:#0a84ff;--accent-clair:rgba(10,132,255,.22);--alerte:#ff453a;--rayon:28px;color-scheme:dark}
${D} body${NUIT}{background:radial-gradient(circle at 0 0,rgba(10,132,255,.34),transparent 46%),radial-gradient(circle at 100% 28%,rgba(191,90,242,.24),transparent 42%),
  radial-gradient(circle at 0 72%,rgba(48,209,88,.15),transparent 42%),radial-gradient(circle at 100% 100%,rgba(94,92,230,.32),transparent 46%) fixed,#000!important;color:#fff}
${cartes}{background:${VERRE}!important;-webkit-backdrop-filter:blur(22px) saturate(170%);backdrop-filter:blur(22px) saturate(170%);
  border:1px solid rgba(255,255,255,.10);box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 12px 32px rgba(0,0,0,.5);color:#fff}
${D} body .rp-carte.rp-matin:not(.zz),${D} body .rp-carte.rp-gouter:not(.zz),${D} body .rp-carte.rp-soir:not(.zz){background:linear-gradient(160deg,rgba(48,209,88,.24),rgba(48,209,88,.09))!important}
${D} body nav{background:rgba(28,28,30,.7)!important;-webkit-backdrop-filter:blur(28px) saturate(180%);backdrop-filter:blur(28px) saturate(180%);
  border:1px solid rgba(255,255,255,.13);box-shadow:inset 0 1px 0 rgba(255,255,255,.17),0 14px 34px rgba(0,0,0,.6);border-radius:99px}
${D} body nav a{color:#8e8e93}
${D} body nav a[aria-current="page"] .ico{background:#0a84ff!important;color:#fff!important;box-shadow:0 6px 18px rgba(10,132,255,.5)}
${boutons}{background:#0a84ff!important;color:#fff!important;border-color:transparent!important}
${D} body .btn.second{background:rgba(118,118,128,.3)!important;color:#fff!important;border-color:transparent!important}
${D} body input:not([type=checkbox]):not([type=radio]):not([type=range]),${D} body select,${D} body textarea{background:rgba(118,118,128,.24)!important;border-color:transparent!important;color:#fff!important}
${D} body button[aria-pressed="true"],${D} body .f-onglets button.on{background:#0a84ff!important;color:#fff!important}
${D} body button[aria-pressed="true"] small,${D} body button[aria-pressed="true"] b{color:#fff!important}
${D} body .rp-plus,${D} body .rp-plus2{background:#0a84ff!important;color:#fff!important}
${D} body .rp-types button[aria-pressed="true"]{background:#0a84ff!important;color:#fff!important}
${D} body .rond,${D} body .rp-rond,${D} body .ac-btn,${D} body .mois button{background:rgba(118,118,128,.3)!important;color:#fff;border-color:transparent}
${D} body .th-lime{background:linear-gradient(135deg,#0a84ff,#5e5ce6 70%)!important}
${D} body .th-lime,${D} body .th-lime *{color:#fff!important}
${D} body .bu-jauge path+path{stroke:#30d158}
${D} body .bu-liste u,${D} body .lv-tube i{background:#30d158!important}
${D} body .rp-anneau{background:conic-gradient(#30d158 calc(var(--part)*1%),rgba(118,118,128,.3) 0)}
${D} body stop[stop-color="#8FD000"]{stop-color:#0a84ff}${D} body stop[stop-color="#AEF20A"]{stop-color:#64d2ff}
${D} body [style*="background:#AEF20A" i],${D} body [style*="background: #AEF20A" i],${D} body [style*="background:#c2fb1f" i]{background:#30d158!important}
${D} body .pas-ligne span{background:rgba(118,118,128,.3)}
${D} body svg [stroke="#ECEEE8"],${D} body svg [stroke="#eceee8"]{stroke:rgba(118,118,128,.35)}
${D} body .fin:not(.zz){background:transparent!important;--vert:#30d158;--lime:#0a84ff;--lime2:rgba(10,132,255,.2);--gris:rgba(118,118,128,.3)}
${D} body .fin button.on,${D} body .fin .f-btn{background:#0a84ff!important;color:#fff!important}
${D} body [stroke="#AEF20A" i],${D} body [stroke="#c2fb1f" i]{stroke:#0a84ff}
${D} body [fill="#AEF20A" i],${D} body [fill="#c2fb1f" i]{fill:#0a84ff}
${D} body [style*="background:#AEF20A" i],${D} body [style*="background-color:#AEF20A" i]{background:#0a84ff!important}
${D} body [fill="#D6F86A" i]{fill:#0a84ff}
${D} body .pf-photo rect[fill="#151715" i]{fill:#1c1c1e}
${D} body .pf:not(.esp) .pf-feuille:not(.zz){background:linear-gradient(180deg,rgba(28,28,30,.94),#000 75%)!important}
${D} body #toast{background:rgba(242,242,247,.92);color:#000}
</style>`);

  /* Couleurs de l'ancien thème sombre (marine + vert citron) → gris iOS translucides + bleu système */
  const CARTE = [/#1d202b|rgb\(29, 32, 43\)/gi, 'rgba(44,44,46,.78)'], FOND2 = [/#272b38|rgb\(39, 43, 56\)|#2a2e3b|rgb\(42, 46, 59\)/gi, 'rgba(118,118,128,.3)'],
    VERT = [/#232a16|rgb\(35, 42, 22\)/gi, 'rgba(48,209,88,.17)'], NOIR = [/#0b0d17|rgb\(11, 13, 23\)/gi, '#000'], NAV = [/#171a26|rgb\(23, 26, 38\)/gi, 'rgba(28,28,30,.72)'];
  const CITRON = /rgba?\(\s*(?:174,\s*242,\s*10|194,\s*251,\s*31)(?:,\s*([\d.]+))?\s*\)|#aef20[ac]|#c2fb1f|var\(--pêche\)|var\(--lime\)/gi;
  const bleu = v => v.replace(CITRON, (m, a) => a !== undefined ? `rgba(10,132,255,${a})` : '#0a84ff');
  const meta = () => { const m = document.querySelector('meta[name="theme-color"]'); if (m && document.documentElement.dataset.theme === 'sombre') m.content = '#000000'; };
  new MutationObserver(meta).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  /* Les modules ajoutent parfois leur CSS quand on ouvre la page : on repasse sur chaque nouvelle feuille. */
  const vues = new WeakSet();
  function passe() {
    meta();
    const regles = [];
    const lire = l => [...l].forEach(r => {
      if (r.cssRules && !r.selectorText) return lire(r.cssRules);
      if (!r.style || !r.selectorText) return;
      const sombre = r.selectorText.includes('sombre'), decl = []; let fondBleu = false;
      for (let i = 0; i < r.style.length; i++) {
        const p = r.style[i], v = r.style.getPropertyValue(p); let nv = v;
        if (sombre && /background|border|outline/.test(p)) [CARTE, FOND2, VERT, NOIR, NAV].forEach(([re, c]) => nv = nv.replace(re, c));
        CITRON.lastIndex = 0;
        if (CITRON.test(nv)) { CITRON.lastIndex = 0; nv = bleu(nv); if (p === 'background-color') fondBleu = true; }
        if (nv !== v) decl.push(`${p}:${nv}!important`);
      }
      if (!decl.length) return;
      if (fondBleu) decl.push('color:#fff!important');
      const sel = r.selectorText.split(/,(?![^(\[]*[)\]])/).map(x => x.trim().startsWith('html') || x.includes(':root') ? x : `${D} ${x.trim()}`).join(',');
      regles.push(`${sel}{${decl.join(';')}}`);
    });
    [...document.styleSheets].forEach(f => {
      if (vues.has(f) || (f.ownerNode && /^verre-sombre/.test(f.ownerNode.id || ''))) return;
      vues.add(f);
      try { lire(f.cssRules); } catch (e) { /* feuille d'un autre site */ }
    });
    if (regles.length) document.head.insertAdjacentHTML('beforeend', `<style id="verre-sombre-${Date.now()}">${regles.join('\n')}</style>`);
  }
  let t;
  const plus_tard = () => { clearTimeout(t); t = setTimeout(passe, 30); };
  new MutationObserver(plus_tard).observe(document.head, { childList: true });
  window.addEventListener('load', () => setTimeout(passe, 0));
  window.addEventListener('hashchange', plus_tard);
})();
