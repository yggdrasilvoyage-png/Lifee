# Rubrique Sommeil : design et fonctionnalités

Document du 30 décembre 2026, pour l'application Lifee (« Ma vie 2027 »).
À ranger dans le dépôt, par exemple dans un dossier `docs/`.

## Pourquoi

Aujourd'hui, la rubrique Sommeil est vide : elle affiche seulement « Ce module sera construit à la tâche 3 ».
Le but est de suivre ses nuits au quotidien et de voir d'un coup d'œil si on dort assez, sans que ce soit compliqué.
Le style s'inspire d'une capture d'écran fournie (ambiance de nuit violette, grand anneau d'heures dormies, résumé du jour, semaine, barres de sommeil).

## Ce qu'on construit

1. **Enregistrer une nuit** : heure de coucher, heure de réveil, note de repos de 1 à 5. La durée se calcule toute seule, même quand on se couche avant minuit.
2. **Un grand anneau** qui montre les heures dormies sur l'objectif (8 h par défaut), avec la durée écrite au centre (ex. « 7 h 30 min ») et, dessous, l'heure de coucher et de réveil.
3. **Une bande de 7 jours** (les 6 jours précédents et aujourd'hui). On touche un jour pour voir sa nuit. Un point marque les jours qui ont une nuit enregistrée.
4. **Un résumé** de la nuit choisie et de la semaine :
   - note de la nuit en pourcentage ;
   - durée de la nuit ;
   - moyenne des 7 derniers jours, avec une flèche hausse ou baisse par rapport aux 7 jours d'avant ;
   - dette de sommeil sur 7 jours.
5. **Un graphique de la semaine** : une barre par jour (durée) et une ligne pour l'objectif.
6. **Modifier ou supprimer** une nuit enregistrée (avec confirmation avant de supprimer, comme dans Finances).
7. **Objectif d'heures réglable** depuis la rubrique.
8. **Un thème de nuit** (fond sombre violet, accents pastel jaune, vert, bleu et lilas, anneau blanc) appliqué seulement à la rubrique Sommeil.

## Ce qu'on ne construit pas (pour l'instant)

- **Alarme ou réveil** : reporté. L'application web ne peut pas faire sonner une alarme de façon fiable quand elle est fermée. Si on l'ajoute plus tard, ce sera un réveil de secours à côté de l'alarme du téléphone, avec un écran de nuit (grande horloge et compte à rebours) sous l'anneau.
- **Sommeil profond et rythme cardiaque** : une application web ne les mesure pas, et il n'y a pas de montre connectée. Ils ne sont pas dans cette première version. On pourra ajouter deux champs facultatifs à saisir à la main si une montre est utilisée un jour.
- L'écran d'introduction (« Get Started ») de la capture.
- Toute connexion à une montre, à un serveur ou à un compte : tout reste dans le téléphone.
- Changer le style des autres rubriques.
- Changer la tuile Sommeil de l'accueil : elle continue d'afficher le nombre de nuits enregistrées.

## Ce qui serait un échec, même si ça marche techniquement

- Afficher des chiffres inventés ou des « dettes » pour des jours où rien n'a été enregistré.
- Casser les autres rubriques, la navigation ou la sauvegarde existante.
- Une page qui ne marche plus sans internet (l'application doit rester utilisable hors ligne).
- Un écran sombre illisible : textes trop pâles, boutons trop petits.

## Contraintes du projet (à respecter)

- Un fichier par rubrique : tout le code du sommeil reste dans `modules/sommeil.js`.
- On utilise ce que le noyau fournit : `DB`, `registerModule`, `esc`, `aujourdhui`, `message`.
- Les nuits sont stockées dans `DB.liste('sommeil')`, puis `DB.enregistrer()` après chaque modification.
- La rubrique reste une sous-rubrique de Bien-être (`parent: 'bienetre'`).
- À la fin, changer `VERSION` dans `sw.js` (de `vie2027-v6` à `vie2027-v7`), sinon le téléphone garde l'ancienne version.
- Pas de nouveau fichier : donc rien à ajouter dans `index.html` ni dans la liste de `sw.js`.
- Pas de bibliothèque externe : tout en HTML, CSS et JavaScript simples. L'anneau et les barres se dessinent en SVG.
- Le style de la rubrique est écrit dans le fichier du module (injecté une seule fois) et ne s'applique qu'à elle. Il ne doit pas modifier le reste de `style.css`.
- La barre de navigation du bas reste visible. Le fond de nuit doit passer dessous et couvrir tout l'écran.
- Textes de l'interface en français.

## Approches considérées

1. **Saisie à la main, thème de nuit seulement dans Sommeil (retenue, mon choix).** Simple, privée, fidèle à la capture, ne touche pas au reste.
2. **Ajouter un réveil et un écran de nuit tout de suite.** Plus de code et une promesse qu'on ne peut pas tenir à coup sûr. Reportée par toi.
3. **Mesurer le sommeil automatiquement (montre, capteurs, serveur).** Impossible avec une application web privée sans serveur. Écartée.
4. **Passer toute l'application en thème de nuit.** Beaucoup plus de travail et hors sujet pour cette tâche. Écartée.

## Données

Une nuit = une entrée dans `DB.liste('sommeil')` :

```
{ id: Date.now(), date: '2026-12-30', coucher: '23:30', reveil: '07:00', minutes: 450, note: 4 }
```

- `date` est le jour du **réveil**. Une nuit appartient au jour où on se réveille.
- Une seule nuit par date. Si on enregistre une date qui existe déjà, on remplace la nuit existante après confirmation.
- `minutes` est calculé à l'enregistrement (voir règles ci-dessous).
- L'objectif est stocké dans `DB.data.reglages.objectifSommeil` (en heures, 8 par défaut). Si la clé est absente, on prend 8.

## Règles de calcul

- **Durée** : (réveil − coucher) modulo 24 h. 23:30 → 07:00 donne 7 h 30. 01:00 → 09:00 donne 8 h.
- Si coucher et réveil sont identiques, on refuse avec un message. Si la durée dépasse 14 h, on demande confirmation.
- **Note de la nuit (%)** : durée ÷ objectif × 100, arrondie, plafonnée à 100.
- **Moyenne 7 jours** : moyenne des durées des nuits enregistrées sur les 7 derniers jours. La variation compare avec la moyenne des 7 jours précédents. On n'affiche la flèche que si les deux périodes ont au moins une nuit.
- **Dette de sommeil 7 jours** : somme, sur les nuits enregistrées des 7 derniers jours, de max(0, objectif − durée). Les jours sans nuit ne comptent pas.
- Les périodes de 7 jours se terminent aujourd'hui.

## L'écran

```
 ← Bien-être
 Sommeil

       ╭──────────╮    anneau : heures dormies
       │   7 h    │    sur l'objectif (8 h par défaut)
       │  30 min  │
       ╰──────────╯
  Coucher 23:30  ·  Réveil 07:00

 [Sam 12][Dim 13][Lun 14][Mar 15]…   7 derniers jours

 Résumé
  Note de la nuit 82 %     Durée 7 h 30
  Moyenne 7 jours ▲ 4 %    Dette de sommeil 1 h 10

 Cette semaine : barres de durée + ligne d'objectif
 [ + Enregistrer ma nuit ]
```

- **Jour affiché au départ** : la nuit d'aujourd'hui si elle existe, sinon la plus récente.
- **Formulaire « Enregistrer ma nuit »** : date (aujourd'hui par défaut), heure de coucher et heure de réveil (pré-remplies avec la dernière nuit), note de 1 à 5. Un seul bouton pour valider.
- **Sans aucune nuit** : l'anneau est vide, avec « — » au centre, et un message qui invite à enregistrer la première nuit. Pas de pourcentage ni de moyenne affichés.
- **Après un enregistrement** : message de confirmation (`message(...)`), puis l'écran se met à jour sur la nuit enregistrée.

## Accessibilité

- Boutons et zones à toucher d'au moins 44 px.
- Contraste suffisant du texte sur le fond sombre.
- L'anneau et les barres ont un texte équivalent (par exemple « 7 h 30 dormies sur 8 h »).
- Animation de l'anneau coupée si `prefers-reduced-motion` est activé, comme déjà fait ailleurs dans l'application.

## Laissé au développeur

- Les couleurs exactes, les dégradés, les espacements et les arrondis (en gardant l'esprit de la capture).
- La façon de dessiner l'anneau et les barres en SVG.
- Le formulaire : panneau dans la page, ou fenêtre qui monte du bas.
- Le détail des textes affichés.

## À vérifier une fois construit

- 23:30 → 07:00 = 7 h 30 ; 01:00 → 09:00 = 8 h ; 22:00 → 06:00 = 8 h.
- Coucher = réveil : refusé avec un message.
- Enregistrer deux fois la même date : la première nuit est remplacée, pas dupliquée.
- Aucune nuit : écran vide propre, sans erreur dans la console.
- Une seule nuit : pas de flèche de variation.
- Modifier puis supprimer une nuit.
- Les nuits sont bien dans la sauvegarde téléchargée, et reviennent après restauration.
- La tuile Sommeil de l'accueil compte le bon nombre de nuits.
- Les autres rubriques ont gardé leur style clair.
- Après le changement de `VERSION`, le téléphone charge bien la nouvelle version.
