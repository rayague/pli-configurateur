# PLI — configurateur

Configurateur produit en 3D temps réel pour **PLI**, fabricant de mobilier
modulaire en acier plié et chêne massif. Une page, mobile d'abord.

Troisième projet vitrine du studio **Pineapple Effect**.

> **En cours.** Fin de session B : la page complète existe — les cinq
> sections, le configurateur, le récapitulatif, le lien de partage — et elle
> fonctionne sans WebGL. Restent le pli animé, la section nue en mouvement,
> Lenis et la signature, en session C.

---

## Ce que ce projet doit prouver

Les deux vitrines précédentes sont des documents qu'on fait défiler : le
visiteur subit le rythme. **Celui-ci est piloté.** Il assemble, choisit,
tourne autour, et repart avec un lien qui contient sa configuration.

Trois compétences qu'aucune page qui défile ne démontre : la gestion d'état,
la performance sous interaction — tenir 60 im/s pendant qu'un utilisateur
fait tourner un objet est plus dur qu'au défilement, parce que le défilement
est prévisible et l'utilisateur non — et la 3D temps réel.

---

## Les deux décisions qui évitent le naufrage

Un WebGL moyen se repère instantanément, et entrer en comparaison directe
avec des studios qui ont dix ans d'avance est perdu d'avance. Deux
contraintes désamorcent ça.

**Géométrie simple.** Pas de chaussure, pas de flacon : de l'organique, c'est
six mois d'apprentissage. Une étagère en acier plié, ce sont des boîtes et
des plans. Toute la beauté vient de la lumière et des matériaux.

**Géométrie générée dans le code.** Aucun fichier de modèle — pas de glTF,
pas de Blender. La configuration est littéralement une boucle qui construit
des boîtes. On gagne six semaines d'apprentissage 3D, le résultat est plus
léger que n'importe quel modèle importé, et le produit devient paramétrique
par nature : changer une dimension ne demande aucun ré-export.

---

## La règle qui commande tout

> **Rien ne bouge tant que l'utilisateur n'agit pas.**

Pas de rotation automatique, pas de caméra qui dérive. C'est le tic numéro un
des configurateurs, et il vole le contrôle au visiteur — l'inverse exact de
ce que ce projet doit prouver.

Et son corollaire, qui gouverne le configurateur :

> **Ce qui ne change pas ne rebouge pas.**

Chaque module garde son propre état de pli. Ajouter une colonne plie les
nouveaux modules et ne touche pas aux autres. Un configurateur qui rejoue
toute la scène à chaque clic est fatigant, paraît lent même quand il est
rapide, et empêche de comparer deux configurations voisines.

---

## L'interface est le configurateur. La 3D n'en est qu'une vue.

C'est l'inverse de l'ordre habituel. Un configurateur se construit presque
toujours autour de sa scène : la 3D démarre, puis on lui accroche des
commandes. Le visiteur dont la carte graphique refuse le contexte WebGL se
retrouve alors devant un cadre vide, et il ne peut pas acheter.

Ici l'état vit dans de vrais `<input type="radio">` et dans l'adresse de la
page. Trois conséquences, et chacune se vérifie :

**Le meuble est dessiné deux fois, à partir des mêmes cotes.** Une élévation
cotée en SVG, et la scène 3D. L'élévation est écrite dans `index.html` pour
la configuration par défaut : elle s'affiche **sans WebGL, et même sans
JavaScript**. `outils/verifier.mjs` la recalcule depuis `src/dessin.js` et
refuse la page si elle a dérivé.

**Le moteur 3D ne se télécharge que s'il sert.** `src/main.js` — donc
Three.js — est importé dynamiquement, après un test de contexte. Un visiteur
sans WebGL ne reçoit jamais ce morceau.

**Rien n'est masqué en CSS en attendant un script.** La toile 3D, l'aide à la
rotation et les trois distances n'existent pas dans le document : elles sont
créées à l'exécution, quand et seulement quand un contexte répond. Une page
dont le CSS cache ce qu'un script doit montrer est une page vide pour qui
n'exécute pas le script.

---

## Ce qui est mesuré, pas estimé

Tous les chiffres de ce tableau sont recalculés par `outils/verifier.mjs`,
qui échoue si l'un d'eux a dérivé depuis son commit.

| Poste | Mesure | Budget |
|---|---|---|
| Poids total livré | **215,6 Ko** | 400 Ko |
| Premier chargement, sans WebGL | **64,0 Ko** | — |
| Morceau 3D, différé | **145,8 Ko** | — |
| Les trois polices sous-ensemblées | **51,6 Ko** | 60 Ko |
| Cadence pendant la rotation | **60,0 im/s**, 5 passes | 60 im/s |
| Appels de dessin | **4**, quel que soit le nombre de modules | 50 |
| Anciens modules déplacés à l'ajout d'une colonne | **0** | 0 |
| Modules repliés au changement de finition | **0** | 0 |
| `requestAnimationFrame` en vol au repos | **0** | 0 |
| Débordement horizontal à 320, 390, 768 et 1440 px | **0** | 0 |
| Cibles tactiles sous 44 px | **0** | 0 |
| Textes masqués sans JavaScript | **0** | 0 |

**La cadence se lit avec son nombre de passes, et avec son plafond.**
60,0 im/s pendant la rotation, sur un écran 390 × 844 avec le fil principal
ralenti d'un facteur 4 — soit **100 % de ce que ce navigateur délivre au
mieux**. Le coût de la rotation est de 0,0 im/s, sous la dispersion de 0,4 :
règle 7, ce n'est pas un petit effet, c'est aucun effet mesurable. Trois
passes avaient déjà suffi à faire mentir une conclusion sur ce projet ; on en
fait cinq, et `outils/cadence.mjs` refuse d'en faire moins de trois.

Et ce que ce relevé **ne dit pas** : l'émulation ralentit un processeur. Une
scène 3D dépend du GPU, de la mémoire et de la chauffe, qu'elle ne reproduit
pas. C'est une borne, pas une promesse de téléphone réel — la mesure sur un
vrai appareil est au planning de la session C.

**Le premier chargement pèse moins du tiers du total.** C'est la seule preuve
chiffrée derrière « la page vaut seule » ; sans elle, c'est une opinion. Le
contrôle ne classe pas les morceaux sur leur nom mais sur ce que
`dist/index.html` cite : un morceau chargé à l'exécution n'y figure pas.

**Quatre appels de dessin.** Un `InstancedMesh` par pièce — base, flanc
gauche, flanc droit, tablette — et chaque module n'est qu'une matrice dans
ces quatre tableaux. Trente modules coûtent quatre appels, pas cent vingt, et
ce chiffre ne bouge pas quand la configuration grandit.

**Le pli est une rotation d'instance.** Les géométries de flanc sont
translatées pour que leur origine *soit* la ligne de pli. Plier devient une
rotation autour de Z, sans jamais toucher un sommet.

**Le rendu n'existe pas au repos.** Pas de boucle infinie : `demander()`
programme une image, et trois demandes consécutives n'en programment qu'une.
Un configurateur immobile ne doit consommer aucun processeur — c'est trois
lignes de plus, et presque personne ne le fait.

---

## L'état est dans l'URL

```
?c=3&r=4&a=noir&t=chene
```

Une configuration qui ne vit que dans la mémoire de l'onglet est un
brouillon. Celle-ci s'envoie par message, se met en favori, se rouvre le
lendemain intacte — **avec ou sans WebGL**, et le contrôle le vérifie dans
les deux cas.

**Et tout ce qui vient de l'URL est suspect.** Une adresse se modifie à la
main, se tronque au copier-coller, se fait mal encoder par une messagerie.
Chaque valeur est donc bornée ou remplacée par son défaut :

| Entrée | Résultat |
|---|---|
| `?c=999&r=-4` | 5 colonnes, 2 rangées |
| `?c=abc` | les défauts |
| `?a=chrome&t=marbre` | noir, chêne |
| *(rien)* | les défauts |

La page s'ouvre toujours sur quelque chose de valide.

**225 compositions**, et non 270 : 5 choix de colonnes × 5 de rangées × 3
aciers × 3 essences. Rangées va de 2 à 6, ce qui fait cinq choix et non six.
Le produit `5 × 6` est juste pour le *plafond de modules* — max × max — et il
avait été repris tel quel pour les compositions. Le nombre est maintenant
écrit dans `index.html` avec un `data-pli`, et recalculé à chaque contrôle.

---

## Lancer le projet

```bash
npm install
```

```bash
npm run dev
```

Les quatre contrôles. Aucun ne passe en vert sur ce qu'il ne sait pas
mesurer : il le déclare.

```bash
npm run build && node outils/verifier.mjs
node outils/contraste.mjs
node outils/signature.mjs
node outils/cadence.mjs
```

`verifier.mjs` lance un navigateur sans fenêtre et **échoue si la page est
injoignable** — pour n'en faire que la moitié statique, il faut l'écrire :
`--sans-navigateur`. `--poser` réécrit l'élévation et les nombres qui ont
dérivé, au lieu de se contenter de les signaler.

---

## Pile technique

`Vite` · `HTML/CSS/JS vanilla` · `Three.js` · `GSAP` · `Lenis`

Three.js uniquement pour la scène. Pas de React Three Fiber : pas de React
dans le projet.

| Module | Rôle | Importe `three` |
|---|---|---|
| `src/cotes.js` | les cotes, les finitions, les dimensions annoncées | non |
| `src/config.js` | l'état, son encodage dans l'URL, et sa validation | non |
| `src/dessin.js` | l'élévation cotée en SVG | non |
| `src/interface.js` | les commandes, le récapitulatif, le partage | non |
| `src/page.js` | le point d'entrée, et le test de contexte WebGL | non |
| `src/module.js` | géométrie générée, les quatre `InstancedMesh`, le pli | **oui** |
| `src/scene.js` | caméra, lumières, rendu à la demande, rotation à la main | **oui** |
| `src/main.js` | ce qui se plie — chargé dynamiquement | **oui** |

La colonne de droite n'est pas décorative : c'est elle qui décide du poids du
premier chargement. Tant que `config.js` et `interface.js` importaient
`module.js`, le graphe tirait Three.js dans le morceau d'entrée et un
visiteur sans WebGL payait 123,6 Ko gzip pour rien. Les cotes et les
finitions sont donc dans `cotes.js`, qui n'importe rien, et `module.js` ne
les ré-exporte pas — un seul chemin d'importation pour une seule donnée.

La rotation est écrite à la main plutôt qu'avec `OrbitControls` : celui-ci
donnerait la rotation libre, le zoom à la molette et le déplacement au clic
droit — trois libertés dont ce produit n'a pas besoin, et qui permettent de
mettre l'étagère à l'envers.

---

## Une note sur la mesure

Une première sonde automatisée a conclu que la cascade d'apparition était
cassée. Elle ne l'était pas : **Chrome sans fenêtre étrangle
`requestAnimationFrame` à deux images par seconde**, mesuré. La sonde
mesurait le navigateur, pas le produit — et son verdict « 0 image rendue au
repos » était un faux positif pour la même raison.

Elle avance maintenant la timeline GSAP au lieu de l'attendre, et compte les
`requestAnimationFrame` **programmés** plutôt que les images rendues. C'est
exactement ce que le rendu à la demande promet : ne rien demander quand rien
ne change.

Le même motif a frappé le contrôle de mise en page. Sa recherche du coupable
d'un débordement comparait chaque boîte à `innerWidth` — qui **grandit avec
le débordement** : à 320 px émulés, une boîte à 120 % de large le fait
répondre 362. Le contrôle voyait bien qu'il y avait débordement et ne
trouvait personne à nommer. La référence est maintenant `clientWidth`, qui ne
bouge pas, et quand le coupable reste introuvable le relevé le dit au lieu de
laisser croire qu'il a regardé.

---

## Ce qui reste

- **Session C** — le pli à 400 ms et seuls les modules concernés, le haut du
  meuble, Lenis, les animations hors 3D, la signature en dernier, la cadence
  sur un vrai téléphone, le déploiement.

Un défaut visible dès maintenant : **le haut du meuble n'est pas fini.** Les
flancs de la rangée supérieure montent sans rien porter. C'est cohérent avec
le modèle — la tablette est au bas de chaque case — mais ça se voit. Il
faudra une tablette de couronnement, ou des flancs plus courts en dernière
rangée. C'est le résidu déclaré du projet, et il est au planning de la
session C.

Et deux écarts au brief, déclarés : **aucun prix** n'est affiché tant que PLI
n'a pas donné sa grille, et **le titre de la page ne se superpose pas à
l'objet**.

Le second mérite sa vraie raison, parce qu'une première version de ce README
en donnait une fausse : *« un texte posé sur une image rendue a un contraste
qu'on ne peut pas mesurer »*. **C'est faux.** Le studio l'a fait — son
`outils/contraste-fond.mjs`, au tag `avant-la-refonte`, résout par dichotomie
le plafond de luminance d'un fond animé, acte par acte. Et ici ce serait plus
simple encore : `outils/verifier.mjs` pilote déjà un navigateur, il suffirait
d'échantillonner la boîte du titre dans la capture.

La vraie raison est **le coût, et ce qui le rend différent du cas du studio :
un des axes est piloté par le visiteur.** Le fond du studio traverse sept
actes, et c'est le studio qui en a la liste. Ici, la garantie devrait tenir
sur 225 configurations — chacune change la taille de l'objet, donc le recul
de la caméra et la silhouette — multipliées par un azimut **continu** que le
visiteur choisit en faisant tourner le meuble, et par les trois distances.
Mesurer une liste qu'on écrit soi-même et borner un continuum que quelqu'un
d'autre parcourt ne sont pas le même travail.

La solution retenue ne contourne pas la mesure : **elle supprime la
variable.** L'objet ne monte jamais dans la bande du titre, donc le titre est
toujours posé sur `--atelier` nu — 15,90:1, une paire d'aplats que
`outils/contraste.mjs` vérifie déjà avec les autres. La garantie la moins
chère est celle qui n'a plus de cas.
