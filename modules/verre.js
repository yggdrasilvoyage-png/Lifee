/* Thème « verre » (inspiré d'iOS 27) pour toute l'application, en mode clair uniquement. */
(() => {
  const P = 'html:not([data-theme="sombre"])';
  const NUIT = ':not(:has(.sm-btn,.sm-anneau,.sm-nuit,.sm-jours))';   // la page Sommeil reste de nuit
  const liste = s => s.split(' ').map(c => `${P} body ${c}`).join(',');
  const cartes = liste('.df-mini .df-carte .df-jour .ac-resume .ac-op .aj-carte .tuile .pl-carte .carte .f-ajout .f-bilan .f-ligne .f-onglets .f-panneau .lv-livre .pf-lignes .pf-reg .pf-stats>div .pr-l .pr-bilan>div .rp-feuille .rp-macros>div .rp-resume .sp-bloc .sp-carte .sp-onglets .ta-ligne .jx-jeu .hp-vide nav');
  const boutons = liste('.btn:not(.second) .sp-go:not(.sp-blanc) .df-ok .df-fait .bu-form>button .pl-bilan .pr-l>button:not(:disabled) .sp-carte-eau>button');
  document.head.insertAdjacentHTML('beforeend', `<style>
${P}{--trait:rgba(28,28,30,.09);--encre:#1c1c1e;--pêche:#007aff;--lime:#007aff;--accent-clair:#dcebff;--rayon:28px}
${P} body${NUIT}{background:radial-gradient(circle at 0 0,#b8d4ff,transparent 45%),radial-gradient(circle at 100% 30%,#ffc9e0,transparent 40%),radial-gradient(circle at 0 70%,#c4f2e0,transparent 40%),radial-gradient(circle at 100% 100%,#d9ccff,transparent 45%),#eef1f8;background-attachment:fixed;color:#1c1c1e}
${cartes}{background:linear-gradient(160deg,rgba(255,255,255,.82),rgba(255,255,255,.55))!important;-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);border:1px solid rgba(28,28,30,.08);box-shadow:inset 0 1.5px 0 #fff,0 10px 30px rgba(42,47,102,.08)}
${P} body nav{border-radius:99px}
${boutons}{background:#007aff!important;color:#fff!important;border-color:transparent!important}
${P} body .fin{--lime:#007aff}
${P} body .f-onglets button.on{background:#007aff!important;color:#fff!important}
${P} body .th-lime{background:linear-gradient(135deg,#007aff,#5aa7ff 55%,#0a6fe8)!important}
${P} body .th-lime,${P} body .th-lime *{color:#fff!important}
${P} body .bu-jauge path+path{stroke:#34c759}
${P} body .bu-liste u,${P} body .lv-tube i{background:#34c759!important}
</style>`);
  /* tout ce qui avait un fond vert citron passe en bleu, texte blanc */
  const VERT = /var\(--pêche\)|var\(--lime\)|#aef20[ac]|#c2fb1f|rgb\((?:1[6-9]\d), 2[3-5]\d, (?:\d|[1-5]\d)\)/gi;
  window.addEventListener('load', () => setTimeout(() => {
    const regles = [];
    const lire = l => [...l].forEach(r => {
      if (r.cssRules && !r.selectorText) return lire(r.cssRules);
      const fond = r.style && (r.style.background || r.style.backgroundColor);
      if (!fond || !fond.match(VERT) || r.selectorText.includes('sombre')) return;
      const sel = r.selectorText.split(/,(?![^(\[]*[)\]])/).map(x => x.trim().startsWith('html') || x.includes(':root') ? x : `${P} ${x.trim()}`).join(',');
      regles.push(`${sel}{background:${fond.replace(VERT, '#007aff')}!important;color:#fff!important}`);
    });
    [...document.styleSheets].forEach(f => { try { lire(f.cssRules); } catch (e) { /* feuille d'un autre site */ } });
    document.head.insertAdjacentHTML('beforeend', `<style>${regles.join('\n')}</style>`);
  }, 0));
})();
