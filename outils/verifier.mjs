/**
 * ============================================================================
 * PLI — LE CONTRÔLE DE LIVRAISON
 *
 *   npm run build && node outils/verifier.mjs
 *
 * Sort en erreur si un contrôle échoue.
 *
 * ----------------------------------------------------------------------------
 * CE QU'IL CONTRÔLE AUJOURD'HUI, ET CE QUI ATTEND
 *
 * Ce projet est en cours : l'interface arrive en session B. Un contrôle qui
 * passerait en vert sur des cases qu'il ne sait pas encore mesurer serait le
 * décor que la méthode interdit. Il DÉCLARE donc ce qui attend, et ces
 * lignes-là ne comptent ni comme réussite ni comme échec.
 *
 * Les contrôles qui ont un objet dès maintenant :
 *
 *   1. LE POIDS DU BUILD — c'est la dérive qui a motivé l'écriture de cet
 *      outil. Le README annonçait 149 Ko quand le build en rendait 152,9.
 *      Un chiffre écrit sans autorité qui le recalcule finit recopié comme
 *      un fait.
 *
 *   2. LES CHIFFRES ÉCRITS DANS LE README — chaque poids annoncé en kilo-
 *      octets y est recalculé contre le build réel.
 *
 *   3. LES OCTETS DE CONTRÔLE dans les sources. Un `\b` écrit par une chaîne
 *      shell devient l'octet 0x08, invisible à la lecture, et survit
 *      indéfiniment parce que le fichier a l'air normal.
 *
 *   4. LES POLICES — poids livré contre le budget de la méthode.
 * ============================================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PROJET = path.join(ICI, '..');
const DIST = path.join(PROJET, 'dist');

const BUDGET_TOTAL_KO = 400;
const BUDGET_POLICES_KO = 60;
const TOLERANCE_KO = 0.5;   /* un arrondi au dixième ne vaut pas un échec */

let echecs = 0, attentes = 0;
const dire = (ok, texte) => { if (!ok) echecs++; console.log('  ' + (ok ? 'ok     ' : 'ÉCHEC  ') + texte); };
const attend = (texte) => { attentes++; console.log('  attend ' + texte); };

const ko = (o) => o / 1024;
const fr = (x) => x.toFixed(1).replace('.', ',');

function fichiers(dossier) {
  const sortie = [];
  const marcher = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) marcher(p); else sortie.push(p);
    }
  };
  marcher(dossier);
  return sortie;
}

console.log('');
console.log('  PLI — CONTRÔLE DE LIVRAISON');
console.log('  ' + '='.repeat(68));

/* --- 1. le poids du build ------------------------------------------------ */
console.log('');
console.log('  1 · LE POIDS');
if (!fs.existsSync(DIST)) {
  dire(false, 'dist/ est absent — lancer `npm run build` avant ce contrôle.');
} else {
  const tous = fichiers(DIST);
  /* Ce qu'un visiteur télécharge réellement : les octets transférés, donc
     gzip pour ce qui se comprime, et la taille brute pour ce qui l'est déjà
     (woff2, images). Additionner des tailles brutes gonflerait le chiffre
     et donnerait une fausse alerte. */
  const DEJA_COMPRIME = new Set(['.woff2', '.woff', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gz']);
  let transfere = 0;
  const detail = [];
  for (const f of tous) {
    const d = fs.readFileSync(f);
    const ext = path.extname(f).toLowerCase();
    const t = DEJA_COMPRIME.has(ext) ? d.length : zlib.gzipSync(d, { level: 9 }).length;
    transfere += t;
    detail.push([path.relative(DIST, f), d.length, t]);
  }
  detail.sort((a, b) => b[2] - a[2]);
  for (const [n, brut, t] of detail.slice(0, 6)) {
    console.log(`         ${n.padEnd(34)} ${String(brut).padStart(8)} o brut   ${String(t).padStart(8)} o transférés`);
  }
  if (detail.length > 6) console.log(`         … et ${detail.length - 6} autre(s) fichier(s)`);
  dire(ko(transfere) <= BUDGET_TOTAL_KO,
    `poids total transféré ${fr(ko(transfere))} Ko (budget ${BUDGET_TOTAL_KO} Ko)`);

  /* --- 2. les chiffres du README ---------------------------------------- */
  console.log('');
  console.log('  2 · LES CHIFFRES ÉCRITS DANS LE README');
  const chemin = path.join(PROJET, 'README.md');
  if (!fs.existsSync(chemin)) {
    attend('README.md absent — rien à recalculer.');
  } else {
    const readme = fs.readFileSync(chemin, 'utf8');
    /* On ne cherche que les poids annoncés en Ko. Un nombre sans unité n'est
       pas un poids, et le prendre pour tel produirait de fausses alertes —
       une cause d'emprunt de plus. */
    const annonces = [...readme.matchAll(/\*\*([0-9]+(?:[.,][0-9]+)?)\s*Ko\*\*/g)]
      .map((m) => Number(m[1].replace(',', '.')));
    if (annonces.length === 0) {
      attend('aucun poids en Ko annoncé en gras dans le README.');
    } else {
      for (const a of annonces) {
        const ecart = Math.abs(a - ko(transfere));
        dire(ecart <= TOLERANCE_KO,
          `README annonce ${fr(a)} Ko · build ${fr(ko(transfere))} Ko · écart ${fr(ecart)} Ko`
          + (ecart > TOLERANCE_KO ? '  → le chiffre a dérivé depuis son commit' : ''));
      }
    }
  }
}

/* --- 3. les octets de contrôle ------------------------------------------ */
console.log('');
console.log('  3 · LES OCTETS DE CONTRÔLE DANS LES SOURCES');
const SOURCES = ['src', 'outils'].map((d) => path.join(PROJET, d)).filter(fs.existsSync);
const sales = [];
let lus = 0;
for (const d of SOURCES) {
  for (const f of fichiers(d)) {
    if (!/\.(js|mjs|css|html|json|md)$/.test(f)) continue;
    lus++;
    const texte = fs.readFileSync(f, 'utf8');
    for (let i = 0; i < texte.length; i++) {
      const c = texte.charCodeAt(i);
      if (c < 32 && c !== 10 && c !== 9 && c !== 13) {
        sales.push(`${path.relative(PROJET, f)} : 0x${c.toString(16).padStart(2, '0')}`);
        break;
      }
    }
  }
}
dire(sales.length === 0,
  `${lus} fichier(s) lus, ${sales.length} porteur(s) d'octet de contrôle`
  + (sales.length ? ' — ' + sales.join(', ') : ''));

/* --- 4. les polices ----------------------------------------------------- */
console.log('');
console.log('  4 · LES POLICES');
const POLICES = path.join(PROJET, 'public', 'polices');
if (!fs.existsSync(POLICES)) {
  dire(false, 'public/polices est absent.');
} else {
  const faces = fs.readdirSync(POLICES).filter((f) => f.endsWith('.woff2'));
  const poids = faces.reduce((a, f) => a + fs.statSync(path.join(POLICES, f)).size, 0);
  for (const f of faces) {
    console.log(`         ${f.padEnd(34)} ${String(fs.statSync(path.join(POLICES, f)).size).padStart(8)} o`);
  }
  dire(ko(poids) <= BUDGET_POLICES_KO,
    `${faces.length} face(s), ${fr(ko(poids))} Ko (budget ${BUDGET_POLICES_KO} Ko)`);
  const licences = fs.readdirSync(POLICES).filter((f) => /^OFL/i.test(f));
  dire(licences.length >= 1, `${licences.length} licence(s) livrée(s) à côté des faces`);
}

/* --- ce qui attend la session B ----------------------------------------- */
console.log('');
console.log('  CE QUI ATTEND L\'INTERFACE — session B');
attend('les quatre largeurs : 320, 390, 768, 1440');
attend('débordement horizontal, libellés tronqués, contenu hors conteneur');
attend('cibles tactiles ≥ 44 px');
attend('la page debout sans JavaScript, et sans WebGL');
attend('le lien qui restitue la configuration dans un onglet neuf');
attend('la typologie des déclencheurs et la couverture des textes');

console.log('');
console.log('  ' + '='.repeat(68));
console.log(echecs === 0
  ? `  OK — tous les contrôles qui ont un objet passent. ${attentes} attendent la session B.`
  : `  ÉCHEC — ${echecs} contrôle(s) en défaut. ${attentes} attendent la session B.`);
console.log('');
process.exit(echecs === 0 ? 0 : 1);
