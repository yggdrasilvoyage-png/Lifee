/* Mes habitudes (habitude à réduire ou arrêter). Le nom n'est affiché qu'à l'intérieur de l'habitude.
   Données : DB.liste('habitudes') = { id, n, nom, type, objectif, cout, quantite, debut, raisons,
                                        ecarts:[{d, quand, raison, note}], resiste:[date] }
   (debut et ecarts[].d sont lus aussi par le tableau de bord et par Bien-être : ne pas les renommer.)
   Règle simple : chaque jour compte comme tenu, sauf ceux où l'on a craqué. */
(function () {
  const TYPES = {
    fumer: { ico: '🚭', nom: 'Arrêter de fumer', unite: 'cigarettes',
      envie: ['Une envie dure en général quelques minutes : attends 10 minutes avant de décider.', 'Bois un grand verre d’eau, lentement.', 'Respire : inspire 4 secondes, expire 6 secondes, plusieurs fois.', 'Bouge : marche 5 minutes, monte des escaliers, passe de l’eau sur ton visage.', 'Occupe tes mains : stylo, balle anti-stress, trombone.', 'Mâche un chewing-gum ou croque une carotte.'],
      preparer: ['Choisis ta date d’arrêt et dis-le à une personne qui peut te soutenir.', 'Jette cigarettes, briquets et cendriers. Lave ce qui sent le tabac.', 'Repère tes moments à risque (café, fin de repas, stress) et prévois une autre habitude pour chacun.', 'Parles-en à un médecin ou à un pharmacien : les substituts nicotiniques et un suivi augmentent tes chances de réussir.'] },
    alcool: { ico: '🍷', nom: 'Réduire l’alcool', unite: 'verres',
      envie: ['Attends 10 minutes : l’envie baisse souvent toute seule.', 'Bois un grand verre d’eau ou une boisson sans alcool que tu aimes.', 'Change de lieu ou appelle quelqu’un.', 'Bouge un peu : marche, étirements, douche.'],
      preparer: ['N’aie pas d’alcool à la maison.', 'Prépare une réponse toute faite pour refuser : « Non merci, ça va. »', 'Repère les situations à risque et prévois une autre activité.', 'Si tu bois beaucoup depuis longtemps, demande conseil à un médecin avant d’arrêter d’un coup.'] },
    sucre: { ico: '🍬', nom: 'Moins de sucre', unite: 'portions',
      envie: ['Bois de l’eau et attends 10 minutes : la faim et l’envie se confondent souvent.', 'Mange un fruit, des noix ou un yaourt nature.', 'Brosse-toi les dents : l’envie passe plus vite.', 'Fais autre chose pendant 10 minutes : marche, appel, rangement.'],
      preparer: ['Ne garde pas de sucreries visibles à la maison.', 'Mange assez de protéines et de fibres pour limiter les fringales.', 'Ne fais pas les courses le ventre vide.'] },
    ecrans: { ico: '📱', nom: 'Moins d’écrans', unite: 'minutes',
      envie: ['Pose le téléphone dans une autre pièce pendant 10 minutes.', 'Fais une chose simple avec tes mains : boire, ranger, écrire.', 'Sors 5 minutes prendre l’air.'],
      preparer: ['Désactive les notifications qui ne sont pas utiles.', 'Charge ton téléphone hors de la chambre.', 'Fixe des plages sans écran (repas, une heure avant de dormir).'] },
    intime: { ico: '🔒', nom: 'Pornographie et excès', unite: '',
      envie: ['Attends 10 minutes : l’envie monte puis redescend, comme une vague.', 'Change tout de suite de pièce et d’activité : sors, marche, passe de l’eau fraîche sur ton visage.', 'Éteins l’écran et éloigne le téléphone de toi.', 'Bouge : quelques pompes, de la corde à sauter, une marche rapide.', 'Respire : inspire 4 secondes, expire 6 secondes, plusieurs fois.', 'Appelle ou écris à quelqu’un, ou relis tes raisons d’arrêter.'],
      preparer: ['Repère tes déclencheurs : ennui, stress, solitude, fatigue, téléphone au lit, moments seul.', 'Mets des barrières : bloqueur de sites ou contrôle parental sur tes appareils, supprime les favoris et les comptes, laisse le téléphone hors de la chambre la nuit.', 'Remplace le moment à risque par une autre routine : sport, lecture, prière, promenade.', 'Dors assez et bouge régulièrement : la fatigue et l’ennui favorisent les rechutes.', 'Si tu n’arrives pas à contrôler cette habitude ou si elle pèse sur ta vie, parles-en à un médecin ou à un psychologue. Il n’y a pas de honte à demander de l’aide.'],
      craque: ['Ne te juge pas durement : la honte pousse souvent à rechuter.', 'Note ce qui l’a déclenché (heure, lieu, émotion) : c’est ce qui t’aidera à l’éviter la prochaine fois.', 'Repars tout de suite, sans attendre demain ni lundi, et renforce une barrière là où ça a lâché.'] },
    autre: { ico: '🎯', nom: 'Autre habitude', unite: '',
      envie: ['Attends 10 minutes : une envie monte puis redescend.', 'Respire lentement : inspire 4 secondes, expire 6 secondes.', 'Change d’endroit ou d’activité.', 'Relis tes raisons d’arrêter.'],
      preparer: ['Repère ce qui déclenche l’envie (lieu, heure, émotion).', 'Prépare une alternative pour chaque déclencheur.', 'Parle de ton projet à quelqu’un qui peut t’encourager.'] }
  };
  const JALONS_FUMER = [
    [0, 'Dès les premières heures : le rythme cardiaque et la tension redescendent, le monoxyde de carbone baisse.'],
    [1, 'Après 1 jour : le monoxyde de carbone a quitté ton sang et tes poumons commencent à se nettoyer.'],
    [2, 'Après 2 jours : le goût et l’odorat s’améliorent.'],
    [3, 'Après 3 jours : tu respires plus facilement et tu as plus d’énergie.'],
    [14, 'Après 2 semaines : la circulation s’améliore, marcher devient plus facile.'],
    [30, 'Après 1 mois : la toux et l’essoufflement diminuent.'],
    [365, 'Après 1 an : ton risque de maladie cardiaque est environ deux fois plus bas que celui d’un fumeur.']
  ];
  const MOTIVS = ['Chaque journée tenue est une victoire. Tu n’as qu’à gagner celle d’aujourd’hui.', 'Tu n’as pas besoin d’être parfait, juste de continuer.', 'Une envie n’est qu’une vague : elle monte, puis elle redescend.', 'Tu fais ça pour toi, et pour celles et ceux qui t’aiment.', 'Un écart n’efface pas ce que tu as déjà construit.', 'Le plus dur, ce sont les premiers jours. Tu es en train de les traverser.', 'Regarde le chemin parcouru, pas seulement celui qui reste.', 'Tu es plus fort que cette envie.'];
  const RAISONS_QUAND = ['Matin', 'Après-midi', 'Soir', 'Nuit'], RAISONS_POURQUOI = ['Ennui', 'Stress', 'Solitude', 'Fatigue', 'Fête ou sortie', 'Autre'];

  let ouvert = null, panneau = '', chrono = null, moisVu = '', jourSel = '', annonce = '';
  const tipsOuverts = new Set(['envie']);
  const liste = () => DB.liste('habitudes');
  const jour = s => Math.round(Date.parse(s) / 864e5);
  const longue = n => new Date(n * 864e5).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const courte = n => new Date(n * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const dev = () => esc(DB.data.reglages.devise || 'DA');
  const nom = h => 'Habitude ' + h.n;
  const typeDe = h => TYPES[h.type] || TYPES.autre;
  const lignes = h => (h.raisons || '').split('\n').map(x => x.trim()).filter(Boolean);
  const champ = (id, t, extra) => `<label for="${id}">${t}</label><input id="${id}" autocomplete="off" ${extra || ''}>`;

  const st = document.createElement('style');
  st.id = 'css-habitudes';
  st.textContent = `.hb-rond{width:160px;height:160px;border-radius:50%;margin:0 auto 10px;display:grid;place-items:center}.hb-rond div{width:132px;height:132px;border-radius:50%;background:var(--carte);display:grid;place-content:center;text-align:center}.hb-rond b{font-size:2.6rem;line-height:1}
.hb-2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.hb-2>*{margin:0}
.hb-mot{border-left:5px solid #AEF20A}.hb-mot p{margin:0 0 6px}.hb-rais{margin:8px 0 0;padding-left:20px}
.hb-mois{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.hb-mois button{width:42px;height:42px;border-radius:50%;border:0;background:rgba(128,128,128,.16);font:inherit;font-size:1.2rem;color:inherit;cursor:pointer}.hb-mois button:disabled{opacity:.3}
.hb-sem,.hb-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.hb-sem span{text-align:center;font-size:.75rem;opacity:.7}
.hb-cal button,.hb-cal i{aspect-ratio:1;border-radius:10px;border:0;font:inherit;font-size:.85rem;font-style:normal;display:grid;place-items:center;position:relative;color:inherit;background:rgba(128,128,128,.14)}
.hb-cal button{cursor:pointer}.hb-cal button:disabled{opacity:.35;cursor:default}
.hb-cal .ok{background:#AEF20A;color:#151715}.hb-cal .ko{background:var(--alerte);color:#fff}.hb-cal .auj{box-shadow:inset 0 0 0 2px currentColor}.hb-cal .sel{outline:3px solid currentColor;outline-offset:1px}
.hb-cal u{position:absolute;bottom:3px;width:5px;height:5px;border-radius:50%;background:currentColor;text-decoration:none}
.hb-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:.8rem;margin-top:8px;opacity:.85}.hb-leg span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;background:#AEF20A}.hb-leg .r:before{background:var(--alerte)}.hb-leg .p:before{border-radius:50%;background:currentColor;width:6px;height:6px}
.hb-jour p{margin:4px 0 12px}.hb-jour .btn{margin-bottom:8px}.hb-jour small,.hb-note{display:block;opacity:.75;font-size:.85rem}
details.carte summary{cursor:pointer;font-weight:700;list-style:none;display:flex;justify-content:space-between;align-items:center}details.carte summary::after{content:"+";font-size:1.3rem}details[open].carte summary::after{content:"–"}
details.carte ul{margin:10px 0 0;padding-left:20px}details.carte li{margin-bottom:6px}
.hb-jal{list-style:none;padding:0!important}.hb-jal li{display:flex;gap:10px}.hb-jal li:not(.fait){opacity:.6}
.hb-sos{text-align:center}.hb-souffle{width:110px;height:110px;border-radius:50%;background:#AEF20A;margin:14px auto;animation:hb-resp 10s ease-in-out infinite}
@keyframes hb-resp{0%{transform:scale(.75)}40%{transform:scale(1.2)}100%{transform:scale(.75)}}@media (prefers-reduced-motion:reduce){.hb-souffle{animation:none}}
.hb-journal{list-style:none;margin:8px 0 0;padding:0}.hb-journal li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid rgba(128,128,128,.2)}.hb-journal li:first-child{border-top:0}.hb-journal button{border:0;background:none;color:var(--alerte);font:inherit;cursor:pointer;padding:6px}
textarea#hb-rais{width:100%;font:inherit;padding:11px 14px;border-radius:14px;border:0;background:rgba(128,128,128,.14);color:inherit;min-height:84px}`;
  document.head.appendChild(st);

  function stats(h) {
    const debut = jour(h.debut), auj = jour(aujourdhui());
    const ko = [...new Set(h.ecarts.map(e => jour(e.d)))].sort((a, b) => a - b);
    let record = 0, depart = debut;
    ko.forEach(k => { record = Math.max(record, k - depart); depart = k + 1; });
    const serie = Math.max(0, auj - depart);
    return { debut, auj, ko, serie, record: Math.max(record, serie), tenus: Math.max(0, auj - debut - ko.filter(k => k < auj).length) };
  }
  const frequent = h => {
    const c = {}; h.ecarts.forEach(e => { const k = e.quand + ' · ' + e.raison; c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  };

  function formulaire(h) {
    const t = h ? h.type || 'autre' : 'fumer';
    return `${champ('hb-nom', 'Nom (visible seulement à l’intérieur)', `maxlength="60" value="${esc(h ? h.nom : '')}"`)}
      <label for="hb-type">Type d’habitude (pour des conseils adaptés)</label><select id="hb-type">${Object.keys(TYPES).map(k => `<option value="${k}"${k === t ? ' selected' : ''}>${TYPES[k].ico} ${TYPES[k].nom}</option>`).join('')}</select>
      ${champ('hb-debut', 'Date de début (tu peux choisir un jour passé)', `type="date" max="${aujourdhui()}" value="${esc(h ? h.debut : aujourdhui())}"`)}
      ${champ('hb-obj', 'Objectif (jours)', `type="number" min="1" value="${esc(h ? h.objectif : 30)}"`)}
      ${champ('hb-qte', 'Combien par jour avant ? (cigarettes, verres… facultatif)', `type="number" min="0" value="${esc(h && h.quantite || '')}"`)}
      ${champ('hb-cout', 'Coût par jour en ' + dev() + ' (facultatif)', `type="number" min="0" value="${esc(h && h.cout || '')}"`)}
      <label for="hb-rais">Mes raisons (une par ligne, facultatif)</label><textarea id="hb-rais" maxlength="400" placeholder="Ma santé&#10;Mon argent&#10;Mes proches">${esc(h && h.raisons || '')}</textarea>`;
  }

  function accueil(el) {
    el.innerHTML = '<h1>Mes habitudes</h1><p class="date">Les noms restent cachés tant que tu n’entres pas.</p>' +
      liste().map(h => `<button class="btn second" data-h="${h.id}">${typeDe(h).ico} ${nom(h)}</button>`).join('') +
      (panneau === 'ajout' ? `<div class="carte">${formulaire(null)}<button class="btn" data-a="creer" style="margin-top:12px">Enregistrer</button></div>` : '<button class="btn" data-a="ajout">+ Ajouter une habitude</button>');
  }

  function calendrier(h, s) {
    const mois = moisVu || aujourdhui().slice(0, 7), y = +mois.slice(0, 4), m = +mois.slice(5), nb = new Date(y, m, 0).getDate();
    const decal = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const premier = h.debut.slice(0, 7), dernier = aujourdhui().slice(0, 7);
    let cases = '<i aria-hidden="true" style="background:none"></i>'.repeat(decal);
    for (let i = 1; i <= nb; i++) {
      const d = mois + '-' + String(i).padStart(2, '0'), j = jour(d), ko = s.ko.includes(j), envie = h.resiste.includes(d);
      const etat = ko ? 'craqué' : j < s.debut ? 'avant le début' : j > s.auj ? 'à venir' : j === s.auj ? 'aujourd’hui, tenu jusqu’ici' : 'tenu';
      const cls = [ko ? 'ko' : j >= s.debut && j <= s.auj ? 'ok' : '', j === s.auj ? 'auj' : '', d === jourSel ? 'sel' : ''].filter(Boolean).join(' ');
      cases += `<button type="button" class="${cls}" data-a="jour" data-d="${d}"${j < s.debut || j > s.auj ? ' disabled' : ''} aria-pressed="${d === jourSel}" aria-label="${longue(j)} : ${etat}${envie ? ', envie surmontée' : ''}">${i}${envie ? '<u aria-hidden="true"></u>' : ''}</button>`;
    }
    const titre = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return `<div class="hb-mois"><button type="button" data-a="mois" data-v="-1" aria-label="Mois précédent"${mois <= premier ? ' disabled' : ''}>‹</button><strong>${esc(titre)}</strong><button type="button" data-a="mois" data-v="1" aria-label="Mois suivant"${mois >= dernier ? ' disabled' : ''}>›</button></div>
      <div class="hb-sem" aria-hidden="true">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="hb-cal">${cases}</div>
      <p class="hb-leg"><span>Jour tenu</span><span class="r">Jour où tu as craqué</span><span class="p">Envie surmontée</span></p>`;
  }

  function panneauJour(h, s) {
    const j = jour(jourSel), ko = s.ko.includes(j), nbEnvies = h.resiste.filter(d => d === jourSel).length;
    const etat = ko ? '⚠️ Tu as craqué ce jour-là.' : j === s.auj ? '✅ Tenu jusqu’ici aujourd’hui.' : '✅ Jour tenu.';
    const form = panneau === 'craque' ? `<div class="carte" style="margin:10px 0 0"><strong>Que s’est-il passé ?</strong>
        <label for="hb-quand">Quand ?</label><select id="hb-quand">${RAISONS_QUAND.map(x => `<option>${x}</option>`).join('')}</select>
        <label for="hb-raison">Pourquoi ?</label><select id="hb-raison">${RAISONS_POURQUOI.map(x => `<option>${x}</option>`).join('')}</select>
        ${champ('hb-note', 'Une note pour toi (facultatif)', 'maxlength="120"')}
        <button class="btn" data-a="noter" style="margin-top:12px">Noter ce craquage</button><button class="btn second" data-a="annuler" style="margin-top:8px">Annuler</button></div>` : '';
    return `<div class="carte hb-jour"><strong>${longue(j)}</strong><p>${etat}${nbEnvies ? ` ${nbEnvies} envie${nbEnvies > 1 ? 's' : ''} surmontée${nbEnvies > 1 ? 's' : ''}.` : ''}</p>
      <button class="btn" data-a="resiste">💪 J’ai résisté à une envie ce jour-là</button>
      ${ko ? '<button class="btn second" data-a="retirerko">Retirer le craquage de ce jour</button>' : '<button class="btn second" data-a="craque">⚠️ J’ai craqué ce jour-là</button>'}
      <small>Chaque jour compte comme tenu, sauf ceux où tu craques. « J’ai résisté » ajoute seulement une envie surmontée à tes statistiques.</small>${form}</div>`;
  }

  function conseils(h, s) {
    const t = typeDe(h), ul = a => '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
    const bloc = (id, titre, corps) => `<details class="carte" data-tip="${id}"${tipsOuverts.has(id) ? ' open' : ''}><summary>${titre}</summary>${corps}</details>`;
    let html = bloc('envie', 'Quand l’envie arrive', ul(t.envie)) + bloc('preparer', 'Pour bien préparer', ul(t.preparer));
    if (h.type === 'fumer') {
      html += bloc('corps', 'Ce qui change dans ton corps', '<ul class="hb-jal">' + JALONS_FUMER.map(([j, txt]) => {
        const fait = s.serie >= j, reste = j - s.serie;
        return `<li class="${fait ? 'fait' : ''}"><span aria-hidden="true">${fait ? '✅' : '⏳'}</span><span>${esc(txt)}${fait ? '' : ` <em>(dans ${reste} jour${reste > 1 ? 's' : ''})</em>`}</span></li>`;
      }).join('') + '</ul><small class="hb-note">Repères courants de santé publique : chacun évolue à son rythme.</small>');
    }
    return html + bloc('craque', 'Si tu craques', ul(t.craque || ['Un écart n’est pas un échec : il ne supprime ni tes jours ni ce que tu as appris.', 'Note ce qui l’a déclenché : le journal t’aide à le repérer.', 'Repars tout de suite, sans attendre demain ni lundi.']));
  }

  function detail(el, h) {
    const s = stats(h), t = typeDe(h), pct = Math.min(100, s.serie / h.objectif * 100), raisons = lignes(h);
    if (!jourSel || jour(jourSel) < s.debut || jour(jourSel) > s.auj) jourSel = aujourdhui();
    const mot = s.serie >= h.objectif ? 'Objectif atteint ! 🎉 Tu peux en fixer un nouveau avec « Modifier ».' : MOTIVS[(s.auj + h.n) % MOTIVS.length];
    const journal = [...h.ecarts.map((e, i) => ({ k: 'e', i, d: e.d, t: '⚠️ Craquage' + (e.quand ? ' · ' + e.quand + (e.raison ? ', ' + e.raison.toLowerCase() : '') : '') + (e.note ? ' · ' + e.note : '') })),
      ...h.resiste.map((d, i) => ({ k: 'r', i, d, t: '💪 Envie surmontée' }))].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 10);
    const choixType = h.type ? '' : `<div class="carte"><strong>Quel type d’habitude ?</strong><p class="hb-note" style="margin-bottom:10px">Pour te donner des conseils adaptés.</p>${Object.keys(TYPES).map(k => `<button class="btn second" style="margin-bottom:8px" data-a="type" data-t="${k}">${TYPES[k].ico} ${TYPES[k].nom}</button>`).join('')}</div>`;
    const unite = t.unite ? t.unite[0].toUpperCase() + t.unite.slice(1) : '';
    el.innerHTML = `<button class="btn second" data-a="retour">‹ Mes habitudes</button><h1 style="margin-top:14px">${esc(h.nom)}</h1><p class="date">${nom(h)} · ${t.nom}</p>
      ${annonce ? `<div class="carte" role="status"><strong>${esc(annonce)}</strong></div>` : ''}
      <div class="carte" style="text-align:center"><div class="hb-rond" style="background:conic-gradient(var(--accent) ${pct}%,var(--accent-clair) 0)"><div><b>${s.serie}</b><small>jour${s.serie > 1 ? 's' : ''} sans</small></div></div><p>Objectif : ${h.objectif} jours · Record : ${s.record}</p></div>
      ${choixType}
      <div class="carte hb-mot"><p><strong>Pour aujourd’hui</strong></p><p>${esc(mot)}</p>${raisons.length ? `<p style="margin-top:10px"><strong>Mes raisons</strong></p><ul class="hb-rais">${raisons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<small class="hb-note">Ajoute tes raisons avec « Modifier » : elles t’aideront les jours difficiles.</small>'}</div>
      <button class="btn" data-a="sos">🆘 J’ai une envie maintenant</button><div class="carte hb-sos" id="hb-sos" hidden style="margin-top:10px"></div>
      <h2 style="margin:18px 0 8px">Noter une journée</h2>
      <div class="carte">${calendrier(h, s)}</div>${panneauJour(h, s)}
      <div class="hb-2"><div class="carte"><p>Envies surmontées</p><h2 style="margin:0">${h.resiste.length}</h2></div>${h.cout ? `<div class="carte"><p>Argent économisé</p><h2 style="margin:0">${(s.tenus * h.cout).toLocaleString('fr-FR')} ${dev()}</h2></div>` : ''}${h.quantite && unite ? `<div class="carte"><p>${esc(unite)} évitées</p><h2 style="margin:0">${(s.tenus * h.quantite).toLocaleString('fr-FR')}</h2></div>` : ''}</div>
      <div class="carte"><p>Déclencheur le plus fréquent</p><strong>${esc(frequent(h) || 'Pas encore de donnée')}</strong></div>
      <h2 style="margin:18px 0 8px">Conseils</h2>${conseils(h, s)}
      <div class="carte"><strong>Journal</strong>${journal.length ? `<ul class="hb-journal">${journal.map(x => `<li><span>${courte(jour(x.d))} · ${esc(x.t)}</span><button type="button" data-a="sup-${x.k}" data-i="${x.i}" aria-label="Supprimer cette ligne du journal">✕</button></li>`).join('')}</ul>` : '<p class="hb-note" style="margin-top:6px">Rien pour l’instant. Touche un jour du calendrier pour noter une envie ou un craquage.</p>'}</div>
      ${panneau === 'modif' ? `<div class="carte">${formulaire(h)}<button class="btn" data-a="garder" style="margin-top:12px">Enregistrer les changements</button></div>` : ''}
      <button class="btn second" data-a="modif">${panneau === 'modif' ? 'Fermer' : 'Modifier les informations'}</button>
      <button class="sup" data-a="supprimer">Supprimer cette habitude</button>`;
    annonce = '';
  }

  function rendre(el) {
    clearInterval(chrono);
    const h = liste().find(x => x.id === ouvert);
    h ? detail(el, h) : accueil(el);
    el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { ouvert = +b.dataset.h; panneau = ''; moisVu = ''; jourSel = ''; rendre(el); window.scrollTo(0, 0); });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => agir(el, h, b.dataset.a, b.dataset));
    el.querySelectorAll('details[data-tip]').forEach(d => d.ontoggle = () => { d.open ? tipsOuverts.add(d.dataset.tip) : tipsOuverts.delete(d.dataset.tip); });
  }

  function sos(el, h) {
    const z = el.querySelector('#hb-sos'), astuces = typeDe(h).envie, raison = lignes(h)[0];
    z.hidden = false; clearInterval(chrono);
    let reste = 120;
    const pas = () => {
      if (!z.isConnected) return clearInterval(chrono);
      if (reste > 0) {
        const phase = (120 - reste) % 10 < 4 ? 'Inspire' : 'Expire';
        z.innerHTML = `<div class="hb-souffle" aria-hidden="true"></div><h2 style="margin:0">${phase}</h2><p>${reste} s</p><p class="hb-note">${esc(astuces[Math.floor((120 - reste) / 25) % astuces.length])}</p>${raison ? `<p><strong>Ta raison : ${esc(raison)}</strong></p>` : ''}<button class="btn second" data-stop="1">Arrêter</button>`;
      } else {
        clearInterval(chrono);
        z.innerHTML = '<h2 style="margin:0 0 10px">Terminé. L’envie a-t-elle baissé ?</h2><button class="btn" data-fin="r">💪 Oui, j’ai résisté</button><button class="btn second" style="margin-top:8px" data-fin="c">⚠️ J’ai craqué</button>';
      }
      z.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => { clearInterval(chrono); z.hidden = true; });
      z.querySelectorAll('[data-fin]').forEach(b => b.onclick = () => {
        jourSel = aujourdhui(); moisVu = '';
        if (b.dataset.fin === 'r') { h.resiste.push(aujourdhui()); DB.enregistrer(); annonce = 'Bravo, envie surmontée.'; }
        else panneau = 'craque';
        rendre(el);
      });
      reste--;
    };
    pas(); chrono = setInterval(pas, 1000);
  }

  function agir(el, h, a, d) {
    const v = id => { const x = el.querySelector('#' + id); return x ? x.value.trim() : ''; };
    const lireForm = () => {
      const debut = v('hb-debut') || aujourdhui();
      return { nom: v('hb-nom'), type: v('hb-type') || 'autre', debut: debut > aujourdhui() ? aujourdhui() : debut, objectif: Math.max(1, Math.round(+v('hb-obj')) || 30), quantite: Math.max(0, +v('hb-qte') || 0), cout: Math.max(0, +v('hb-cout') || 0), raisons: v('hb-rais') };
    };
    if (a === 'sos') return sos(el, h);
    if (a === 'ajout') panneau = 'ajout';
    else if (a === 'retour') { ouvert = null; panneau = ''; }
    else if (a === 'creer') {
      const f = lireForm(); if (!f.nom) return message('Écris un nom.');
      liste().push({ id: Date.now(), n: Math.max(0, ...liste().map(x => x.n)) + 1, ...f, ecarts: [], resiste: [] });
      panneau = '';
    }
    else if (a === 'modif') panneau = panneau === 'modif' ? '' : 'modif';
    else if (a === 'garder') {
      const f = lireForm(); if (!f.nom) return message('Écris un nom.');
      Object.assign(h, f); panneau = ''; moisVu = ''; message('Habitude modifiée');
    }
    else if (a === 'type') h.type = d.t;
    else if (a === 'mois') { const m = moisVu || aujourdhui().slice(0, 7), dt = new Date(+m.slice(0, 4), +m.slice(5) - 1 + (+d.v), 1); moisVu = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); rendre(el); return; }
    else if (a === 'jour') { jourSel = d.d; panneau = ''; rendre(el); return; }
    else if (a === 'resiste') { h.resiste.push(jourSel || aujourdhui()); annonce = 'Bravo, envie surmontée.'; }
    else if (a === 'craque') { panneau = 'craque'; rendre(el); return; }
    else if (a === 'annuler') { panneau = ''; rendre(el); return; }
    else if (a === 'noter') {
      h.ecarts.push({ d: jourSel, quand: v('hb-quand'), raison: v('hb-raison'), note: v('hb-note') });
      panneau = ''; annonce = 'Noté. Un écart n’efface pas tes progrès : tu repars dès maintenant.';
    }
    else if (a === 'retirerko') h.ecarts = h.ecarts.filter(e => e.d !== jourSel);
    else if (a === 'sup-e') h.ecarts.splice(+d.i, 1);
    else if (a === 'sup-r') h.resiste.splice(+d.i, 1);
    else if (a === 'supprimer') { if (!confirm('Supprimer cette habitude et son historique ?')) return; liste().splice(liste().indexOf(h), 1); ouvert = null; }
    DB.enregistrer(); rendre(el);
  }

  registerModule({ id: 'habitude', titre: 'Mes habitudes', parent: 'bienetre', ordre: 32,
    afficher(el) { ouvert = null; panneau = ''; moisVu = ''; jourSel = ''; annonce = ''; rendre(el); } });
})();
