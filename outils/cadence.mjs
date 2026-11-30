/**
 * ============================================================================
 * PLI — LE BANC DE CADENCE
 *
 *   npm run dev          (dans un autre terminal)
 *   node outils/cadence.mjs [url]
 *   PASSES=5 CPU=4 node outils/cadence.mjs
 *
 * C'est la seule case rouge du projet, et celle qui décide s'il existe :
 * soixante images par seconde PENDANT LA ROTATION. Le défilement est
 * prévisible, l'utilisateur non.
 *
 * ----------------------------------------------------------------------------
 * LE PIÈGE PROPRE À CETTE MESURE, ET IL A DÉJÀ PIÉGÉ CE PROJET
 *
 * Le README du projet le raconte : une première sonde a conclu que la
 * cascade était cassée. Elle ne l'était pas. **Chrome sans fenêtre étrangle
 * `requestAnimationFrame`**, et la sonde mesurait le navigateur, pas le
 * produit.
 *
 * Ce banc ne peut donc pas se contenter de compter des images : il doit
 * d'abord établir que le navigateur en délivre. Il mesure un PLAFOND — la
 * cadence de la page au repos, sans rotation — et **refuse de rapporter quoi
 * que ce soit sur le produit si ce plafond est lui-même effondré**. Un banc
 * qui rendrait « 2 im/s » sans distinguer le bridage du code enverrait
 * optimiser une scène qui n'a rien.
 *
 * ----------------------------------------------------------------------------
 * LES SEPT RÈGLES DU §3 BIS, TENUES ICI
 *
 * 1. La machine libre : refus de démarrer si un navigateur occupe le port.
 * 2. La répartition : trois mesures distinctes — plafond, rotation, repos.
 * 3. Trois passes au moins, la meilleure retenue, l'ÉCART imprimé.
 * 4. Sous la dispersion, on n'attribue pas, et le banc le dit lui-même.
 * 5. Une fraction du plafond, pas un absolu.
 * 6. Le nombre de passes fait partie de la mesure — il est imprimé en tête.
 * 7. Une différence sous la dispersion n'est pas un petit effet : aucun.
 *
 * ----------------------------------------------------------------------------
 * CE QUE « TÉLÉPHONE MILIEU DE GAMME » VEUT DIRE, ET CE QU'IL NE VEUT PAS
 *
 * Écran 390 × 844 et fil principal ralenti d'un facteur CPU. Ça reproduit un
 * processeur lent ; ça ne reproduit ni un GPU mobile, ni la mémoire, ni la
 * chauffe. Et une scène 3D dépend du GPU plus que du processeur : ce relevé
 * est donc une BORNE, pas une promesse de téléphone réel. Il est dit ainsi
 * en fin de rapport.
 * ============================================================================
 */
import { spawn } from 'child_process';
import fs from 'fs';
const NL = String.fromCharCode(10);

const URL_CIBLE = process.argv[2] || 'http://localhost:5173/';
const DBG = 9584;
const RALENTI = Number(process.env.CPU || 4);
const PASSES = Number(process.env.PASSES || 3);
/* REGLE 3, CONVERTIE EN REFUS. Elle disait « mesurer trois fois » et restait
   une consigne : PASSES=2 passait sans un mot. Une regle de protocole qui
   depend de l'operateur n'est pas une regle, c'est un souhait. */
if (!Number.isFinite(PASSES) || PASSES < 3) {
  console.error(NL + '  PASSES vaut ' + process.env.PASSES + '. Le minimum est 3.');
  console.error('  Une passe se fait deplacer de dix pour cent par un seul hoquet');
  console.error('  du systeme, et rien ne distingue ce hoquet du code.' + NL);
  process.exit(1);
}
const ECRAN = { l: 390, h: 844 };
const PLAFOND_MINIMAL = 50;   /* en dessous, c'est le navigateur qu'on mesure */

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BINAIRE = process.env.CHROME_PATH || (fs.existsSync(CHROME) ? CHROME : EDGE);

const dodo = (ms) => new Promise((r) => setTimeout(r, ms));

/* REGLE 1, DEUXIEME VOLET, CONVERTIE EN REFUS. « Aucune modification de
   fichier pendant la mesure » etait une consigne que personne ne peut tenir
   de memoire pendant huit minutes de banc. On prend l'empreinte des sources
   au depart, on la reprend a l'arrivee, et un relevé fait sur un code qui a
   bouge n'est pas rapporte : il ne mesure plus rien de precis. */
import { createHash } from 'node:crypto';
import path from 'node:path';

function empreinteSources() {
  const h = createHash('sha256');
  const racine = path.join(path.dirname(new URL(import.meta.url).pathname.slice(1)), '..');
  const marcher = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name === '.git') continue;
      const q = path.join(d, e.name);
      if (e.isDirectory()) marcher(q);
      else if (/\.(js|mjs|css|html|json)$/.test(e.name)) h.update(e.name).update(fs.readFileSync(q));
    }
  };
  try { marcher(racine); } catch (_) { return null; }
  return h.digest('hex');
}

/* ── règle 1 ──────────────────────────────────────────────────────────── */
try {
  const r = await fetch(`http://127.0.0.1:${DBG}/json/list`, { signal: AbortSignal.timeout(900) });
  if (r.ok) {
    console.error(`\nUn navigateur ecoute deja sur le port ${DBG}.`);
    console.error('  Probablement un banc precedent qui a plante. Le fermer, puis relancer.\n');
    process.exit(1);
  }
} catch (_) { /* personne : c'est ce qu'on veut */ }

const EMPREINTE_DEPART = empreinteSources();

console.log('');
console.log('  PLI — BANC DE CADENCE');
console.log('  ' + '='.repeat(68));
console.log(`  cible          ${URL_CIBLE}`);
console.log(`  ecran emule    ${ECRAN.l} x ${ECRAN.h}`);
console.log(`  fil principal  ralenti x ${RALENTI}`);
console.log(`  passes         ${PASSES} par mesure, la meilleure retenue`);
console.log('');
console.log('  Regle 1, a verifier a la main : aucun panneau d apercu ouvert sur');
console.log('  la meme page, aucun navigateur orphelin, aucune edition en cours.');

/* ── le navigateur ────────────────────────────────────────────────────── */
const nav = spawn(BINAIRE,
  ['--headless=new', '--hide-scrollbars', '--mute-audio',
   '--remote-debugging-port=' + DBG,
   '--user-data-dir=' + (process.env.TEMP || '/tmp') + '/prof-cad-pli-' + Date.now(),
   'about:blank'], { stdio: 'ignore' });

let mort = null;
nav.on('error', (e) => { mort = "le processus n'a pas demarre : " + e.message; });
nav.on('exit', (c) => { mort = "le processus s'est arrete (code " + c + ')'; });

let cible = null, dernier = null, essais = 0;
for (let i = 0; i < 80 && !cible; i++) {
  await dodo(250); essais++;
  if (mort) break;
  try {
    const l = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json();
    cible = l.find((t) => t.type === 'page') || null;
  } catch (e) { dernier = e.message; }
}
if (!cible) {
  const causes = [];
  if (!fs.existsSync(BINAIRE)) causes.push('le binaire n existe pas : ' + BINAIRE);
  if (mort) causes.push(mort);
  if (!causes.length) causes.push('aucune cause identifiee. Dernier echec : ' + (dernier || 'aucun'));
  console.error('\nNavigateur injoignable apres ' + (essais * 0.25).toFixed(2) + ' s.\n  ' + causes.join('\n  '));
  process.exit(1);
}

const ws = new WebSocket(cible.webSocketDebuggerUrl);
let id = 0; const att = new Map();
const cmd = (m, p) => new Promise((r) => { const n = ++id; att.set(n, r); ws.send(JSON.stringify({ id: n, method: m, params: p || {} })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data);
  if (m.id && att.has(m.id)) { att.get(m.id)(m.error ? { __erreur: m.error } : m.result); att.delete(m.id); } };
await new Promise((r) => { ws.onopen = r; });
await cmd('Page.enable'); await cmd('Runtime.enable');

const evaluer = async (x) => {
  const r = await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (!r) throw new Error("Le navigateur n'a rien renvoye (la page a sans doute navigue pendant l'appel).");
  if (r.__erreur) throw new Error("Le protocole a refuse l'evaluation : " + (r.__erreur.message || ''));
  if (r.exceptionDetails) {
    const d = r.exceptionDetails;
    throw new Error('dans la page : ' + ((d.exception && d.exception.description) || d.text));
  }
  return r.result ? r.result.value : undefined;
};

await cmd('Emulation.setDeviceMetricsOverride', { width: ECRAN.l, height: ECRAN.h, deviceScaleFactor: 2, mobile: true });
await cmd('Emulation.setCPUThrottlingRate', { rate: RALENTI });

async function charger(attente = 2500) {
  await cmd('Page.navigate', { url: URL_CIBLE });
  for (let i = 0; i < 80; i++) {
    await dodo(200);
    try { if (await evaluer('document.readyState === "complete" && !!document.querySelector("#scene")')) break; } catch (_) {}
  }
  await dodo(attente);
}

/* ── les sondes ───────────────────────────────────────────────────────── */

/* PLAFOND — ce que le navigateur delivre, sans rien demander a la scene.
   Une boucle rAF continue, et rien d'autre. Si ce chiffre n'est pas proche
   de 60, tout ce qui suit mesure le navigateur et non le produit. */
const SONDE_PLAFOND = (ms) => `(async () => {
  const t = []; let p = performance.now(); const t0 = p;
  await new Promise(fin => { function im(x){ t.push(x - p); p = x;
    if (x - t0 >= ${ms}) return fin(); requestAnimationFrame(im); } requestAnimationFrame(im); });
  const tri = t.slice(1).sort((a,b)=>a-b);
  const tot = tri.reduce((a,b)=>a+b,0);
  return { ims: tri.length/(tot/1000), images: tri.length, p95: tri[Math.floor(tri.length*.95)] };
})()`;

/* ROTATION — un vrai glissement, a vitesse angulaire constante, par de vrais
   evenements de pointeur sur la toile. On exerce le chemin d'entree reel,
   pas une API interne : c'est la performance SOUS INTERACTION qu'on mesure. */
const SONDE_ROTATION = (ms, pxParImage) => `(async () => {
  const c = document.querySelector('#scene');
  if (!c) return { erreur: 'canvas #scene introuvable' };
  const r = c.getBoundingClientRect();
  if (!r.width) return { erreur: 'le canvas a une largeur nulle' };
  const y = r.top + r.height / 2;
  let x = r.left + r.width * 0.2;
  const ev = (type, px) => c.dispatchEvent(new PointerEvent(type, {
    pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true,
    clientX: px, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));

  ev('pointerdown', x);
  const t = []; let p = performance.now(); const t0 = p;
  await new Promise(fin => {
    function im(n){
      t.push(n - p); p = n;
      x += ${pxParImage};
      if (x > r.right - 4) x = r.left + 4;
      ev('pointermove', x);
      if (n - t0 >= ${ms}) return fin();
      requestAnimationFrame(im);
    }
    requestAnimationFrame(im);
  });
  ev('pointerup', x);
  const tri = t.slice(1).sort((a,b)=>a-b);
  const tot = tri.reduce((a,b)=>a+b,0);
  return { ims: tri.length/(tot/1000), images: tri.length,
           median: tri[Math.floor(tri.length*.5)], p95: tri[Math.floor(tri.length*.95)],
           rates: tri.filter(v=>v>16.7).length };
})()`;

/* REPOS — on ne compte pas des images, on compte les rAF PROGRAMMES. C'est
   exactement ce que le rendu a la demande promet : ne rien demander quand
   rien ne change. Et ca ne depend pas du bridage du navigateur. */
const SONDE_REPOS = (ms) => `(async () => {
  let n = 0;
  const vrai = window.requestAnimationFrame;
  window.requestAnimationFrame = function (f) { n++; return vrai.call(window, f); };
  await new Promise(r => setTimeout(r, ${ms}));
  window.requestAnimationFrame = vrai;
  return { programmes: n };
})()`;

/* ── execution ────────────────────────────────────────────────────────── */

async function nFois(sonde, prepare) {
  const r = [];
  for (let i = 0; i < PASSES; i++) {
    await charger();
    if (prepare) await evaluer(prepare);
    r.push(await evaluer(sonde));
  }
  return r;
}

/* DEUX CHIFFRES, ET ILS NE DISENT PAS LA MEME CHOSE.

   `etendue` est max - min. Elle ne peut que CROITRE avec le nombre de
   passes : un seul hoquet sur six l'ouvre autant que sur trois. S'en servir
   comme barre d'attribution rend le banc plus severe a mesure qu'on mesure
   mieux, ce qui est exactement a l'envers. C'est un defaut de la regle 6
   telle qu'elle a ete ecrite le 29 novembre au matin.

   `dispersion` est l'ecart entre la MEILLEURE passe et la MEDIANE. Sur un
   systeme stable elle se resserre quand les passes s'ajoutent, parce que la
   mediane monte vers le meilleur. C'est elle qui sert a attribuer ; l'autre
   reste imprimee, parce qu'une passe effondree est une information. */
const num = (xs) => {
  const tri = [...xs].sort((a, b) => a - b);
  const mediane = tri.length % 2
    ? tri[(tri.length - 1) / 2]
    : (tri[tri.length / 2 - 1] + tri[tri.length / 2]) / 2;
  const meilleur = tri[tri.length - 1];
  return { meilleur, mediane, etendue: meilleur - tri[0], ecart: meilleur - mediane };
};

console.log('\n\n  1 · LE PLAFOND — ce que le navigateur delivre');
console.log('  ' + '-'.repeat(68));
const plafonds = await nFois(SONDE_PLAFOND(2200));
const P = num(plafonds.map((x) => x.ims));
console.log(`  ${P.meilleur.toFixed(1)} im/s   dispersion ${P.ecart.toFixed(1)}   etendue ${P.etendue.toFixed(1)}   sur ${PASSES} passes`);

if (P.meilleur < PLAFOND_MINIMAL) {
  console.log('');
  console.log('  ARRET. Le plafond est effondre : ce navigateur ne delivre pas');
  console.log('  d images a cadence normale, et tout chiffre produit ensuite');
  console.log('  mesurerait le BRIDAGE et non la scene.');
  console.log('');
  console.log('  Ce projet s est deja fait prendre : une sonde a conclu que la');
  console.log('  cascade etait cassee alors que Chrome sans fenetre etranglait');
  console.log('  requestAnimationFrame a deux images par seconde.');
  console.log('');
  console.log('  Le banc ne rapporte donc rien sur le produit. Relancer avec une');
  console.log('  fenetre reelle, ou depuis une machine qui en a une.');
  console.log('');
  ws.close(); nav.kill();
  process.exit(2);
}

console.log('\n\n  2 · LA ROTATION — glissement a vitesse constante');
console.log('  ' + '-'.repeat(68));
const rots = await nFois(SONDE_ROTATION(2600, 6));
if (rots[0] && rots[0].erreur) {
  console.log('  ECHEC — ' + rots[0].erreur);
  ws.close(); nav.kill(); process.exit(1);
}
const R = num(rots.map((x) => x.ims));
const meilleureRot = rots[rots.map((x) => x.ims).indexOf(R.meilleur)];
console.log(`  ${R.meilleur.toFixed(1)} im/s   dispersion ${R.ecart.toFixed(1)}   etendue ${R.etendue.toFixed(1)}`
  + `   mediane ${meilleureRot.median.toFixed(1)} ms   p95 ${meilleureRot.p95.toFixed(1)} ms`
  + `   ${meilleureRot.rates} image(s) au-dela de 16,7 ms sur ${meilleureRot.images}`);
console.log(`  toutes les passes : ${rots.map((x) => x.ims.toFixed(1)).join(' · ')}`);

console.log('\n\n  3 · LE REPOS — rAF programmes, pas images rendues');
console.log('  ' + '-'.repeat(68));
const repos = await nFois(SONDE_REPOS(2200));
const prog = repos.map((x) => x.programmes);
console.log(`  ${Math.max(...prog)} rAF programme(s) en 2,2 s au repos   (attendu 0)`
  + `   passes : ${prog.join(' · ')}`);

/* ── lecture ──────────────────────────────────────────────────────────── */
/* REGLE 1, le volet que personne ne peut tenir de memoire pendant huit
   minutes de banc : le code a-t-il bouge en cours de mesure ? Si oui, les
   passes ne portent pas toutes sur le meme code, et l ecart entre elles ne
   distingue plus le hoquet du changement. On refuse de rapporter. */
if (EMPREINTE_DEPART && empreinteSources() !== EMPREINTE_DEPART) {
  console.log('');
  console.log('  ARRET. Les sources ont change pendant la mesure.');
  console.log('  Les passes ne portent donc pas toutes sur le meme code.');
  console.log('  Aucun chiffre n est rapporte. Relancer sur un arbre stable.');
  console.log('');
  ws.close(); nav.kill();
  process.exit(3);
}

console.log('\n\n  CE QUE CA DIT, ET CE QUE CA NE DIT PAS');
console.log('  ' + '-'.repeat(68));
const part = 100 * R.meilleur / P.meilleur;
console.log(`  Plafond du navigateur          ${P.meilleur.toFixed(1)} im/s  (dispersion ${P.ecart.toFixed(1)}, etendue ${P.etendue.toFixed(1)})`);
console.log(`  Pendant la rotation            ${R.meilleur.toFixed(1)} im/s  (dispersion ${R.ecart.toFixed(1)}, etendue ${R.etendue.toFixed(1)})`);
console.log(`  Soit ${part.toFixed(1)} % du plafond.`);
console.log('');

const dispersion = Math.max(P.ecart, R.ecart);
const cout = P.meilleur - R.meilleur;
if (Math.abs(cout) <= dispersion) {
  console.log(`  Le cout de la rotation (${cout.toFixed(1)} im/s) est SOUS la dispersion`);
  console.log(`  (+/- ${dispersion.toFixed(1)}). Regle 7 : ce n est pas un petit effet, c est`);
  console.log('  AUCUN effet mesurable. La rotation ne se distingue pas du repos.');
} else {
  console.log(`  La rotation coute ${cout.toFixed(1)} im/s, au-dessus de la dispersion`);
  console.log(`  de +/- ${dispersion.toFixed(1)} : l effet est attribuable.`);
}
console.log('');
/* Deux lectures, et le banc ne choisit pas a la place du lecteur. Un seuil
   unique du genre « >= 55 » serait un nombre invente, exactement ce que la
   methode interdit d ecrire sans mesure. */
console.log(`  Tous les chiffres ci-dessous sont la MEILLEURE de ${PASSES} passes.`);
console.log('  Les recopier sans ce nombre les transforme en affirmations.');
console.log('');
console.log('  Lecture STRICTE — la definition of done demande 60 im/s :');
console.log(R.meilleur >= 59.5
  ? `    tenue, a ${R.meilleur.toFixed(1)} im/s.`
  : `    NON tenue : ${R.meilleur.toFixed(1)} im/s, soit ${(60 - R.meilleur).toFixed(1)} im/s sous la cible.`);
console.log('  Lecture EN FRACTION — regle 5, la seule qui se transporte :');
console.log(`    ${part.toFixed(1)} % de ce que ce navigateur delivre au mieux.`);
console.log('');
console.log('  Et ce que ce relevé ne dit pas : l emulation ralentit un PROCESSEUR.');
console.log('  Une scene 3D depend du GPU, de la memoire et de la chauffe, qu elle');
console.log('  ne reproduit pas. C est une borne, pas une promesse de telephone reel.');
console.log('');

ws.close(); nav.kill();
process.exit(0);
