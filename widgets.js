/* Résumé lu par les widgets Android (aucune donnée n'est envoyée ailleurs). */
window.lifeeWidgets = function () {
  try {
    const r = DB.data.reglages || {}, h = aujourdhui();
    const somme = (l, c) => DB.liste(l).filter(x => x.date === h).reduce((s, x) => s + (Number(x[c]) || 0), 0);
    const taches = DB.liste('taches').filter(t => t.date === h || (!t.fait && t.date < h));
    taches.sort((a, b) => (a.fait - b.fait) || (a.heure || '99').localeCompare(b.heure || '99'));
    const horaires = {};
    for (const mois of Object.values(DB.data.priereHoraires || {})) for (const [j, v] of Object.entries(mois)) if (j >= h) horaires[j] = v;
    return JSON.stringify({
      jour: h,
      pas: window.pasDu ? pasDu(h) : somme('sport', 'pas'), butPas: Number(r.objectifPas) || 8000,
      eau: somme('eau', 'ml'), butEau: (Number(r.objectifEau) || 2) * 1000,
      brulees: Math.round(somme('sport', 'kcal')), mangees: Math.round(somme('repas', 'kcal')), butKcal: Number(r.objectifKcal) || 2000,
      faites: taches.filter(t => t.fait).length, total: taches.length,
      taches: taches.slice(0, 3).map(t => ({ t: t.titre, ok: !!t.fait })),
      priees: [...new Set(DB.liste('priere').filter(x => x.date === h).map(x => x.p))],
      horaires: horaires
    });
  } catch (e) { return ''; }
};
