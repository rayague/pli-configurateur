/**
 * ============================================================================
 * PLI — VÉRIFICATION DE `signature.js` AVANT EMPLOI
 *
 *   node outils/signature.mjs            vérifie
 *   node outils/signature.mjs --copier   copie la référence dans src/
 *
 * Sort en erreur si la copie du projet n'est pas la référence du carnet,
 * octet pour octet.
 *
 * ----------------------------------------------------------------------------
 * POURQUOI CE CONTRÔLE EXISTE
 *
 * Le 29 novembre 2026, une copie de `signature.js` de 19 410 octets traînait
 * dans le dépôt du studio à côté d'une référence de 22 002. Ce n'était pas
 * une version « allégée » : c'était une version ANTÉRIEURE, à qui il manquait
 * la ligne permettant de reprendre un rideau peint en CSS critique. Une
 * empreinte nue disait « diverge » ; elle ne disait pas « c'est l'ancienne ».
 *
 * Depuis v1.1 le fichier porte sa version dans son en-tête. Ce contrôle la
 * lit et la rapporte, parce que la question utile n'est pas « est-ce la
 * même ? » mais « laquelle est-ce ? ».
 *
 * La référence est celle du CARNET, qui est un dépôt distinct de celui du
 * studio et qui porte les originaux. Une divergence n'est jamais binaire
 * avant de l'avoir consulté.
 * ============================================================================
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PROJET = path.join(ICI, '..');
const STUDIO = path.join(PROJET, '..', '..', '..');

const REFERENCE = process.env.SIGNATURE_REF
  || path.join(STUDIO, 'carnet', 'signature', 'signature.js');
const COPIE = path.join(PROJET, 'src', 'signature.js');
const COPIER = process.argv.includes('--copier');

const sha = (d) => createHash('sha256').update(d).digest('hex');

function version(texte) {
  const m = texte.match(/^\s*\*\s*VERSION\s+(\d+\.\d+)/m);
  return m ? 'v' + m[1] : 'une version antérieure à 1.1, qui n' + String.fromCharCode(39) + 'en déclare aucune';
}

console.log('');
console.log('  PLI — signature.js');
console.log('  ' + '─'.repeat(66));

if (!existsSync(REFERENCE)) {
  console.error(`  Référence introuvable : ${REFERENCE}`);
  console.error('  Le carnet est un dépôt distinct. S\'il n\'est pas monté ici, ce');
  console.error('  contrôle ne peut pas s\'exécuter — et il ne doit pas prétendre');
  console.error('  le contraire en validant la copie contre elle-même.');
  console.error('  `SIGNATURE_REF=<chemin>` désigne une autre référence.');
  process.exit(1);
}

const ref = readFileSync(REFERENCE);
const refV = version(ref.toString('utf8'));
console.log(`  référence   ${REFERENCE}`);
console.log(`              ${refV} · ${ref.length.toLocaleString('fr-FR')} octets · ${sha(ref).slice(0, 16)}`);
console.log('');

if (!existsSync(COPIE)) {
  /* L'absence n'est pas une divergence, et la confondre enverrait chercher
     une édition qui n'a jamais eu lieu. PLI n'en est pas encore là : la
     signature arrive en session C, en dernier. */
  if (COPIER) {
    writeFileSync(COPIE, ref);
    console.log(`  COPIÉE    src/signature.js  ←  ${refV}`);
    console.log('');
    process.exit(0);
  }
  console.log('  ABSENTE   src/signature.js n\'existe pas encore.');
  console.log('            Ce n\'est pas une divergence : la signature est le dernier');
  console.log('            élément branché, en session C. « --copier » la pose.');
  console.log('');
  process.exit(1);
}

const copie = readFileSync(COPIE);
const copieV = version(copie.toString('utf8'));

if (sha(copie) === sha(ref)) {
  console.log(`  ok        src/signature.js  ${copieV}, octet pour octet.`);
  console.log('');
  process.exit(0);
}

if (COPIER) {
  writeFileSync(COPIE, ref);
  console.log(`  RECOPIÉE  src/signature.js  ${copieV} → ${refV}`);
  console.log('');
  process.exit(0);
}

console.log('  DIVERGE   src/signature.js');
if (copieV !== refV) {
  console.log(`            porte ${copieV} ; la référence est ${refV}`);
  console.log('            → ce n\'est pas une copie « modifiée », c\'est une AUTRE version.');
} else {
  console.log(`            même version ${copieV}, mais ${copie.length.toLocaleString('fr-FR')} octets`
    + ` contre ${ref.length.toLocaleString('fr-FR')}`);
  console.log('            → quelqu\'un a édité la copie au lieu de la référence.');
}
console.log('');
process.exit(1);
