/**
 * ============================================================================
 * PLI · cotes.js
 * ----------------------------------------------------------------------------
 * LES NOMBRES ET LES MATIÈRES. AUCUNE DÉPENDANCE, ET C'EST LA RAISON D'ÊTRE
 * DE CE FICHIER.
 *
 * Ces données vivaient dans `module.js`, à côté de la géométrie 3D. C'était
 * cohérent tant que la scène était seule à les lire. Elle ne l'est plus :
 * l'interface, l'élévation SVG, la validation de l'URL et les outils en ont
 * besoin, et aucun de ces quatre-là n'a affaire à Three.js.
 *
 * LE BUILD A TRANCHÉ, PAS LE GOÛT.
 *
 * Tant que `config.js` et `interface.js` importaient `module.js`, le graphe
 * de modules tirait `three` dans le MORCEAU D'ENTRÉE, même si aucune des
 * valeurs employées n'en avait besoin. Mesuré au build du 30 novembre :
 *
 *     entrée   482,0 Ko brut · 123,6 Ko gzip      three inclus
 *     dynamique 78,2 Ko brut ·  31,3 Ko gzip
 *
 * Autrement dit, le visiteur sans WebGL téléchargeait le moteur 3D pour ne
 * rien en faire, et la promesse écrite dans `page.js` — « un visiteur sans
 * WebGL ne reçoit jamais ce morceau » — était fausse telle que construite.
 * Le relevé du build est en fin de README.
 *
 * Il n'y a donc PAS de ré-export depuis `module.js` : un seul chemin
 * d'importation pour une seule donnée. Deux chemins valides, et quelqu'un
 * finira par reprendre celui qui tire Three.js.
 * ============================================================================
 */

/* ── les cotes, en mètres ────────────────────────────────────────────────
   Ce sont des dimensions de meuble réel, pas des unités arbitraires : la
   caméra, les lumières et les ombres se règlent une fois pour toutes si
   l'échelle est vraie. Voir GEOMETRIE.md.                                 */

export const COTES = {
  largeur:   0.40,   /* largeur d'une case                                 */
  hauteur:   0.36,   /* hauteur d'une case, flanc compris                  */
  profond:   0.28,   /* profondeur du meuble                               */
  tole:      0.006,  /* épaisseur de la tôle. 4 mm réels, 6 pour la lire   */
  tablette:  0.018   /* chêne massif, 18 mm                                */
};

/* Le flanc monte jusqu'au haut de la case, moins l'épaisseur de la base. */
export const HAUT_FLANC = COTES.hauteur - COTES.tole;

/* La tablette est en retrait de l'épaisseur des flancs : on voit l'arête
   d'acier de chaque côté du bois. C'est ce détail qui dit « inséré » plutôt
   que « posé ». */
export const LARG_TABLETTE = COTES.largeur - 2 * COTES.tole;


/* ── les finitions ───────────────────────────────────────────────────────
   L'acier thermolaqué est MAT. Une rugosité basse donnerait du chrome, et
   du chrome sur du mobilier français en acier plié, ça sonne faux.

   `rugosite` et `metal` ne servent qu'à la scène 3D ; `couleur` sert aussi à
   l'élévation SVG, et c'est voulu — deux vues du même objet ne peuvent pas
   montrer deux couleurs du même acier. `outils/contraste.mjs` lit ces
   couleurs-ci et vérifie que chacune se voit sur le fond de la scène. */

export const ACIERS = {
  noir:   { nom: 'Noir',        couleur: 0x1E2124, rugosite: 0.68, metal: 0.18 },
  casse:  { nom: 'Blanc cassé', couleur: 0xE4E2DC, rugosite: 0.72, metal: 0.10 },
  rouge:  { nom: 'Rouge de repérage', couleur: 0xD8452F, rugosite: 0.66, metal: 0.14 }
};

export const TABLETTES = {
  chene:  { nom: 'Chêne',  couleur: 0xC89B62, rugosite: 0.76, metal: 0.0 },
  frene:  { nom: 'Frêne',  couleur: 0xDCC9A6, rugosite: 0.78, metal: 0.0 },
  acier:  { nom: 'Acier',  couleur: 0x8A9196, rugosite: 0.62, metal: 0.30 }
};


/* ── le fond de la scène ────────────────────────────────────────
   Il était déclaré dans `scene.js`, et c'était sa place tant que seule la
   scène le peignait. L'élévation SVG en a besoin elle aussi — elle doit
   savoir si une finition se voit sur ce fond — et elle n'a pas le droit
   d'importer `scene.js`, qui tire Three.js dans le morceau d'entrée.

   `--atelier` dans `tokens.css` porte la même valeur, et
   `outils/contraste.mjs` vérifie qu'elles ne divergent pas.           */

export const FOND = 0x151719;


/* ── les dimensions annoncées au client ──────────────────────────────────
 *
 * UN SEUL CALCUL, QUATRE APPELANTS : la scène, l'interface, l'élévation et
 * le contrôle de livraison. Une dimension calculée à deux endroits finit par
 * diverger — c'est le motif que la méthode nomme au §6, et il a déjà coûté
 * « 270 compositions » à ce projet.
 *
 * La profondeur ne dépend pas de la configuration : c'est la largeur de la
 * tôle avant pliage, et elle est fixe par construction.
 */

export function dimensions(cfg) {
  return {
    largeur: Math.round(cfg.colonnes * COTES.largeur * 1000),
    hauteur: Math.round(cfg.rangees * COTES.hauteur * 1000),
    profond: Math.round(COTES.profond * 1000)
  };
}
