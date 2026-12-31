/* Thème clair / sombre. « auto » suit le réglage du téléphone. Choix gardé dans DB.data.reglages.theme. */
(function () {
  const pref = window.matchMedia('(prefers-color-scheme: dark)');
  function choix() {
    try { return JSON.parse(localStorage.getItem('vie2027'))?.reglages?.theme || 'auto'; } catch (e) { return 'auto'; }
  }
  function appliquer() {
    const c = DB.data.reglages.theme || choix(), sombre = c === 'sombre' || (c === 'auto' && pref.matches);
    document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = sombre ? '#0B0D17' : '#F6F7F4';
  }
  pref.addEventListener?.('change', appliquer);
  DB.charger(); appliquer();
  window.addEventListener('hashchange', appliquer);   // couvre aussi une sauvegarde restaurée

  /* Le choix du thème, en haut de la page Réglages */
  const m = modules.find(x => x.id === 'reglages'), origine = m.afficher;
  m.afficher = el => {
    origine.call(m, el);
    const t = DB.data.reglages.theme || 'auto';
    const bloc = document.createElement('div');
    bloc.className = 'carte';
    bloc.innerHTML = '<label for="th-choix" style="margin-top:0">Thème de l\'application</label><select id="th-choix">' +
      [['auto', 'Automatique (comme le téléphone)'], ['clair', 'Clair'], ['sombre', 'Sombre']]
        .map(([v, l]) => `<option value="${v}"${t === v ? ' selected' : ''}>${l}</option>`).join('') + '</select>';
    bloc.querySelector('select').onchange = e => { DB.data.reglages.theme = e.target.value; DB.enregistrer(); appliquer(); message('Enregistré'); };
    const repere = el.querySelector('.pl-noir');   // carte « Sauvegarde » de l'onglet Réglages
    repere ? repere.insertAdjacentElement('beforebegin', bloc) : el.append(bloc);
  };
})();
