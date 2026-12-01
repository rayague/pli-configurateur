/**
 * ============================================================================
 * PLI — LES CONTRASTES DES JETONS
 *
 *   node outils/contraste.mjs
 *
 * Sort en erreur si un seuil ne tient pas, si un rapport écrit dans
 * `tokens.css` ne se reproduit pas, ou si un chiffre y est écrit que
 * personne ne réclame.
 *
 * ----------------------------------------------------------------------------
 * CE PROJET A DEUX SURFACES, ET C'EST TOUTE LA DIFFICULTÉ
 *
 * L'interface est claire (`--papier`), la scène est sombre (`--atelier`).
 * Une couleur juste sur l'une peut être illisible sur l'autre, et c'est
 * précisément le cas de trois couleurs du brief : `--acier`, `--chene` et
 * `--pli` tiennent sur la scène et échouent sur l'interface.
 *
 * Un outil qui ne connaîtrait qu'un seul fond — comme celui du site du
 * studio, qui n'en a qu'un — déclarerait « tout tient » en ne regardant que
 * la moitié du projet.
 *
 * ----------------------------------------------------------------------------
 * POURQUOI LE CHIFFRE ORPHELIN EST UN ÉCHEC DUR
 *
 * Le README de ce projet annonçait 149 Ko quand le build en rendait 152,9.
 * Un chiffre écrit sans autorité qui le recalcule finit recopié comme un
 * fait. Ici, TOUT rapport de la forme « N,NN:1 » présent dans `tokens.css`
 * doit correspondre à une paire réellement calculable. Sinon il est orphelin,
 * et l'outil échoue.
 * ============================================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ACIERS, TABLETTES, FOND } from '../src/cotes.js';
import { traitNecessaire } from '../src/dessin.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const CHEMIN = path.join(ICI, '..', 'src', 'styles', 'tokens.css');

let SOURCE;
try { SOURCE = fs.readFileSync(CHEMIN, 'utf8'); }
catch (e) {
  console.error(`tokens.css illisible : ${CHEMIN}`);
  console.error(`  ${e.message}`);
  process.exit(1);
}

const jetons = {};
for (const m of SOURCE.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)) jetons[m[1]] = m[2];

if (Object.keys(jetons).length === 0) {
  console.error(`Aucun jeton de couleur dans ${CHEMIN}.`);
  console.error('  Attendu des déclarations de la forme « --nom: #RRGGBB; ».');
  process.exit(1);
}

const canal = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal(n >> 16 & 255) + 0.7152 * canal(n >> 8 & 255) + 0.0722 * canal(n & 255);
};
const rapport = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const fr = (x) => x.toFixed(2).replace('.', ',');

/* Chaque panne dit laquelle elle est. Un jeton manquant ne se confond pas
   avec une palette vide, et aucun des deux avec un fichier illisible. */
function couleur(nom, role) {
  if (!(nom in jetons)) {
    console.error(`--${nom} est attendu (${role}) et ne figure pas dans tokens.css.`);
    console.error(`  Jetons présents : ${Object.keys(jetons).join(', ')}`);
    process.exit(1);
  }
  return jetons[nom];
}

/* --- 1. Les paires qui doivent tenir un seuil --------------------------- */
/* 4,5 pour le texte courant. 3 pour le grand texte et pour les composants
   d'interface — bordures, remplissages, anneaux de focus (WCAG 1.4.11). */

const PAIRES = [
  ['encre',              'papier',  4.5, 'texte de l’interface'],
  ['encre-douce',        'papier',  4.5, 'texte secondaire de l’interface'],
  ['pli-encre',          'papier',  4.5, 'libellé rouge sur l’interface'],
  ['encre-claire',       'atelier', 4.5, 'texte sur la scène'],
  ['encre-claire-douce', 'atelier', 4.5, 'texte secondaire sur la scène'],
  ['chene',              'atelier', 4.5, 'accent sur la scène'],
  ['sur-chene',          'chene',   4.5, 'libellé sur une surface chêne'],
  ['pli',                'papier',  3.0, 'marque de sélection — composant, pas texte'],
  ['pli',                'atelier', 3.0, 'marque de sélection sur la scène'],
  ['sur-pli',            'pli',     3.0, 'libellé d’un bouton rouge — grand texte seulement'],
  ['trait',              'papier',  null, 'filet décoratif — aucun seuil'],
  ['trait-sombre',       'atelier', null, 'filet décoratif — aucun seuil']
];

/* --- 2. Ce qui est mesuré POUR ÊTRE INTERDIT ----------------------------- */
/* Les trois rôles du brief qui ne tiennent pas sur l'interface claire. Le
   rapport est imprimé parce que c'est lui qui justifie la dérivation : sans
   le chiffre, « n'emploie pas --acier comme texte secondaire » est un avis. */

const INTERDITS = [
  ['acier', 'papier', 'le brief l’annonce « texte secondaire » — il ne peut pas l’être sur fond clair'],
  ['chene', 'papier', 'il « sert aussi d’accent » — mais pas sur l’interface'],
  ['pli',   'papier', 'rouge en TEXTE sur fond clair — employer --pli-encre']
];

let dur = 0;

console.log('');
console.log('  PLI — CONTRASTES DES JETONS  ·  WCAG 2.1, sRGB');
console.log('  ' + '─'.repeat(70));
console.log('');
console.log('    couleur              sur             rapport   seuil   verdict');
for (const [t, f, seuil, role] of PAIRES) {
  const r = rapport(couleur(t, role), couleur(f, role));
  const tient = seuil === null ? true : r >= seuil;
  if (!tient) dur += 1;
  console.log('    ' + ('--' + t).padEnd(21) + ('--' + f).padEnd(14)
    + (fr(r) + ':1').padStart(9) + '   '
    + (seuil === null ? '  —  ' : String(seuil).padStart(5)) + '   '
    + (seuil === null ? 'décoratif' : tient ? 'tient' : 'ÉCHOUE'));
}

console.log('');
console.log('  MESURÉ POUR ÊTRE INTERDIT');
for (const [t, f, pourquoi] of INTERDITS) {
  const r = rapport(couleur(t, 'interdit'), couleur(f, 'interdit'));
  console.log('    ' + ('--' + t).padEnd(21) + ('--' + f).padEnd(14)
    + (fr(r) + ':1').padStart(9) + '   ' + pourquoi);
}

/* --- 3. Tout chiffre écrit dans tokens.css est-il calculable ? ----------- */
/* On calcule TOUTES les paires possibles entre jetons, et on exige que
   chaque « N,NN:1 » écrit dans le fichier corresponde à l'une d'elles. Un
   rapport qui ne correspond à rien est soit périmé, soit inventé. */

const calculables = new Set();
const noms = Object.keys(jetons);
for (const a of noms) for (const b of noms) if (a !== b) calculables.add(fr(rapport(jetons[a], jetons[b])));

const ecrits = [...SOURCE.matchAll(/([0-9]+,[0-9]{2}):1/g)].map((m) => m[1]);
const orphelins = [...new Set(ecrits.filter((v) => !calculables.has(v)))];

console.log('');
console.log('  ' + '─'.repeat(70));
console.log('  LES CHIFFRES ÉCRITS DANS tokens.css');
console.log('');
console.log(`    ${ecrits.length} rapport(s) écrit(s), ${new Set(ecrits).size} valeur(s) distincte(s)`);
if (orphelins.length) {
  console.log('    ORPHELINS — écrits dans le fichier, calculables par aucune paire :');
  for (const o of orphelins) console.log(`      ${o}:1`);
  console.log('    Soit la couleur a bougé sans le commentaire, soit le chiffre est faux.');
  dur += orphelins.length;
} else {
  console.log('    aucun orphelin : chaque chiffre écrit correspond à une paire réelle.');
}

/* --- 4. le jeton dit d'où il vient. Est-ce vrai ? ------------------------ */
/* `tokens.css` annonce en commentaire que trois de ses couleurs sont reprises
   du code. C'était une promesse sans autorité : personne ne la vérifiait, et
   une couleur de matériau pouvait bouger sans que le jeton suive. On compare
   maintenant. */

console.log('');
console.log('  ' + '─'.repeat(70));
console.log('  LES JETONS CONTRE LE CODE QU ILS CITENT');
console.log('');

const hx = (n) => '#' + n.toString(16).padStart(6, '0').toUpperCase();


const REPRIS = [
  ['acier',   hx(TABLETTES.acier.couleur), 'TABLETTES.acier.couleur · cotes.js'],
  ['chene',   hx(TABLETTES.chene.couleur), 'TABLETTES.chene.couleur · cotes.js'],
  ['pli',     hx(ACIERS.rouge.couleur),    'ACIERS.rouge.couleur · cotes.js'],
  ['atelier', hx(FOND), 'FOND · cotes.js']
];

for (const [jeton, attendu, source] of REPRIS) {
  if (!attendu) {
    console.log(`    --${jeton.padEnd(10)} la source ${source} est introuvable`);
    dur += 1; continue;
  }
  const a = couleur(jeton, 'repris du code');
  const ok = a.toUpperCase() === attendu;
  if (!ok) dur += 1;
  console.log('    ' + ('--' + jeton).padEnd(14) + a + '   ' + (ok ? '=' : 'DIVERGE de')
    + '   ' + attendu + '   ' + source);
}

/* --- 5. les six finitions se voient-elles sur la scène ? ----------------- */
/* L'ÉLÉVATION SVG NE PEUT PAS COMPTER SUR LE REMPLISSAGE SEUL.
   `ACIERS.noir` sur `--atelier` vaut 1,10:1 : un aplat invisible. Le dessin
   pose donc un trait sur chaque pièce. La garantie n'est pas « le noir a un
   trait » — c'est que pour CHACUNE des six finitions, au moins l'un des deux,
   remplissage ou trait, tient le 3:1 des composants d'interface. */

console.log('');
console.log('  ' + '─'.repeat(70));
console.log('  LES SIX FINITIONS SUR LA SCÈNE — remplissage OU trait');
console.log('');

/* La couleur du fond telle que le JETON la déclare — distincte de `FOND`,
   qui est celle que le CODE emploie. La section précédente vient de
   vérifier qu'elles sont égales ; les confondre ici ferait disparaitre ce
   contrôle-là sans que personne ne s'en aperçoive. */
const FONDH = couleur('atelier', 'fond de la scène');
const TRAIT_DESSIN = couleur('acier', 'trait du dessin technique');
const rTrait = rapport(TRAIT_DESSIN, FONDH);

/* DEUX CALCULS INDÉPENDANTS QUI DOIVENT S'ACCORDER.
   `src/dessin.js` décide tout seul, au moment de dessiner, s'il pose un
   trait sur une pièce. Cet outil refait le calcul avec SA propre
   implémentation de la formule WCAG et compare les deux verdicts. Un calcul
   partagé ne peut pas se contredire — et donc ne peut pas se signaler
   lui-même quand il est faux. */

let desaccords = 0;

for (const [famille, table] of [['acier', ACIERS], ['tablette', TABLETTES]]) {
  for (const [cle, m] of Object.entries(table)) {
    const f = hx(m.couleur);
    const rf = rapport(f, FONDH);
    const vu = Math.max(rf, rTrait) >= 3;
    if (!vu) dur += 1;

    const ici = rf < 3;                        /* ce que CET outil conclut   */
    const laBas = traitNecessaire(m.couleur);  /* ce que le dessin applique  */
    if (ici !== laBas) { desaccords += 1; dur += 1; }

    console.log('    ' + (famille + ' ' + cle).padEnd(21) + f.padEnd(10)
      + ('aplat ' + fr(rf) + ':1').padStart(16)
      + '   ' + (laBas ? 'trait posé, ' + fr(rTrait) + ':1' : 'sans trait   ').padEnd(20)
      + (vu ? (rf >= 3 ? 'vu par l’aplat' : 'vu par le trait') : 'INVISIBLE')
      + (ici === laBas ? '' : '   DÉSACCORD avec dessin.js'));
  }
}

console.log('');
console.log(desaccords === 0
  ? '    Les deux calculs — celui de dessin.js et celui-ci — concordent sur les six.'
  : `    ${desaccords} désaccord(s) entre le trait posé et le trait nécessaire.`);

/* --- 6. aucune couleur en dur dans la feuille de style ------------------- */
/* `tokens.css` pose la règle : aucune valeur hexadécimale ailleurs. Elle
   était écrite et pas tenue — c'est-à-dire un souhait. */

console.log('');
console.log('  ' + '─'.repeat(70));
console.log('  LES COULEURS EN DUR DANS page.css');
console.log('');

const PAGE = path.join(ICI, '..', 'src', 'styles', 'page.css');
if (!fs.existsSync(PAGE)) {
  console.log('    page.css est absent.');
  dur += 1;
} else {
  const feuille = fs.readFileSync(PAGE, 'utf8');
  /* On retire les commentaires avant de chercher : un rapport cité dans une
     explication n'est pas une couleur posée. */
  const sansCommentaires = feuille.replace(/\/\*[\s\S]*?\*\//g, '');
  const enDur = [...new Set([...sansCommentaires.matchAll(/#[0-9A-Fa-f]{3,8}\b/g)].map((m) => m[0]))];
  if (enDur.length) {
    console.log('    ' + enDur.length + ' valeur(s) : ' + enDur.join(', '));
    console.log('    Toute couleur passe par un jeton. Les deux seules exceptions sont');
    console.log('    les finitions du dessin, qui viennent de cotes.js et sont posées');
    console.log('    par src/dessin.js, pas par la feuille de style.');
    dur += enDur.length;
  } else {
    console.log('    aucune : toutes les couleurs de la page passent par un jeton.');
  }
}

console.log('');
console.log(dur === 0
  ? '  OK — tous les seuils tiennent et tous les chiffres écrits se reproduisent.'
  : `  ÉCHEC — ${dur} point(s) à reprendre.`);
console.log('');
process.exit(dur === 0 ? 0 : 1);
