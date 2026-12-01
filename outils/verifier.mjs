/**
 * ============================================================================
 * PLI — LE CONTRÔLE DE LIVRAISON
 *
 *   npm run build && node outils/verifier.mjs
 *   node outils/verifier.mjs --sans-navigateur     (la moitié statique seule)
 *   node outils/verifier.mjs --poser               (réécrit ce qui a dérivé)
 *   node outils/verifier.mjs http://autre:5173/
 *
 * Sort en erreur si un contrôle échoue.
 *
 * ----------------------------------------------------------------------------
 * CE QU'IL CONTRÔLE, ET POURQUOI CHAQUE LIGNE EXISTE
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
 *
 *   5. LE DOCUMENT ET SES AUTORITÉS — tout nombre écrit dans `index.html`
 *      est recalculé depuis le code qui en décide. C'est ce contrôle qui
 *      manquait : la session A y avait écrit « 270 compositions » dans deux
 *      documents, alors que les bornes de `config.js` en donnent 225. Le
 *      produit 5 × 6 est juste pour le PLAFOND DE MODULES — max × max — et
 *      il avait été repris tel quel pour les compositions, qui demandent le
 *      nombre de CHOIX. Rangées va de 2 à 6 : cinq choix, pas six. Une cause
 *      d'emprunt, dans un projet qui a la règle écrite.
 *
 *   6. LA PAGE DANS UN VRAI NAVIGATEUR, aux quatre largeurs du brief —
 *      débordement, libellés tronqués, cibles tactiles, caractères absents
 *      des polices livrées, restitution d'un lien partagé, et la page debout
 *      sans JavaScript.
 *
 * ----------------------------------------------------------------------------
 * CE CONTRÔLE NE SE PASSE PAS DE NAVIGATEUR SANS QU'ON LE DISE
 *
 * « Lancer le navigateur si on peut » était la première version. Elle passait
 * en vert quand le serveur n'était pas lancé, c'est-à-dire exactement les
 * fois où elle ne mesurait rien. Une règle de protocole qui dépend de
 * l'opérateur n'est pas une règle, c'est un souhait.
 *
 * Donc : si la page est injoignable, le contrôle ÉCHOUE. Pour ne faire que la
 * moitié statique, il faut l'écrire — `--sans-navigateur` — et le relevé le
 * porte en tête.
 * ============================================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { svg as elevation, millimetres } from '../src/dessin.js';
import { ACIERS, TABLETTES, dimensions } from '../src/cotes.js';
import { BORNES, DEFAUT } from '../src/config.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PROJET = path.join(ICI, '..');
const DIST = path.join(PROJET, 'dist');
const DOC = path.join(PROJET, 'index.html');

const BUDGET_TOTAL_KO = 400;
const BUDGET_POLICES_KO = 60;
const TOLERANCE_KO = 0.5;   /* un arrondi au dixième ne vaut pas un échec */

const LARGEURS = [320, 390, 768, 1440];
const TACTILE = 44;
const DBG = 9585;           /* pas celui de cadence.mjs : les deux peuvent
                               tourner sans se marcher dessus */

const args = process.argv.slice(2);
const POSER = args.includes('--poser');
const SANS_NAV = args.includes('--sans-navigateur');
const URL_CIBLE = args.find((a) => a.startsWith('http')) || 'http://localhost:5173/';

const FOIS = String.fromCharCode(215);
const FINE = String.fromCharCode(8239);

let echecs = 0, attentes = 0;
const dire = (ok, texte) => { if (!ok) echecs++; console.log('  ' + (ok ? 'ok     ' : 'ÉCHEC  ') + texte); };
const attend = (texte) => { attentes++; console.log('  attend ' + texte); };
const detail = (texte) => console.log('         ' + texte);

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
if (SANS_NAV) {
  console.log('  SANS NAVIGATEUR, À LA DEMANDE. La section 6 n a pas tourné : ni');
  console.log('  débordement, ni cibles tactiles, ni page sans JavaScript. Ce');
  console.log('  relevé ne dit rien de la mise en page.');
}

/* --- 1. le poids du build ------------------------------------------------ */
console.log('');
console.log('  1 · LE POIDS');
let transfere = null;
if (!fs.existsSync(DIST)) {
  dire(false, 'dist/ est absent — lancer `npm run build` avant ce contrôle.');
} else {
  const tous = fichiers(DIST);
  /* Ce qu'un visiteur télécharge réellement : les octets transférés, donc
     gzip pour ce qui se comprime, et la taille brute pour ce qui l'est déjà
     (woff2, images). Additionner des tailles brutes gonflerait le chiffre
     et donnerait une fausse alerte. */
  const DEJA_COMPRIME = new Set(['.woff2', '.woff', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gz']);
  transfere = 0;
  const lignes = [];
  for (const f of tous) {
    const d = fs.readFileSync(f);
    const ext = path.extname(f).toLowerCase();
    const t = DEJA_COMPRIME.has(ext) ? d.length : zlib.gzipSync(d, { level: 9 }).length;
    transfere += t;
    lignes.push([path.relative(DIST, f), d.length, t]);
  }
  lignes.sort((a, b) => b[2] - a[2]);
  for (const [n, brut, t] of lignes.slice(0, 6)) {
    console.log(`         ${n.padEnd(34)} ${String(brut).padStart(8)} o brut   ${String(t).padStart(8)} o transférés`);
  }
  if (lignes.length > 6) console.log(`         … et ${lignes.length - 6} autre(s) fichier(s)`);
  dire(ko(transfere) <= BUDGET_TOTAL_KO,
    `poids total transféré ${fr(ko(transfere))} Ko (budget ${BUDGET_TOTAL_KO} Ko)`);

  /* ── CE QUE REÇOIT UN VISITEUR SANS WEBGL ──────────────────────────────
   *
   * `main.js` — donc Three.js — est importé dynamiquement, après le test de
   * contexte. Ce morceau n'est donc PAS demandé par un visiteur sans WebGL.
   *
   * Le classement n'est pas fait sur le nom du fichier : il est fait sur ce
   * que `dist/index.html` CITE. Un morceau chargé à l'exécution n'y figure
   * pas, un morceau du premier chargement y figure forcément. Se fier au
   * préfixe « main- » aurait tenu jusqu'au jour où Vite change de
   * convention, et le chiffre aurait menti sans prévenir.
   *
   * Ce couple de chiffres est le seul argument mesurable derrière la phrase
   * « la page vaut seule ». Sans lui, c'est une opinion.
   */
  const htmlConstruit = fs.existsSync(path.join(DIST, 'index.html'))
    ? fs.readFileSync(path.join(DIST, 'index.html'), 'utf8') : '';
  let premier = 0, differe = 0, jamais = 0;
  const differes = [], jamaisDemandes = [];
  for (const [n, , t] of lignes) {
    const base = path.basename(n);
    if (base === 'index.html' || htmlConstruit.includes(base)) { premier += t; continue; }
    if (/\.(js|css)$/.test(base)) { differe += t; differes.push(base + ' ' + fr(ko(t)) + ' Ko'); }
    else { jamais += t; jamaisDemandes.push(base); }
  }
  dire(differe > 0,
    `${fr(ko(premier))} Ko au premier chargement — ce que reçoit un visiteur sans WebGL`);
  detail(differes.length
    ? `${fr(ko(differe))} Ko différé(s), demandé(s) seulement si un contexte WebGL répond : ` + differes.join(', ')
    : 'AUCUN morceau différé : tout part au premier chargement, WebGL ou non.');
  if (jamaisDemandes.length) {
    detail(`${fr(ko(jamais))} Ko livré(s) mais jamais demandé(s) par la page : ` + jamaisDemandes.join(', '));
  }

  /* --- 2. les chiffres du README ---------------------------------------- */
  /* UN CHIFFRE ÉCRIT DOIT CORRESPONDRE À UNE MESURE — PAS FORCÉMENT AU TOTAL.
   *
   * La première version comparait tout poids en gras au total du build. Elle
   * était juste tant que le README n'annonçait qu'un chiffre ; dès qu'il a
   * fallu y écrire le premier chargement et le morceau différé, elle a
   * refusé les deux valeurs justes. Un garde-fou qui ne connaît qu'une seule
   * réponse se trompe exactement comme un outil qui ne sait nommer qu'une
   * seule cause.
   *
   * On calcule donc toutes les mesures du build, et on exige que chaque
   * chiffre écrit corresponde à L'UNE d'elles. C'est la mécanique du chiffre
   * orphelin de `contraste.mjs`, appliquée aux poids.
   */
  console.log('');
  console.log('  2 · LES CHIFFRES ÉCRITS DANS LE README');

  const dossierPolices = path.join(PROJET, 'public', 'polices');
  const poidsPolices = fs.existsSync(dossierPolices)
    ? fs.readdirSync(dossierPolices).filter((f) => f.endsWith('.woff2'))
        .reduce((a, f) => a + fs.statSync(path.join(dossierPolices, f)).size, 0)
    : 0;

  const MESURES = [
    ['le total livré', ko(transfere)],
    ['le premier chargement', ko(premier)],
    ['le morceau différé', ko(differe)],
    ['les trois polices', ko(poidsPolices)]
  ];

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
        let meilleur = null;
        for (const [nom, v] of MESURES) {
          const e = Math.abs(a - v);
          if (!meilleur || e < meilleur[1]) meilleur = [nom, e, v];
        }
        dire(meilleur[1] <= TOLERANCE_KO,
          `**${fr(a)} Ko** ${meilleur[1] <= TOLERANCE_KO
            ? '= ' + meilleur[0] + ' (' + fr(meilleur[2]) + ' Ko)'
            : "ne correspond à AUCUNE mesure du build — le plus proche est "
              + meilleur[0] + ' à ' + fr(meilleur[2]) + ' Ko, écart ' + fr(meilleur[1])}`);
      }
      detail('mesures disponibles : ' + MESURES.map(([n, v]) => n + ' ' + fr(v)).join(' · '));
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

  /* Chaque famille déclarée dans tokens.css a-t-elle une face livrée ? Une
     `--f-mesure` qui pointe vers une police absente tombe en secours sans
     rien dire, et c'est la typographie entière qui change en silence. */
  const jetons = fs.readFileSync(path.join(PROJET, 'src', 'styles', 'tokens.css'), 'utf8');
  const feuille = fs.readFileSync(path.join(PROJET, 'src', 'styles', 'page.css'), 'utf8');
  for (const [role, famille] of [['--f-titre', 'Space Grotesk'], ['--f-corps', 'Inter Tight'], ['--f-mesure', 'Space Mono']]) {
    const demandee = jetons.includes(role) && jetons.includes(famille);
    const declaree = feuille.includes("font-family: '" + famille + "'");
    dire(demandee && declaree,
      `${role} demande ${famille} — @font-face ${declaree ? 'déclaré' : 'ABSENT de page.css'}`);
  }
}

/* --- 5. le document et ses autorités ------------------------------------ */
/* TOUT NOMBRE ÉCRIT DANS index.html EST RECALCULÉ ICI.
   C'est le contrôle qui manquait, et il a attrapé « 270 compositions ». */

console.log('');
console.log('  5 · LE DOCUMENT ET SES AUTORITÉS');

const entites = (s) => s
  .replace(/&#160;/g, String.fromCharCode(160))
  .replace(/&#215;/g, FOIS)
  .replace(/&#8217;/g, String.fromCharCode(8217))
  .replace(/&#183;/g, String.fromCharCode(183))
  .replace(/&#176;/g, String.fromCharCode(176));

const encoder = (s) => s
  .replace(new RegExp(String.fromCharCode(160), 'g'), '&#160;')
  .replace(new RegExp(FOIS, 'g'), '&#215;');

const compositions =
  (BORNES.colonnes.max - BORNES.colonnes.min + 1) *
  (BORNES.rangees.max - BORNES.rangees.min + 1) *
  Object.keys(ACIERS).length *
  Object.keys(TABLETTES).length;

const d0 = dimensions(DEFAUT);
const ATTENDU = {
  compositions: String(compositions),
  dim: millimetres(d0.largeur) + ' ' + FOIS + ' ' + millimetres(d0.hauteur)
       + ' ' + FOIS + ' ' + millimetres(d0.profond) + ' mm',
  modules: String(DEFAUT.colonnes * DEFAUT.rangees),
  acier: ACIERS[DEFAUT.acier].nom,
  tablette: TABLETTES[DEFAUT.tablette].nom
};

let doc = fs.readFileSync(DOC, 'utf8');
let docModifie = false;

/* l'élévation par défaut, écrite dans le document */
const MARQUE_A = '<!--dessin-->';
const MARQUE_B = '<!--/dessin-->';
const ia = doc.indexOf(MARQUE_A), ib = doc.indexOf(MARQUE_B);

if (ia < 0 || ib < 0 || ib < ia) {
  dire(false, `les repères ${MARQUE_A} ${MARQUE_B} sont absents d'index.html`);
} else {
  const ecrit = doc.slice(ia + MARQUE_A.length, ib);
  const voulu = elevation(DEFAUT);
  if (ecrit === voulu) {
    dire(true, `l'élévation par défaut est à jour (${voulu.length} o, ${DEFAUT.colonnes} × ${DEFAUT.rangees})`);
  } else if (POSER) {
    doc = doc.slice(0, ia + MARQUE_A.length) + voulu + doc.slice(ib);
    docModifie = true;
    console.log(`  POSÉE  l'élévation par défaut : ${ecrit.length} o → ${voulu.length} o`);
  } else {
    dire(false, `l'élévation écrite dans index.html a dérivé de src/dessin.js`);
    detail(`écrit ${ecrit.length} o, recalculé ${voulu.length} o — « --poser » la réécrit`);
  }
}

/* les nombres du document */
const trouves = {};
for (const m of doc.matchAll(/data-pli="([a-z]+)"[^>]*>([^<]*)</g)) {
  if (!(m[1] in trouves)) trouves[m[1]] = entites(m[2]);
}

for (const [cle, veut] of Object.entries(ATTENDU)) {
  const a = trouves[cle];
  if (a === undefined) { dire(false, `data-pli="${cle}" ne figure pas dans index.html`); continue; }
  if (a === veut) { dire(true, `data-pli="${cle}" = « ${veut} », recalculé`); continue; }
  if (POSER) {
    doc = doc.replace(new RegExp('(data-pli="' + cle + '"[^>]*>)([^<]*)(<)', 'g'),
      (_, av, __, ap) => av + encoder(veut) + ap);
    docModifie = true;
    console.log(`  POSÉ   data-pli="${cle}" : « ${a} » → « ${veut} »`);
  } else {
    dire(false, `data-pli="${cle}" annonce « ${a} » ; le code en donne « ${veut} »`);
  }
}

if (docModifie) fs.writeFileSync(DOC, doc, 'utf8');

detail(`${compositions} compositions = ${BORNES.colonnes.max - BORNES.colonnes.min + 1}`
  + ` choix de colonnes × ${BORNES.rangees.max - BORNES.rangees.min + 1} de rangées`
  + ` × ${Object.keys(ACIERS).length} aciers × ${Object.keys(TABLETTES).length} essences`);
detail(`à ne pas confondre avec le plafond de modules, ${BORNES.colonnes.max * BORNES.rangees.max} = max × max`);

/* ========================================================================= */
/*  6 · LE NAVIGATEUR                                                        */
/*                                                                           */
/*  Les sondes sont déclarées AVANT d'être employées, et l'appel est en bas   */
/*  du fichier. Une première version appelait la mesure ici, au-dessus des    */
/*  `const` des sondes : la zone morte temporelle faisait échouer la section  */
/*  entière sur une erreur qui ne parlait pas de ce qu'elle mesurait.         */
/* ========================================================================= */

const dodo = (ms) => new Promise((r) => setTimeout(r, ms));

/* Combien de boutons radio le document doit porter sans script. Calculé, et
   non écrit : un acier de plus et le nombre suivrait tout seul. */
const CHAMPS_ATTENDUS =
  (BORNES.colonnes.max - BORNES.colonnes.min + 1) +
  (BORNES.rangees.max - BORNES.rangees.min + 1) +
  Object.keys(ACIERS).length + Object.keys(TABLETTES).length;

/* LA LARGEUR DE RÉFÉRENCE EST `clientWidth`, ET PAS `innerWidth`.
 *
 * Mesuré le 30 novembre, sur une faute posée exprès : à 320 px émulés, une
 * boîte à 120 % de large fait répondre `innerWidth` 362 — la valeur a grandi
 * AVEC le débordement. Le contrôle voyait bien `scrollWidth > innerWidth`
 * par ailleurs, mais sa recherche du coupable comparait 361,6 à 363 et ne
 * trouvait personne. Il échouait donc sans rien nommer.
 *
 * C'est la même faute de méthode que l'étendue prise pour une dispersion :
 * se servir, comme étalon d'un écart, d'une quantité que cet écart déplace.
 * `document.documentElement.clientWidth` est la fenêtre de mise en page ;
 * elle ne bouge pas quand le contenu déborde.
 */
const SONDE_MISE_EN_PAGE = `(() => {
  const W = document.documentElement.clientWidth;
  const nom = (e) => {
    let s = e.tagName.toLowerCase();
    if (e.id) s += '#' + e.id;
    const c = (typeof e.className === 'string' ? e.className : '').trim();
    if (c) s += '.' + c.split(' ').filter(Boolean).join('.');
    return s;
  };

  const deborde = [], coupes = [], cibles = [];

  for (const e of document.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > W + 1 || r.left < -1) {
      if (deborde.length < 8) deborde.push(nom(e) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
    }
    const s = getComputedStyle(e);
    if (s.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) {
      const t = (e.textContent || '').trim();
      if (t && coupes.length < 8) coupes.push(nom(e) + ' : ' + t.slice(0, 32));
    }
  }

  for (const e of document.querySelectorAll('.bouton, button, .choix label')) {
    const r = e.getBoundingClientRect();
    if (r.width < ${TACTILE} - 0.5 || r.height < ${TACTILE} - 0.5) {
      cibles.push(nom(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
  }

  return { W, fenetre: innerWidth,
           scrollW: document.documentElement.scrollWidth,
           hauteur: document.documentElement.scrollHeight,
           deborde, coupes, cibles,
           controles: document.querySelectorAll('.bouton, button, .choix label').length };
})()`;

const SONDE_POLICES_PAGE = `(() => {
  const FINE = String.fromCharCode(8239);
  const INTERDITS = [[FINE, 'U+202F'], [';', 'point-virgule'], ['!', 'exclamation'], ['?', 'interrogation']];
  const p = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const fautes = [];
  let n;
  while ((n = p.nextNode())) {
    const t = n.nodeValue;
    if (!t || !t.trim()) continue;
    const e = n.parentElement;
    if (!e) continue;
    const f = getComputedStyle(e).fontFamily;
    const titre = f.indexOf('Space Grotesk') >= 0;
    const mesure = f.indexOf('Space Mono') >= 0;
    if (!titre && !mesure) continue;
    for (const [c, label] of INTERDITS) {
      if (t.indexOf(c) >= 0 && fautes.length < 10) {
        fautes.push({ famille: titre ? '--f-titre' : '--f-mesure', quoi: label, extrait: t.trim().slice(0, 44) });
      }
    }
  }
  return fautes;
})()`;

const SONDE_ETAT = `(() => {
  const coche = {};
  for (const c of document.querySelectorAll('#commandes input[type=radio]')) {
    if (c.checked) coche[c.name] = c.value;
  }
  const lire = (q) => {
    const n = document.querySelector('[data-pli=' + JSON.stringify(q) + ']');
    if (!n) return null;
    return n.tagName === 'INPUT' ? n.value : (n.textContent || '').trim();
  };
  return { coche, dim: lire('dim'), modules: lire('modules'),
           acier: lire('acier'), tablette: lire('tablette'), lien: lire('lien'),
           toile: !!document.querySelector('#scene'),
           vue: (document.getElementById('vue') || {}).dataset ? document.getElementById('vue').dataset.vue || null : null };
})()`;

/* `checkVisibility` ET PAS `getComputedStyle`, ET C'EST MESURÉ.
 *
 * Une première sonde lisait l'opacité, la visibilité et l'affichage DE
 * L'ÉLÉMENT. Elle laissait passer le cas le plus courant : une opacité nulle
 * posée sur un ANCÊTRE. `opacity` ne s'hérite pas — chaque `<dd>` d'un
 * `<dl opacity:0>` rend « 1 », et la sonde déclarait tout visible pendant
 * que le bloc entier était invisible.
 *
 * `checkVisibility` remonte la chaîne. Les contrôles de rectangle restent,
 * parce qu'ils attrapent autre chose : une boîte de taille nulle.
 */
const SONDE_SANS_JS = `(() => {
  const caches = [];
  const tous = document.querySelectorAll('h1,h2,h3,p,dt,dd,li,legend,label,address');
  for (const e of tous) {
    const t = (e.textContent || '').trim();
    if (!t) continue;
    const r = e.getBoundingClientRect();
    const vu = typeof e.checkVisibility === 'function'
      ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })
      : true;
    if (!vu || r.width < 1 || r.height < 1) {
      if (caches.length < 8) caches.push(e.tagName.toLowerCase() + ' : ' + t.slice(0, 40));
    }
  }
  return { caches, textes: tous.length,
           hauteur: document.documentElement.scrollHeight,
           rects: document.querySelectorAll('.dessin rect').length,
           toile: !!document.querySelector('#scene'),
           champs: document.querySelectorAll('#commandes input[type=radio]').length };
})()`;


async function mesurerPage() {
  /* La page répond-elle ? Si non, on échoue : le point entier de ce contrôle
     est qu'il ne peut pas passer en vert sans avoir rien mesuré. */
  try {
    const r = await fetch(URL_CIBLE, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
  } catch (e) {
    dire(false, `${URL_CIBLE} est injoignable — ${e.message}`);
    detail('`npm run dev` dans un autre terminal, ou `npm run preview` sur le build.');
    detail('Pour ne faire que la moitié statique, le dire : --sans-navigateur.');
    return;
  }

  const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const BINAIRE = process.env.CHROME_PATH || (fs.existsSync(CHROME) ? CHROME : EDGE);

  const nav = spawn(BINAIRE,
    ['--headless=new', '--hide-scrollbars', '--mute-audio',
     '--remote-debugging-port=' + DBG,
     '--user-data-dir=' + (process.env.TEMP || '/tmp') + '/prof-ver-pli-' + Date.now(),
     'about:blank'], { stdio: 'ignore' });

  let mort = null;
  nav.on('error', (e) => { mort = "le processus n'a pas démarré : " + e.message; });
  nav.on('exit', (c) => { mort = "le processus s'est arrêté (code " + c + ')'; });

  let cible = null;
  for (let i = 0; i < 80 && !cible; i++) {
    await dodo(250);
    if (mort) break;
    try {
      const l = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json();
      cible = l.find((t) => t.type === 'page') || null;
    } catch (e) { /* pas encore */ }
  }
  if (!cible) {
    dire(false, 'navigateur injoignable — ' + (mort || 'aucune cause identifiée') + ' · ' + BINAIRE);
    return;
  }

  const ws = new WebSocket(cible.webSocketDebuggerUrl);
  let id = 0; const att = new Map();
  const cmd = (m, p) => new Promise((r) => {
    const n = ++id; att.set(n, r);
    ws.send(JSON.stringify({ id: n, method: m, params: p || {} }));
  });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && att.has(m.id)) { att.get(m.id)(m.error ? { __erreur: m.error } : m.result); att.delete(m.id); }
  };
  await new Promise((r) => { ws.onopen = r; });
  await cmd('Page.enable'); await cmd('Runtime.enable');

  const evaluer = async (x) => {
    const r = await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
    if (!r) throw new Error("le navigateur n'a rien renvoyé.");
    if (r.__erreur) throw new Error("le protocole a refusé l'évaluation : " + (r.__erreur.message || ''));
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('dans la page : ' + ((d.exception && d.exception.description) || d.text));
    }
    return r.result ? r.result.value : undefined;
  };

  async function charger(suffixe, attente = 900) {
    await cmd('Page.navigate', { url: URL_CIBLE + suffixe });
    for (let i = 0; i < 60; i++) {
      await dodo(150);
      try { if (await evaluer('document.readyState === "complete"')) break; } catch (e) { /* en vol */ }
    }
    await dodo(attente);
  }

  const fin = async () => { try { ws.close(); } catch (e) {} nav.kill(); };

  try {
    /* ── 6a · les quatre largeurs, la 3D coupée ─────────────────────────
       Point de contrôle de la session B : l'interface doit valoir seule.
       On mesure donc d'abord SANS la scène. */
    for (const l of LARGEURS) {
      await cmd('Emulation.setDeviceMetricsOverride',
        { width: l, height: l < 768 ? 844 : 900, deviceScaleFactor: 1, mobile: l < 768 });
      await charger('?3d=0');
      const m = await evaluer(SONDE_MISE_EN_PAGE);

      const ok = m.scrollW <= m.W + 1 && m.deborde.length === 0
                 && m.coupes.length === 0 && m.cibles.length === 0;
      dire(ok, `${String(l).padStart(4)} px — ${m.controles} contrôle(s), page ${m.hauteur} px`
        + `, défilement ${m.scrollW} px`
        + (m.fenetre !== m.W ? `  (innerWidth a enflé à ${m.fenetre})` : ''));
      /* Si le défilement dépasse et que personne n'est nommé, le contrôle le
         DIT. Un garde-fou qui échoue sans cause laisse chercher au hasard —
         et il n'a pas le droit de laisser croire qu'il a regardé. */
      if (m.scrollW > m.W + 1 && m.deborde.length === 0) {
        detail('déborde de ' + (m.scrollW - m.W) + ' px, et AUCUN élément n est nommé —');
        detail('la cause est hors de portée de cette sonde. Ne pas conclure.');
      }
      for (const x of m.deborde) detail('déborde : ' + x);
      for (const x of m.coupes) detail('tronqué : ' + x);
      for (const x of m.cibles) detail('cible sous ' + TACTILE + ' px : ' + x);
    }

    /* ── 6b · les caractères absents des polices livrées ────────────────*/
    console.log('');
    console.log('  6 bis · LES CARACTÈRES QUE LES POLICES LIVRÉES N ONT PAS');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await charger('?c=5&r=6&a=rouge&t=acier&3d=0');
    const f = await evaluer(SONDE_POLICES_PAGE);
    dire(f.length === 0,
      `${f.length} caractère(s) interdit(s) dans un texte composé en --f-titre ou --f-mesure`);
    for (const x of f) detail(`${x.famille} ${x.quoi} — « ${x.extrait} »`);
    if (f.length === 0) {
      detail('POLICES.md : U+202F manque dans Space Grotesk et Space Mono. La');
      detail('typographie française le demande devant ; ! et ? — donc aucune de');
      detail('ces ponctuations dans ces deux familles.');
    }

    /* ── 6c · le lien restitue la configuration ─────────────────────────*/
    console.log('');
    console.log('  6 ter · LE LIEN RESTITUE LA CONFIGURATION');
    const e5 = await evaluer(SONDE_ETAT);
    const d5 = dimensions({ colonnes: 5, rangees: 6 });
    const veut5 = millimetres(d5.largeur) + ' ' + FOIS + ' ' + millimetres(d5.hauteur)
      + ' ' + FOIS + ' ' + millimetres(d5.profond) + ' mm';

    dire(e5.coche.colonnes === '5' && e5.coche.rangees === '6'
         && e5.coche.acier === 'rouge' && e5.coche.tablette === 'acier',
      `?c=5&r=6&a=rouge&t=acier → boutons cochés ${JSON.stringify(e5.coche)}`);
    dire(e5.dim === veut5, `dimensions affichées « ${e5.dim} » (attendu « ${veut5} »)`);
    dire(e5.modules === '30', `modules affichés « ${e5.modules} » (attendu « 30 »)`);
    dire(e5.acier === ACIERS.rouge.nom && e5.tablette === TABLETTES.acier.nom,
      `finitions affichées « ${e5.acier} » / « ${e5.tablette} »`);
    dire(typeof e5.lien === 'string' && e5.lien.includes('c=5') && e5.lien.includes('r=6'),
      `lien de partage composé : ${e5.lien}`);
    dire(e5.toile === false && e5.vue === null,
      `3d=0 : aucune toile dans le document (toile ${e5.toile}, vue ${e5.vue})`);

    /* une valeur hors bornes doit être ramenée, en silence */
    await charger('?c=999&r=-4&a=chrome&t=marbre&3d=0');
    const eb = await evaluer(SONDE_ETAT);
    dire(eb.coche.colonnes === '5' && eb.coche.rangees === '2'
         && eb.coche.acier === 'noir' && eb.coche.tablette === 'chene',
      `?c=999&r=-4&a=chrome&t=marbre → ramené à ${JSON.stringify(eb.coche)}`);

    /* ── 6d · la scène, quand elle est là ──────────────────────────────*/
    console.log('');
    console.log('  6 quater · AVEC LA SCÈNE');
    await charger('', 2200);
    const e3 = await evaluer(SONDE_ETAT);
    if (!e3.toile) {
      /* Ce navigateur sans fenêtre peut ne pas fournir de contexte. Ce n'est
         pas un défaut de la page — et c'est justement le cas que la page
         doit savoir traiter. On le déclare au lieu de le compter. */
      attend('ce navigateur ne fournit pas de contexte WebGL : la page est restée sur l élévation.');
    } else {
      const m3 = await evaluer(SONDE_MISE_EN_PAGE);
      dire(e3.vue === '3d', `la vue est passée à la 3D (data-vue=${e3.vue})`);
      dire(m3.cibles.length === 0 && m3.deborde.length === 0,
        `390 px avec la scène — ${m3.controles} contrôle(s), défilement ${m3.scrollW} px`);
      for (const x of m3.deborde) detail('déborde : ' + x);
      for (const x of m3.cibles) detail('cible sous ' + TACTILE + ' px : ' + x);
    }

    /* ── 6e · la page debout sans JavaScript ───────────────────────────*/
    console.log('');
    console.log('  6 quinquies · LA PAGE SANS JAVASCRIPT');
    await cmd('Emulation.setScriptExecutionDisabled', { value: true });
    await charger('', 600);
    const sj = await evaluer(SONDE_SANS_JS);
    await cmd('Emulation.setScriptExecutionDisabled', { value: false });

    dire(sj.caches.length === 0,
      `${sj.textes} bloc(s) de texte, ${sj.caches.length} masqué(s), page ${sj.hauteur} px`);
    for (const x of sj.caches) detail('masqué : ' + x);
    dire(sj.rects > 0, `l élévation est dans le document : ${sj.rects} rectangle(s) dessiné(s)`);
    dire(sj.champs === CHAMPS_ATTENDUS,
      `${sj.champs} boutons radio présents sans script (attendu ${CHAMPS_ATTENDUS})`);
    dire(sj.toile === false,
      `aucune toile sans script (${sj.toile}) — l état initial se pose à l exécution`);

    /* ── ce qui attend la session C ────────────────────────────────────*/
    console.log('');
    console.log('  CE QUI ATTEND LA SESSION C');
    attend('la typologie des déclencheurs : aucune animation n existe encore.');
    attend('la couverture des textes révélés : rien n est révélé, tout est posé.');
    attend('le pli à 400 ms, et que seuls les modules concernés se replient.');
    attend('`signature.js` v1.1 : la signature est le dernier élément branché.');
  } catch (e) {
    dire(false, 'la mesure a échoué : ' + e.message);
  } finally {
    await fin();
  }
}


/* ========================================================================= */
/*  L'APPEL, ET LE VERDICT                                                   */
/* ========================================================================= */

console.log('');
console.log('  6 · LA PAGE, AUX QUATRE LARGEURS');

if (SANS_NAV) {
  attend('non mesuré : --sans-navigateur a été demandé.');
} else {
  await mesurerPage();
}

console.log('');
console.log('  ' + '='.repeat(68));
console.log(echecs === 0
  ? '  OK — tous les contrôles qui ont un objet passent.'
    + (attentes ? ` ${attentes} déclaré(s) non mesuré(s).` : '')
  : `  ÉCHEC — ${echecs} contrôle(s) en défaut.`
    + (attentes ? ` ${attentes} déclaré(s) non mesuré(s).` : ''));
console.log('');
process.exit(echecs === 0 ? 0 : 1);
