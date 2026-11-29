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

console.log('');
console.log(dur === 0
  ? '  OK — tous les seuils tiennent et tous les chiffres écrits se reproduisent.'
  : `  ÉCHEC — ${dur} point(s) à reprendre.`);
console.log('');
process.exit(dur === 0 ? 0 : 1);
