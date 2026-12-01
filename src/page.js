/**
 * ============================================================================
 * PLI · page.js
 * ----------------------------------------------------------------------------
 * LE POINT D'ENTRÉE. IL DÉCIDE DE L'ORDRE, ET L'ORDRE EST LE PROPOS.
 *
 *     1. l'état            — il est créé ici, et une seule fois
 *     2. l'interface       — elle marche seule, et elle marche tout de suite
 *     3. la scène 3D       — si, et seulement si, elle est possible
 *
 * C'EST L'INVERSE DE L'ORDRE HABITUEL, ET C'EST TOUT LE SUJET.
 *
 * Un configurateur se construit presque toujours autour de sa scène : la 3D
 * démarre, puis on lui accroche des commandes. Le visiteur dont la carte
 * graphique refuse le contexte WebGL se retrouve alors devant un cadre vide,
 * et il ne peut pas acheter.
 *
 * Ici la 3D est la dernière chose chargée et la seule facultative. Le brief
 * l'exige en une phrase : « si le contexte WebGL échoue, le visiteur peut
 * toujours composer son étagère et demander son devis ».
 *
 * CE QUI SE TÉLÉCHARGE, ET CE QUI NE SE TÉLÉCHARGE PAS
 *
 * `main.js` — donc Three.js, donc l'essentiel du poids du projet — est
 * importé DYNAMIQUEMENT, après le test de contexte. Un visiteur sans WebGL
 * ne reçoit jamais ce morceau. Ce n'est pas une optimisation de confort :
 * c'est la différence entre une page qui se replie et une page qui paie
 * cent cinquante kilo-octets pour ne rien afficher.
 *
 * LE TEST DE CONTEXTE N'EST PAS UNE DEVINETTE
 *
 * On ne regarde ni le nom du navigateur, ni une liste de cartes connues : on
 * demande un contexte à une toile jetable, et on croit la réponse. C'est la
 * seule méthode qui ne se périme pas.
 *
 * `?3d=0` coupe la scène sans rien changer d'autre. C'est par là que passe le
 * point de contrôle de la session B, et c'est aussi ce qui permet de
 * comparer les deux vues de la même configuration côte à côte.
 * ============================================================================
 */

import { creerEtat } from './config.js';
import * as urls from './config.js';
import { brancherInterface } from './interface.js';
import { dimensions } from './cotes.js';

const etat = creerEtat();
const api = brancherInterface(etat);


/* ── le contexte WebGL ─────────────────────────────────────────────────── */

function webglPossible() {
  try {
    const t = document.createElement('canvas');
    const c = t.getContext('webgl2') || t.getContext('webgl');
    if (!c) return false;
    /* On rend le contexte tout de suite. Un navigateur n'en garde qu'un
       petit nombre de vivants ; en laisser un jetable ouvert pourrait faire
       refuser celui dont la scène a besoin, et le test aurait alors causé
       la panne qu'il mesure. */
    const perte = c.getExtension('WEBGL_lose_context');
    if (perte) perte.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

const coupe = new URLSearchParams(location.search).get('3d') === '0';
let pilote = null;

if (!coupe && webglPossible()) {
  import('./main.js')
    .then(({ demarrer }) => {
      const toile = api.creerToile();
      pilote = demarrer(toile, etat);
      if (!pilote) { api.retirerToile(); return; }
      api.scene3dActive(pilote);
    })
    .catch(() => {
      /* Le morceau n'est pas arrivé — réseau coupé en cours de route, par
         exemple. L'élévation est déjà à l'écran et à jour : il n'y a rien à
         réparer, et surtout rien à annoncer au visiteur. */
      api.retirerToile();
    });
}


/* ── le point d'entrée des sondes ──────────────────────────────────────────
 *
 * ON N'EXPOSE QUE DES DONNÉES SIMPLES ET DES FONCTIONS QUI EN RENDENT.
 *
 * Appris à la dure sur le site du studio : exposer un objet qui porte des
 * instances de bibliothèque fait répondre au protocole de débogage « Object
 * reference chain is too long », et la sonde échoue sur une erreur qui ne
 * parle pas de ce qu'elle mesurait. Ni la scène, ni le pilote, ni un objet
 * Three ne sortent d'ici.
 */
window.__PLI = {
  version: 'session B',
  etat,
  config: urls,
  /* `null` tant que la scène n'a pas démarré, `false` si elle a été refusée
     ou coupée : la sonde distingue « pas encore » de « pas du tout ». */
  get scene3d() { return coupe ? false : (pilote ? true : null); },
  cfg: () => etat.valeur,
  dimensions: () => dimensions(etat.valeur),
  nombreModules: () => etat.valeur.colonnes * etat.valeur.rangees,
  lien: () => urls.lienPartage(etat.valeur),
  appels: () => (pilote ? pilote.vue.stats().appels : null)
};
