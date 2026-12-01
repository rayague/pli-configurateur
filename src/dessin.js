/**
 * ============================================================================
 * PLI · dessin.js
 * ----------------------------------------------------------------------------
 * L'ÉLÉVATION. C'EST ELLE QUI TIENT LA PAGE QUAND LA 3D N'EST PAS LÀ.
 *
 * Le brief exige que le visiteur puisse composer son étagère et demander son
 * devis même si le contexte WebGL échoue. Une page qui, dans ce cas, n'offre
 * plus que des boutons radio n'est pas un configurateur : c'est un
 * formulaire.
 *
 * Ce fichier dessine donc la même étagère en SVG, depuis les MÊMES cotes que
 * le modèle 3D. Deux vues d'un seul objet, pas deux objets.
 *
 * TROIS RAISONS DE PRÉFÉRER UN DESSIN TECHNIQUE À UNE IMAGE
 *
 *   1. Il n'a besoin ni de WebGL, ni de JavaScript au premier rendu : la
 *      configuration par défaut est écrite dans `index.html`, et
 *      `outils/verifier.mjs` refuse de passer si elle a dérivé de ce
 *      fichier-ci.
 *   2. Il pèse quelques kilo-octets et il est net à toute échelle.
 *   3. C'est le registre de l'atelier. Une élévation cotée est ce qu'un
 *      fabricant de mobilier en acier plié dessine réellement.
 *
 * LE CADRE EST FIXE, L'OBJET BOUGE DEDANS
 *
 * Le `viewBox` ne change jamais. L'objet est mis à l'échelle pour y tenir,
 * exactement comme la caméra de `scene.js` recule pour contenir le meuble.
 * Les deux vues réagissent donc de la même façon à un changement de taille,
 * et les textes de cotation gardent une taille stable à l'écran — ce qui ne
 * serait pas le cas d'un `viewBox` qui suivrait l'objet.
 *
 * CE QUI SE VOIT N'EST PAS TOUJOURS LA COULEUR
 *
 * `ACIERS.noir` vaut #1E2124 et le fond de la scène #151719 : leur rapport
 * est de 1,1 contre 1. Un aplat de cette couleur sur ce fond est INVISIBLE.
 * Le dessin ne peut donc pas compter sur le remplissage seul.
 *
 * Chaque pièce porte donc un trait, et la garantie est écrite comme un
 * contrôle dans `outils/contraste.mjs` : pour chacune des six finitions,
 * AU MOINS l'un des deux — le remplissage ou le trait — tient 3:1 contre le
 * fond. Le noir se lit par son trait, le blanc cassé par son aplat.
 * ============================================================================
 */

import { COTES, HAUT_FLANC, LARG_TABLETTE, ACIERS, TABLETTES, FOND } from './cotes.js';


/* ── LE TRAIT NE SE POSE QUE LÀ OÙ IL EST NÉCESSAIRE ─────────────────────
 *
 * La première version traitait toutes les pièces : un trait de 1 px sur
 * chaque rectangle, pour que `ACIERS.noir` — 1,11:1 sur le fond — cesse
 * d'être invisible. Ça marchait pour le noir, ET ÇA CASSAIT LES CINQ AUTRES
 * FINITIONS.
 *
 * Mesuré le 30 novembre, à 1440 px : la cloison la plus fine rend 1,94 px à
 * l'écran. Un trait de 1 px centré sur chaque arête en recouvre 1,00. Il
 * restait 0,94 px de remplissage — autrement dit, choisir « Rouge de
 * repérage » ne changeait presque rien à l'écran. Sur téléphone la cloison
 * fait 1,2 px et il ne restait rien du tout.
 *
 * C'est le motif que la méthode nomme : une correction se vérifie sur le cas
 * qu'elle corrige ET sur le cas qu'elle fait apparaître. Le cas d'origine —
 * le noir — passait ; c'est le cas neuf qui cassait.
 *
 * La règle est donc mesurée, pièce par pièce : si le remplissage tient tout
 * seul le 3:1 des composants d'interface contre le fond de la scène, il
 * porte à la fois la forme et la couleur, et AUCUN trait n'est posé. Sinon
 * — et seul `ACIERS.noir` est dans ce cas — le trait vient le sauver.
 *
 * `outils/contraste.mjs` fait le même calcul de son côté, avec sa propre
 * implémentation de la formule WCAG, et refuse si les deux verdicts ne
 * concordent pas. Deux calculs indépendants qui doivent s'accorder valent
 * mieux qu'un seul partagé : celui-ci ne peut pas se tromper en silence.
 */

const SEUIL_COMPOSANT = 3;   /* WCAG 2.1, 1.4.11 — composants et graphiques */

const canal = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const luminance = (n) =>
  0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);

export function rapportSurFond(couleur) {
  const a = luminance(couleur), b = luminance(FOND);
  const [x, y] = a > b ? [a, b] : [b, a];
  return (x + 0.05) / (y + 0.05);
}

/** Cette finition a-t-elle besoin d'un trait pour se voir sur la scène ? */
export function traitNecessaire(couleur) {
  return rapportSurFond(couleur) < SEUIL_COMPOSANT;
}

/* ── le cadre, en unités de dessin ───────────────────────────────────────
   Mille unités de large. Le rapport 1000 sur 1040 est celui qu'il faut pour
   contenir la plus grande étagère — 5 par 6, soit 2 006 sur 2 157 mm — plus
   la place des deux lignes de cote. */

export const CADRE = { l: 1000, h: 1040 };

const MARGE  = 24;
const COTE_D = 150;   /* réserve à droite : la cote de hauteur    */
const COTE_B = 110;   /* réserve en bas   : la cote de largeur    */

const AIRE = {
  x: MARGE, y: MARGE,
  l: CADRE.l - COTE_D - MARGE,
  h: CADRE.h - COTE_B - MARGE
};

const TEXTE = 30;     /* corps des cotes, en unités de cadre      */
const TIRET = 14;     /* longueur des traits d'extrémité          */


/* ── les cotes du modèle, en millimètres ─────────────────────────────────
   Reprises de `COTES`, qui est en mètres. Aucun nombre n'est écrit ici. */

const mm = (m) => m * 1000;
const L  = mm(COTES.largeur);    /* 400 */
const H  = mm(COTES.hauteur);    /* 360 */
const E  = mm(COTES.tole);       /*   6 */
const TAB = mm(COTES.tablette);  /*  18 */
/* Dérivées dans `cotes.js`, pas ici : une seule soustraction pour la
   scène et pour l'élévation. */
const HF = mm(HAUT_FLANC);       /* 354 — le flanc, moins la base */
const LT = mm(LARG_TABLETTE);    /* 388 — la tablette, en retrait */


/* ── le format des nombres ───────────────────────────────────────────────
 *
 * PAS DE `toLocaleString('fr-FR')` ICI, ET C'EST MESURÉ.
 *
 * L'ICU moderne rend le séparateur de milliers français comme ESPACE FINE
 * INSÉCABLE, U+202F. `POLICES.md` établit, cmap en main, que Space Mono ne
 * possède pas ce caractère — et Space Mono est la famille de `--f-mesure`,
 * donc celle de ces libellés.
 *
 * `(1200).toLocaleString('fr-FR')` poserait donc un caractère absent de la
 * police au milieu de chaque dimension affichée. On compose avec U+00A0, que
 * les trois faces possèdent, et `outils/verifier.mjs` refuse la page si un
 * U+202F réapparaît dans un texte composé en --f-titre ou en --f-mesure.
 */
const NBSP = String.fromCharCode(160);

export function millimetres(n) {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  return s.slice(0, s.length - 3) + NBSP + s.slice(s.length - 3);
}


/* ── la géométrie de l'élévation ─────────────────────────────────────────
 *
 * Reprise de `module.js`, fonction `poser`, et rien d'autre. Un module y est
 * posé ainsi, en mètres, pour la colonne c et la rangée r :
 *
 *     X = (c moins (colonnes moins 1)/2) fois largeur
 *     Y = r fois hauteur moins (rangées fois hauteur)/2 plus tôle/2
 *
 * et les quatre pièces autour de ce point. Vues de face :
 *
 *     base      x de X-L/2 à X+L/2            y de Y-e/2 à Y+e/2
 *     flancG    x de X-L/2-e/2 à X-L/2+e/2    y de Y à Y+HF
 *     flancD    x de X+L/2-e/2 à X+L/2+e/2    y de Y à Y+HF
 *     tablette  x de X-LT/2 à X+LT/2          y de Y+e/2 à Y+e/2+TAB
 *
 * DEUX SIMPLIFICATIONS DE DESSIN, ET ELLES NE CHANGENT PAS L'OBJET.
 *
 * Le flanc droit d'une colonne et le flanc gauche de la suivante occupent
 * EXACTEMENT le même rectangle : la cloison est partagée, comme dans un
 * meuble modulaire réel. On dessine donc `colonnes + 1` cloisons par rangée
 * au lieu de deux fois `colonnes`, dont la moitié superposées.
 *
 * Les bases d'une même rangée se touchent bord à bord. Elles forment un seul
 * rectangle continu, dessiné en une fois.
 */

export function bornes(cfg) {
  return {
    gauche: -(cfg.colonnes * L + E) / 2,
    droite:  (cfg.colonnes * L + E) / 2,
    bas:    -(cfg.rangees * H) / 2,
    haut:   (cfg.rangees - 1) * H - (cfg.rangees * H) / 2 + E / 2 + HF
  };
}

/* Les dimensions ANNONCÉES au client — `module.js`, fonction `dimensions()`.
   Elles diffèrent de l'encombrement dessiné de 6 mm en largeur et de 3 en
   hauteur, parce que les cloisons chevauchent l'arête des cases et que le
   flanc du haut s'arrête à l'épaisseur de la base près. C'est la licence de
   représentation déjà déclarée dans GEOMETRIE.md, à 0,5 % près ; les lignes
   de cote portent le nombre annoncé, pas l'encombrement du dessin. */
function nominal(cfg) {
  return { l: cfg.colonnes * L, h: cfg.rangees * H };
}


/* ── le dessin ───────────────────────────────────────────────────────────*/

const hex = (n) => '#' + n.toString(16).padStart(6, '0').toUpperCase();

/* Deux décimales : au-delà on gonfle le fichier sans que personne ne voie la
   différence — un centième d'unité de cadre vaut trois millièmes de pixel. */
const u = (x) => String(Math.round(x * 100) / 100);

function rect(x, y, l, h, classe) {
  return '<rect class="' + classe + '" x="' + u(x) + '" y="' + u(y)
    + '" width="' + u(Math.max(l, 0.01)) + '" height="' + u(Math.max(h, 0.01)) + '"/>';
}

/**
 * Rend l'élévation complète. Rend une CHAÎNE, et pas des nœuds : c'est ce
 * qui permet au même code de servir dans le navigateur et dans l'outil Node
 * qui écrit la configuration par défaut dans `index.html`.
 */
export function dessiner(cfg) {
  const b = bornes(cfg);
  const nom = nominal(cfg);

  const objL = b.droite - b.gauche;
  const objH = b.haut - b.bas;

  const echelle = Math.min(AIRE.l / objL, AIRE.h / objH);
  const ox = AIRE.x + (AIRE.l - objL * echelle) / 2;
  const oy = AIRE.y + (AIRE.h - objH * echelle) / 2;

  /* modèle (mm, y vers le haut) vers cadre (unités, y vers le bas) */
  const fx = (x) => ox + (x - b.gauche) * echelle;
  const fy = (y) => oy + (b.haut - y) * echelle;
  const fe = (v) => v * echelle;

  const acier = ACIERS[cfg.acier] || ACIERS.noir;
  const bois  = TABLETTES[cfg.tablette] || TABLETTES.chene;

  const p = [];

  for (let r = 0; r < cfg.rangees; r++) {
    const Y = r * H - (cfg.rangees * H) / 2 + E / 2;

    /* la base de la rangée, d'un bout à l'autre */
    p.push(rect(fx(-cfg.colonnes * L / 2), fy(Y + E / 2),
                fe(cfg.colonnes * L), fe(E), 'd-acier'));

    /* les cloisons : colonnes plus une, partagées */
    for (let k = 0; k <= cfg.colonnes; k++) {
      const x = k * L - (cfg.colonnes * L) / 2;
      p.push(rect(fx(x - E / 2), fy(Y + HF), fe(E), fe(HF), 'd-acier'));
    }

    /* les tablettes, une par case, en retrait d'une épaisseur de chaque côté */
    for (let c = 0; c < cfg.colonnes; c++) {
      const X = (c - (cfg.colonnes - 1) / 2) * L;
      p.push(rect(fx(X - LT / 2), fy(Y + E / 2 + TAB), fe(LT), fe(TAB), 'd-bois'));
    }
  }

  /* ── les deux lignes de cote ───────────────────────────────────────── */

  const yCote = oy + objH * echelle + 44;
  const xg = fx(-nom.l / 2), xd = fx(nom.l / 2);

  const xCote = ox + objL * echelle + 48;
  const yc = oy + objH * echelle / 2;
  const yh = yc - fe(nom.h) / 2, yb = yc + fe(nom.h) / 2;

  const cotes = [
    '<g class="d-cote" font-size="' + TEXTE + '">',
    '<path d="M' + u(xg) + ' ' + u(yCote) + 'H' + u(xd)
      + 'M' + u(xg) + ' ' + u(yCote - TIRET / 2) + 'v' + TIRET
      + 'M' + u(xd) + ' ' + u(yCote - TIRET / 2) + 'v' + TIRET + '"/>',
    '<text x="' + u((xg + xd) / 2) + '" y="' + u(yCote - 16) + '" text-anchor="middle">'
      + millimetres(nom.l) + '</text>',
    '<path d="M' + u(xCote) + ' ' + u(yh) + 'V' + u(yb)
      + 'M' + u(xCote - TIRET / 2) + ' ' + u(yh) + 'h' + TIRET
      + 'M' + u(xCote - TIRET / 2) + ' ' + u(yb) + 'h' + TIRET + '"/>',
    '<text x="' + u(xCote + 16) + '" y="' + u(yc) + '" dominant-baseline="middle">'
      + millimetres(nom.h) + '</text>',
    '</g>'
  ].join('');

  /* Le titre est ce qu'une synthèse vocale annonce. Le récapitulatif en
     texte porte toute l'information chiffrée ; ce titre dit la FORME, que le
     récapitulatif ne dit pas. */
  const titre = 'Élévation cotée : ' + cfg.colonnes
    + (cfg.colonnes > 1 ? ' colonnes' : ' colonne') + ' sur ' + cfg.rangees
    + ' rangées, acier ' + acier.nom.toLowerCase()
    + ', tablettes ' + bois.nom.toLowerCase() + '.';

  return {
    titre,
    /* Les deux finitions sont posées en style parce qu'elles ne viennent pas
       de `tokens.css` : elles viennent des matériaux de `cotes.js`, pour que
       le dessin et la scène ne puissent pas afficher deux couleurs
       différentes du même acier.

       `stroke:none` est écrit ici, et non dans la feuille de style, parce
       que c'est une décision qui dépend de la COULEUR CHOISIE — donc de
       l'état, pas du thème. La feuille pose le trait par défaut ; ce style
       le retire pour les finitions qui se voient toutes seules. */
    style: '.d-acier{fill:' + hex(acier.couleur)
      + (traitNecessaire(acier.couleur) ? '' : ';stroke:none')
      + '}.d-bois{fill:' + hex(bois.couleur)
      + (traitNecessaire(bois.couleur) ? '' : ';stroke:none') + '}',
    corps: p.join('') + cotes
  };
}

/**
 * L'intérieur du SVG. Une seule fonction pour les deux emplois : l'outil
 * Node qui écrit la configuration par défaut dans `index.html`, et
 * l'interface qui remplace ce contenu à chaque changement d'état. Deux
 * générateurs auraient divergé, et `verifier.mjs` les compare justement l'un
 * à l'autre.
 */
export function interieur(cfg) {
  const d = dessiner(cfg);
  return '<title>' + d.titre + '</title><style>' + d.style + '</style>' + d.corps;
}

/** Le SVG complet, prêt à écrire. */
export function svg(cfg) {
  return '<svg class="dessin" viewBox="0 0 ' + CADRE.l + ' ' + CADRE.h + '"'
    + ' role="img" xmlns="http://www.w3.org/2000/svg">'
    + interieur(cfg)
    + '</svg>';
}
