/**
 * ============================================================================
 * PLI · interface.js
 * ----------------------------------------------------------------------------
 * LE CONFIGURATEUR. LA 3D N'EN EST QU'UNE VUE.
 *
 * Ce fichier n'importe ni Three.js, ni GSAP, ni rien de la scène. C'est
 * volontaire et c'est vérifiable : le visiteur dont la carte graphique ne
 * fournit pas de contexte WebGL ne télécharge pas les cent cinquante
 * kilo-octets de moteur 3D qui ne lui serviraient à rien. `src/page.js`
 * n'importe `main.js` qu'après avoir obtenu un contexte.
 *
 * TROIS CHOSES QU'IL FAIT, ET RIEN D'AUTRE
 *
 *   1. Il branche les boutons radio déjà présents dans `index.html` sur
 *      l'état. Il ne les CRÉE pas : ils existent dans le document, donc ils
 *      existent sans JavaScript.
 *   2. Il remet l'affichage d'accord avec l'état — les quatre lignes du
 *      récapitulatif, l'élévation, le lien de partage, le lien de devis.
 *   3. Il pose la toile 3D, l'aide à la rotation et les trois distances
 *      QUAND la scène démarre, et les retire si elle s'arrête.
 *
 * CE QU'IL NE FAIT PAS : IL NE DÉCIDE RIEN.
 *
 * L'état est détenu par `config.js` et créé par `page.js`. Cette interface
 * s'y abonne comme la scène s'y abonne. Si elle détenait sa propre copie,
 * un clic rapide suffirait à faire diverger le dessin de l'URL.
 *
 * L'ÉTAT INITIAL SE POSE ICI, PAS DANS LE CSS
 *
 * Chercher `display:none` dans `page.css` ne donne que le lien d'évitement.
 * Ce que le script doit révéler n'est pas masqué : il n'existe pas encore.
 * Une page dont le CSS cache ce qu'un script doit montrer est une page vide
 * pour qui n'exécute pas le script — et ce projet a justement pour contrat
 * de tenir debout sans.
 * ============================================================================
 */

import { interieur } from './dessin.js';
import { millimetres } from './dessin.js';
import { ACIERS, TABLETTES, dimensions } from './cotes.js';
import { lienPartage } from './config.js';

const NBSP = String.fromCharCode(160);
const FOIS = String.fromCharCode(215);     /* × — le signe multiplier, pas la lettre x */

/* Les trois distances du brief. Les clés sont celles de `CADRAGES` dans
   `scene.js` ; les libellés ceux de `copy.md`. Ce ne sont PAS un cinquième
   paramètre de produit : elles ne vont pas dans l'URL, elles ne changent pas
   le meuble, et elles n'existent que si la scène existe. */
const DISTANCES = [
  ['ensemble', 'Ensemble'],
  ['pli',      'Le pli'],
  ['fixation', 'La fixation']
];


export function brancherInterface(etat) {
  const vue  = document.getElementById('vue');
  const form = document.getElementById('commandes');
  const dessin = vue && vue.querySelector('.dessin');

  if (!vue || !form || !dessin) {
    /* On ne continue pas en silence sur un document qui n'est pas celui
       qu'on croit : la suite écrirait dans le vide et l'interface aurait
       l'air de marcher. */
    throw new Error('interface.js : #vue, #commandes ou .dessin est absent du document.');
  }

  const lien = document.getElementById('lien');
  const bouton = document.getElementById('copier');
  const confirmation = document.getElementById('confirmation');
  const devis = document.getElementById('devis-lien');

  /* ── les commandes vers l'état ───────────────────────────────────────
     Un seul écouteur, par délégation. Un écouteur par champ, c'est dix-huit
     fonctions à garder d'accord, et une de plus à chaque valeur ajoutée. */

  form.addEventListener('change', (ev) => {
    const c = ev.target;
    if (!c || c.type !== 'radio' || !c.name || !c.checked) return;
    const brut = c.value;
    etat.definir({ [c.name]: /^[0-9]+$/.test(brut) ? Number(brut) : brut });
  });

  /* Ceinture : le formulaire n'a pas de bouton de soumission, donc la touche
     Entrée ne le soumet pas. « Ne le soumet pas » par absence de bouton est
     une propriété du document ; quelqu'un ajoutera un bouton un jour. */
  form.addEventListener('submit', (ev) => ev.preventDefault());


  /* ── l'état vers les commandes ───────────────────────────────────────
     C'EST ICI QUE LE LIEN PARTAGÉ SE RESTITUE. Le document porte la
     configuration par défaut ; l'adresse peut en porter une autre. */

  function cocher(cfg) {
    for (const nom of Object.keys(cfg)) {
      for (const c of form.querySelectorAll('input[name="' + nom + '"]')) {
        const veut = String(cfg[nom]);
        if (c.value === veut) { if (!c.checked) c.checked = true; }
        else if (c.checked) c.checked = false;
      }
    }
  }


  /* ── l'état vers l'affichage ─────────────────────────────────────────*/

  const champs = [...document.querySelectorAll('[data-pli]')];

  function ecrire(quoi, texte) {
    for (const n of champs) {
      if (n.dataset.pli !== quoi) continue;
      if (n.tagName === 'INPUT') { if (n.value !== texte) n.value = texte; }
      else if (n.textContent !== texte) n.textContent = texte;
    }
  }

  function sujetDevis(cfg) {
    const a = ACIERS[cfg.acier], t = TABLETTES[cfg.tablette];
    const d = dimensions(cfg);
    const L = String.fromCharCode(13, 10);
    const corps = [
      'Bonjour,', '',
      'Je voudrais un devis pour la composition suivante :', '',
      '  Colonnes   ' + cfg.colonnes,
      '  Rangees    ' + cfg.rangees,
      '  Acier      ' + a.nom,
      '  Tablettes  ' + t.nom,
      '  Dimensions ' + d.largeur + ' x ' + d.hauteur + ' x ' + d.profond + ' mm',
      '  Modules    ' + (cfg.colonnes * cfg.rangees),
      '', 'Le lien de la configuration :', lienPartage(cfg), ''
    ].join(L);
    return 'mailto:atelier@pli-mobilier.fr'
      + '?subject=' + encodeURIComponent('Devis — etagere ' + cfg.colonnes + ' x ' + cfg.rangees)
      + '&body=' + encodeURIComponent(corps);
  }

  function rafraichir(cfg) {
    const d = dimensions(cfg);

    ecrire('dim', millimetres(d.largeur) + ' ' + FOIS + ' ' + millimetres(d.hauteur)
                  + ' ' + FOIS + ' ' + millimetres(d.profond) + ' mm');
    ecrire('modules', String(cfg.colonnes * cfg.rangees));
    ecrire('acier', ACIERS[cfg.acier].nom);
    ecrire('tablette', TABLETTES[cfg.tablette].nom);
    ecrire('lien', lienPartage(cfg));

    /* On remplace l'INTÉRIEUR du SVG, pas le SVG. L'élément garde donc son
       `viewBox`, ses classes et sa place dans la grille, et il n'y a pas de
       clignotement d'un nœud remplacé. */
    dessin.innerHTML = interieur(cfg);

    if (devis) devis.setAttribute('href', sujetDevis(cfg));
  }


  /* ── copier le lien ──────────────────────────────────────────────────
   *
   * DEUX CHEMINS, PARCE QUE LE PREMIER N'EST PAS TOUJOURS LÀ.
   *
   * `navigator.clipboard` demande un contexte sécurisé. En HTTPS et en
   * localhost il répond ; servi en HTTP clair sur une adresse de réseau
   * local — exactement ce qu'on fait pour mesurer sur un téléphone — il est
   * absent. On sélectionne alors le texte et on le DIT, au lieu d'afficher
   * « Lien copié » sur un presse-papiers qui n'a rien reçu.
   */

  let effacement = 0;

  function dire(texte) {
    if (!confirmation) return;
    confirmation.textContent = texte;
    clearTimeout(effacement);
    effacement = setTimeout(() => { confirmation.textContent = ''; }, 4000);
  }

  if (bouton && lien) {
    bouton.addEventListener('click', async () => {
      const valeur = lien.value;
      try {
        if (!navigator.clipboard) throw new Error('pas de presse-papiers');
        await navigator.clipboard.writeText(valeur);
        dire('Lien copié');
      } catch (e) {
        lien.focus();
        lien.select();
        dire('Lien sélectionné, à copier');
      }
    });
  }


  /* ── la toile 3D, posée à l'exécution ────────────────────────────────*/

  let toile = null, pied = null;

  function creerToile() {
    if (toile) return toile;
    toile = document.createElement('canvas');
    toile.id = 'scene';
    toile.tabIndex = 0;
    toile.setAttribute('role', 'img');
    toile.setAttribute('aria-label',
      'Vue en trois dimensions de l' + String.fromCharCode(8217) + 'étagère.'
      + ' Faites glisser horizontalement, ou employez les flèches gauche et droite,'
      + ' pour la faire tourner. Le récapitulatif en texte, plus bas, donne la'
      + ' même configuration.');
    vue.append(toile);
    return toile;
  }

  function retirerToile() {
    if (toile) { toile.remove(); toile = null; }
    if (pied) { pied.remove(); pied = null; }
    vue.removeAttribute('data-vue');
  }

  /* Les trois distances et l'aide à la rotation. Elles n'ont de sens que
     s'il y a une caméra ; elles arrivent donc avec elle et partent avec. */
  function poserPied(pilote) {
    if (pied) return;
    pied = document.createElement('div');
    pied.className = 'vue-pied';

    const aide = document.createElement('p');
    aide.textContent = 'Glissez pour tourner. L' + String.fromCharCode(8217) + 'étagère reste droite.';
    pied.append(aide);

    const groupe = document.createElement('fieldset');
    groupe.className = 'groupe';
    const titre = document.createElement('legend');
    titre.className = 'etiquette';
    titre.textContent = 'Distance';
    const rang = document.createElement('div');
    rang.className = 'choix';

    for (const [cle, libelle] of DISTANCES) {
      const l = document.createElement('label');
      const c = document.createElement('input');
      c.type = 'radio'; c.name = 'distance'; c.value = cle;
      c.checked = cle === 'ensemble';
      const s = document.createElement('span');
      s.textContent = libelle;
      l.append(c, s);
      rang.append(l);
      c.addEventListener('change', () => { if (c.checked) pilote.vue.cadrer(cle); });
    }

    groupe.append(titre, rang);
    pied.append(groupe);
    vue.append(pied);
  }

  function scene3dActive(pilote) {
    vue.setAttribute('data-vue', '3d');
    poserPied(pilote);

    /* PERDRE LE CONTEXTE EST UN CAS RÉEL, PAS UNE HYPOTHÈSE.
       Un pilote mobile qui se réinitialise, un onglet en arrière-plan trop
       longtemps, et la toile devient un rectangle vide. L'élévation est
       toujours là, à jour : on y revient, et on le dit. */
    if (toile) {
      toile.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        retirerToile();
        dire('Vue 3D interrompue, élévation rétablie');
      }, { once: true });
    }
  }


  /* ── le branchement ──────────────────────────────────────────────────*/

  etat.ecouter((cfg) => { cocher(cfg); rafraichir(cfg); });

  const depart = etat.valeur;
  cocher(depart);
  rafraichir(depart);

  return { creerToile, retirerToile, scene3dActive };
}
