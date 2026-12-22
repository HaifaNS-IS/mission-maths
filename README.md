# Mission Maths

Outil de rattrapage en maths pour un élève de 3e / 4e : équations du 1er et du 2nd degré, repère, fonctions affines.
Leçons courtes, saisie de chaque étape du calcul, diagnostic de l'erreur commise, suivi pour le parent.

Contenu livré : test diagnostic (P0), nombres relatifs (P1), calcul littéral (P2), équations simples (P3), équations complètes (P4), second degré (P5 : a, b, c, discriminant, √Δ, x₁ et x₂, chaque étape jugée à partir des valeurs de l'élève), et la révision géométrie et trigonométrie (G1 à G6 : distance, milieu, pente et équation de droite, intersections avec les axes, exercice combiné, Pythagore ; valeur exacte ou arrondie au centième, au format des fiches de la prof ; G7 : la fiche trigo, triangles dessinés et corrigé à déplier). Lot 4a (v0.6.0) : un repère dessiné de −6 à 6 où l'on place un point au toucher (`js/repere.js`) ; repère et points (P6 : lire, placer, point sur un axe) ; fonctions affines au format du tableau du contrôle (P7 : m, b, point sur l'axe des ordonnées, sens de variation, la ligne vide, tracer depuis m et b ; `js/affine.js`) ; les leçons de P8 (axes), P10 (équation d'une droite) et P11 (milieu et distance), ouvertes même quand le palier est fermé. Bases B1 (fractions) et B2 (carrés et racines), hors chaîne. Lot 5 : trigonométrie (P13, `js/trigono.js`) et Pythagore (P12, v0.8.2, dans `js/geo.js`), avec des triangles rectangles dessinés dans toutes les orientations (`js/triangle.js`), au format des fiches de la prof ; ouverts d'office. Sans aide (série seul, jumeau, examen), la copie est jugée puis relue par `js/copie.js` : les explications se recalculent, elles ne sont pas enregistrées. Une échelle d'aide à 4 marches guide l'élève sans jamais lui donner la ligne avant la 5e erreur.

- **Site** : page statique servie par GitHub Pages.
- **Données** : base Firebase Firestore. Chaque famille a une clé secrète de 32 caractères, transmise par lien (`#eleve=…` ou `#parent=…`). La clé n'est jamais dans ce dépôt.
- **Règles de la base** : `firestore.rules` (lecture et écriture seulement avec une clé de famille, connexion anonyme obligatoire, aucune liste des familles).
- Ce dépôt est public : il ne contient aucune donnée personnelle.

## Tests

```
npm install
node tests/lancer.js                                         # moteur (Node, sans réseau)
node tests/avec-emulateur.js tests/base/firestore.js         # base, contre l'émulateur Firebase
node tests/avec-emulateur.js tests/navigateur/e2e.js         # de bout en bout dans Chrome (Playwright)
node tests/navigateur/ecrans.js                              # affichage sur 7 tailles d'écran, chaque étape de chaque série, l'accueil et les leçons (sans émulateur)
node tests/navigateur/robot.js                               # le robot élève : chaque exercice, avec ses erreurs, l'échelle d'aide, les reprises (5 à 8 min, sans émulateur)
node tests/navigateur/reel.js [adresse]                      # recette contre la vraie base (famille d'essai effacée à la fin)
```

`node tests/livrer.js` lance tout, sous Chrome et sous WebKit, et refuse la livraison au premier rouge (`--envoyer` : publie, puis vérifie le site).

Le robot (`tests/navigateur/robot*.js`) joue dans la vraie page comme un élève qui se trompe, et contrôle chaque écran affiché. Une piste à suivre après un défaut trouvé à la main : écrire d'abord le contrôle qui l'aurait vu.
Options : `--complet` (7 tailles, 3 graines, mode sombre), `--tailles`, `--graine`, `--gen`, `--seulement couples|pages|parcours`. `APP=/chemin/vers/une/autre/version` rejoue les mêmes contrôles sur une autre version.
`tests/navigateur/reprises-v0.8.2.json` : ce que l'ancienne version écrivait ; une nouvelle version doit toujours savoir le rouvrir.

Les tests navigateur passent aussi sous le moteur de Safari (WebKit), celui de l'iPhone de l'élève, à chaque lot :

```
node /opt/npm-tools/node_modules/playwright/cli.js install webkit   # une fois par machine
MOTEUR=webkit node tests/avec-emulateur.js tests/navigateur/e2e.js
MOTEUR=webkit node tests/navigateur/reel.js https://haifans-is.github.io/mission-maths/
```

Le cœur maths (`js/`) est en JavaScript pur : le même fichier tourne dans l'app et dans les tests.
