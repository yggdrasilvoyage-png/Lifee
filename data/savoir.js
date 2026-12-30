/* SAVOIR : base de connaissances de l'application (hors ligne). Valeurs approximatives, repères généraux, pas un avis médical. */
const SAVOIR = {
  /* [nom, kcal, protéines, glucides, lipides] pour 100 g (ou 100 ml) */
  aliments: [
    // Viandes, poissons, œufs
    ['Blanc de poulet cuit',165,31,0,3.6],['Cuisse de poulet cuite',209,26,0,11],['Dinde cuite',135,29,0,1.5],['Bœuf haché 5 % cuit',155,27,0,5],['Bœuf haché 15 % cuit',250,26,0,16],['Agneau cuit',260,26,0,17],['Foie cuit',175,26,4,6],['Merguez cuite',300,17,1,26],
    ['Thon au naturel',115,26,0,1],['Thon à l’huile égoutté',190,26,0,9],['Sardine à l’huile égouttée',210,24,0,12],['Saumon cuit',206,22,0,12],['Merlan cuit',100,22,0,1],['Crevettes cuites',99,21,1,1],['Œuf entier',145,12.5,1,10],['Blanc d’œuf',50,11,1,0],
    // Féculents
    ['Macaronis cuits',155,5.5,30,1],['Macaronis crus',355,12,72,1.5],['Riz blanc cuit',130,2.7,28,0.3],['Riz blanc cru',355,7,79,0.6],['Couscous cuit',112,3.8,23,0.2],['Semoule crue',360,12,73,1],['Pomme de terre cuite',85,2,18,0.1],['Frites',300,3.5,38,15],['Pain blanc',270,9,55,1.5],['Pain complet',245,10,44,3],['Galette (kesra)',310,8,52,8],['Flocons d’avoine',370,13,60,7],
    // Légumineuses
    ['Lentilles cuites',116,9,20,0.4],['Pois chiches cuits',164,9,27,2.6],['Haricots blancs cuits',125,8,22,0.5],
    // Produits laitiers
    ['Lait entier',63,3.2,4.7,3.5],['Lait demi-écrémé',47,3.3,4.8,1.6],['Yaourt nature',60,4,5,2.5],['Fromage blanc 0 %',48,8,4,0],['Emmental',380,28,0,29],['Fromage fondu portion',260,11,6,21],['Beurre',745,0.7,0.6,82],
    // Fruits
    ['Banane',90,1.1,20,0.3],['Pomme',53,0.3,12,0.2],['Orange',47,0.9,9,0.2],['Datte sèche',285,2.5,65,0.4],['Raisin',70,0.7,16,0.2],['Pastèque',32,0.6,7,0.2],['Melon',36,0.8,8,0.2],['Fraise',32,0.7,6,0.3],['Figue fraîche',70,0.8,15,0.3],
    // Légumes
    ['Tomate',18,0.9,3,0.2],['Concombre',13,0.6,2,0.1],['Salade verte',15,1.4,1.5,0.2],['Carotte',36,0.8,7,0.2],['Courgette cuite',18,1,2,0.3],['Oignon',40,1.1,8,0.1],['Poivron',27,1,5,0.3],['Haricots verts cuits',30,2,4,0.2],
    // Matières grasses, sucré, boissons
    ['Huile d’olive',900,0,0,100],['Huile de tournesol',900,0,0,100],['Mayonnaise',700,1,2,76],['Amandes',620,21,9,52],['Cacahuètes',600,26,13,49],['Sucre',400,0,100,0],['Miel',320,0.4,80,0],['Confiture',260,0.4,63,0.1],['Chocolat noir',570,8,35,43],['Biscuits secs',440,7,75,12],['Croissant',420,8,45,23],['Soda sucré',42,0,10.5,0],['Jus d’orange',45,0.7,10,0.1],['Pizza fromage',260,11,30,10]
  ],

  sommeil: {
    min: 7, max: 9,
    message(h, moyenne) {
      if (h < 6) return `Nuit courte : ${h} h, soit ${+(7 - h).toFixed(1)} h sous le minimum conseillé. Évite la caféine l’après-midi et couche-toi plus tôt.`;
      if (h < 7) return `Un peu juste : il te manque ${+(7 - h).toFixed(1)} h. Avance ton coucher de 30 minutes.`;
      if (h <= 9) return moyenne && moyenne < 7 ? 'Bonne nuit, mais ta moyenne reste sous 7 h.' : 'Bonne durée, garde les mêmes horaires.';
      return 'Longue nuit. Si cela se répète avec de la fatigue, parles-en à un médecin.';
    },
    conseils: ['Lève-toi à la même heure chaque jour, même le week-end.', 'Écrans rangés 30 à 60 minutes avant de dormir.', 'Chambre sombre, calme et fraîche.', 'Pas de café dans les 6 à 8 heures avant le coucher.', 'Sieste courte : 20 minutes, avant 15 h.']
  },

  sport: {
    /* MET = intensité. kcal = MET × 3,5 × poids(kg) / 200 × minutes (repos compris) */
    met: { 'Musculation modérée': 4, 'Musculation intense': 6, 'Marche normale': 3.5, 'Marche rapide': 4.5, 'Course 8 km/h': 8.3, 'Course 10 km/h': 10, 'Vélo tranquille': 4, 'Vélo soutenu': 8, 'Natation': 6, 'Corde à sauter': 11, 'Football': 7, 'Étirements / yoga': 2.5, 'Gainage, pompes, abdos': 3.8 },
    kcal(activite, poids, minutes) { return Math.round(this.met[activite] * 3.5 * poids / 200 * minutes); },
    volume(series, reps, kgParHaltere, nbHalteres = 2) { return series * reps * kgParHaltere * nbHalteres; },
    dureeEstimee(series) { return Math.round(series * 2.5); },
    reperes: ['Par semaine : 150 à 300 minutes d’activité modérée, et 2 séances de renforcement.', 'Quand tu réussis toutes tes répétitions proprement, ajoute un peu de poids ou 1 à 2 répétitions.', 'Laisse environ 48 h avant de retravailler fort le même muscle.', 'Une douleur vive ou dans la poitrine : arrête et consulte.']
  },

  nutrition: {
    calculer(aliment, grammes) { const [nom, ...v] = this.trouver(aliment); const [kcal, p, g, l] = v.map(x => Math.round(x * grammes / 100)); return { nom, grammes, kcal, p, g, l }; },
    trouver(nom) { return SAVOIR.aliments.find(a => a[0] === nom); },
    reperes: ['Au moins 5 portions de fruits et légumes par jour.', 'Une source de protéines à chaque repas.', 'L’eau comme boisson principale.', 'Pèse cru ou cuit, mais choisis la bonne ligne.']
  },

  habitudes: {
    /* jours = à partir de combien de jours afficher le message */
    tabac: {
      etapes: [[0,'Après 20 minutes, le rythme cardiaque et la tension baissent.'],[1,'Dès 12 heures, le monoxyde de carbone dans le sang revient à la normale.'],[3,'Le manque est souvent au plus fort la première semaine. Une envie passe en quelques minutes.'],[14,'Entre 2 et 12 semaines, la circulation et la fonction des poumons s’améliorent.'],[30,'Entre 1 et 9 mois, la toux et l’essoufflement diminuent.'],[365,'Après 1 an, le risque de maladie coronarienne est environ deux fois plus faible que celui d’un fumeur.'],[1825,'Entre 5 et 15 ans, le risque d’AVC rejoint celui d’un non-fumeur.'],[3650,'Après 10 ans, le risque de cancer du poumon est environ divisé par deux.']],
      conseils: ['Bois un verre d’eau et attends 5 minutes.', 'Change de lieu dès que l’envie arrive.', 'Un médecin ou un pharmacien peut proposer des substituts nicotiniques : ils augmentent les chances de réussite.']
    },
    intime: { /* aucune chronologie physique n’est établie scientifiquement : messages de motivation seulement */
      etapes: [[0,'Tu as décidé de reprendre la main. Une envie monte puis redescend.'],[3,'Trois jours. Repère les moments et les lieux qui déclenchent l’envie.'],[7,'Une semaine. Remarque ce que tu as fait de ce temps.'],[30,'Un mois. De nouveaux réflexes s’installent avec la répétition.'],[90,'Trois mois. Regarde le chemin parcouru.']],
      conseils: ['Téléphone hors de la chambre la nuit.', 'Active un filtre de contenus adultes.', 'Sors de la pièce, marche ou fais 20 pompes.', 'Un écart n’efface pas tes progrès : note le déclencheur et repars.', 'Si cela pèse sur ta vie ou ton moral, un psychologue peut t’aider.']
    },
    message(type, jours) { return this[type].etapes.filter(e => jours >= e[0]).pop()[1]; }
  }
};
