/* Accueil : le budget du mois qui rétrécit, avec le détail par catégorie au clic. Retire aussi le bloc « À faire ».
   Donnée : DB.data.reglages.budget (montant prévu chaque mois). */
(() => {
  const accueil = modules.find(m => m.id === 'accueil'), avant = accueil.afficher;
  let ouvert = false, saisie = false;
  function dessiner(s) {
    const budget = Number(DB.data.reglages.budget) || 0, dev = esc(DB.data.reglages.devise || 'DA');
    const ops = DB.liste('finances').filter(t => t.type === 'depense' && t.date.startsWith(aujourdhui().slice(0, 7)));
    const dep = ops.reduce((a, t) => a + t.montant, 0), reste = budget - dep, part = budget ? Math.max(0, reste / budget) : 0;
    const cats = {}; ops.forEach(t => { cats[t.categorie] = (cats[t.categorie] || 0) + t.montant; });
    const bx = (110 - 90 * Math.cos(Math.PI * part)).toFixed(1), by = (110 - 90 * Math.sin(Math.PI * part)).toFixed(1);
    const couleur = part > .25 ? '#aef20c' : '#f08a24';
    const formulaire = `<form class="bu-form"><input name="b" type="number" min="1" inputmode="numeric" value="${budget || ''}" placeholder="Budget du mois (${dev})" aria-label="Budget du mois" required><button>OK</button></form>`;
    s.innerHTML = `<header><h2>Mon budget</h2><span class="ac-pastille">Ce mois</span></header>
      <button type="button" class="bu-jauge" aria-expanded="${ouvert}" aria-label="Voir le détail des dépenses">
        <svg viewBox="0 0 220 128"><path d="M20 110A90 90 0 0 1 200 110" fill="none" stroke="#eceee8" stroke-width="16" stroke-linecap="round"/>
        ${part > 0 ? `<path d="M20 110A90 90 0 0 1 ${bx} ${by}" fill="none" stroke="${couleur}" stroke-width="16" stroke-linecap="round"/>` : ''}
        <text x="110" y="80" text-anchor="middle" fill="#6e736b" font-size="12">${!budget ? 'Dépensé' : reste < 0 ? 'Dépassé de' : 'Il te reste'}</text>
        <text x="110" y="108" text-anchor="middle" fill="${budget && reste < 0 ? '#c9372c' : '#151715'}" font-size="22" font-weight="600">${fmtN(budget ? Math.abs(reste) : dep)} ${dev}</text></svg>
        <small>${budget ? `${fmtN(dep)} dépensés sur ${fmtN(budget)} · ` : ''}${ouvert ? 'fermer ▲' : 'voir le détail ▼'}</small></button>
      ${!budget || saisie ? formulaire : ''}
      ${ouvert ? `<div class="bu-liste">${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, m]) => `<div><span>${esc(c)}</span><b>${fmtN(m)} ${dev}</b><i><u style="width:${m / dep * 100}%"></u></i></div>`).join('') || '<p>Aucune dépense ce mois-ci.</p>'}
        <a href="#finances">+ Ajouter une dépense</a>${budget ? '<button type="button" class="bu-modif">Modifier le budget</button>' : ''}</div>` : ''}`;
    s.querySelector('.bu-jauge').onclick = () => { ouvert = !ouvert; saisie = false; dessiner(s); };
    const modif = s.querySelector('.bu-modif');
    if (modif) modif.onclick = () => { saisie = true; dessiner(s); };
    const f = s.querySelector('.bu-form');
    if (f) f.onsubmit = e => { e.preventDefault(); DB.data.reglages.budget = Number(f.elements.b.value); DB.enregistrer(); saisie = false; dessiner(s); };
  }
  accueil.afficher = el => {
    avant(el);
    el.querySelector('.ta-bloc')?.remove();
    const s = el.querySelector('.ac-resume');
    if (s) dessiner(s);
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
.bu-jauge{display:block;width:100%;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer}.bu-jauge svg{display:block;width:100%;max-width:260px;margin:auto}.bu-jauge small{display:block;color:#6e736b}
.bu-form{display:flex;gap:8px;margin-top:10px}.bu-form input{flex:1;min-width:0;border:0;border-radius:99px;padding:11px 14px;background:#f0f2ec;color:#151715;font:inherit}
.bu-form button{border:0;border-radius:99px;padding:0 18px;background:#aef20c;color:#151715;font:inherit;font-weight:700}
.bu-liste div{display:grid;grid-template-columns:1fr auto;gap:4px;margin-top:12px}.bu-liste i{grid-column:1/-1;height:6px;border-radius:9px;background:#eceee8}.bu-liste u{display:block;height:100%;border-radius:9px;background:#aef20c}
.bu-liste a,.bu-liste button{display:inline-block;margin:14px 14px 0 0;border:0;background:none;padding:0;font:inherit;font-weight:700;color:inherit}
</style>`);
})();
