/* Rubrique Bien-être : cartes photo avec l'info du jour. */
registerModule({
  id: 'bienetre', titre: 'Bien-être', ordre: 2,
  afficher(el) {
    const nuit = totalDe(duJourDe('sommeil'), 'minutes'), kcal = totalDe(duJourDe('repas'), 'kcal'), sport = totalDe(duJourDe('sport'), 'sec') / 60;
    // prochaine prière, d'après les horaires déjà chargés par la rubrique Prière
    const maintenant = new Date(), h = DB.data.priereHoraires?.[aujourdhui().slice(0, 7)]?.[aujourdhui()];
    const i = h ? h.findIndex(x => new Date(aujourdhui() + 'T' + x) > maintenant) : -1;
    // meilleure série en cours, sans le nom de l'habitude
    const num = d => Math.round(Date.parse(d) / 864e5);
    const serie = Math.max(0, ...DB.liste('habitudes').map(x => num(aujourdhui()) - Math.max(num(x.debut), ...(x.ecarts || []).map(e => num(e.d) + 1))));
    hubPhotos(el, 'Bien-être', 'Prendre soin de ton corps', [
      { id: 'sommeil', titre: 'Sommeil', valeur: nuit ? enHeures(nuit) : 'À noter', sous: 'cette nuit · objectif ' + (Number(DB.data.reglages.objectifSommeil) || 8) + ' h', image: 'banniere-sommeil' },
      { id: 'repas', titre: 'Repas', valeur: fmtN(kcal) + ' kcal', sous: 'sur ' + fmtN(Number(DB.data.reglages.objectifKcal) || 2000) + ' aujourd’hui', image: 'banniere-repas' },
      { id: 'sport', titre: 'Sport', valeur: sport ? enHeures(sport) : 'Séance à faire', sous: 'aujourd’hui', image: 'banniere-sport' },
      { id: 'priere', titre: 'Prière', valeur: i >= 0 ? ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'][i] + ' · ' + h[i] : 'Horaires', sous: i >= 0 ? 'prochaine prière' : 'touche pour les voir', image: 'priere-fond' },
      { id: 'habitude', titre: 'Habitude à réduire', valeur: serie + (serie > 1 ? ' jours' : ' jour'), sous: 'compteur privé', image: 'banniere-habitude' },
      { id: 'defis', titre: 'Défis', valeur: 'Défi du jour', sous: 'gagne des points et des badges', image: 'banniere-seance' }
    ]);
  }
});
