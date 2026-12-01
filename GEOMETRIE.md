# LA GÉOMÉTRIE DE PLI

> Session A, livrable 4. **Ce document n'invente rien.** Les nombres et les
> mécanismes qui suivent sont extraits du code qui tourne depuis
> septembre. Ils étaient justes et raisonnés ; ils n'étaient simplement nulle
> part en dehors de commentaires.
>
> Les réécrire « à neuf » les aurait fait diverger du code — exactement le
> motif que la méthode nomme au §6.

---

## 1. LES COTES

`COTES`, dans `src/cotes.js`. **Ce sont des dimensions de meuble réel, pas
des unités arbitraires** — et c'est la décision qui gouverne tout le reste :
la caméra, les lumières et les ombres se règlent une fois pour toutes si
l'échelle est vraie.

| Cote | Valeur | Réel | Ce que c'est |
|---|---|---|---|
| `largeur` | 0,40 | **400 mm** | largeur d'une case |
| `hauteur` | 0,36 | **360 mm** | hauteur d'une case, flanc compris |
| `profond` | 0,28 | **280 mm** | profondeur du meuble |
| `tole` | 0,006 | 6 mm | épaisseur de la tôle |
| `tablette` | 0,018 | **18 mm** | chêne massif |

**L'épaisseur de tôle est le seul nombre qui ment, et il ment exprès.**
L'acier réel fait 4 mm. À 4 mm et à la distance de caméra employée, l'arête
disparaît : on ne voit plus que le bois, et le procédé — qui est tout le
sujet — devient invisible. 6 mm est l'épaisseur minimale à laquelle l'arête
se lit. **C'est une licence de représentation, pas une erreur**, et elle est
écrite ici pour qu'elle ne soit pas « corrigée » un jour par quelqu'un qui
aurait lu la fiche produit.

### Ce qui s'en déduit

```
HAUT_FLANC    = hauteur − tole      = 0,354   le flanc monte jusqu'au haut
                                              de la case, moins la base
LARG_TABLETTE = largeur − 2 × tole  = 0,388   retrait d'une épaisseur de
                                              chaque côté
```

**Le retrait de la tablette est un détail de dessin, et il porte le
propos.** On voit l'arête d'acier de chaque côté du bois : c'est ce qui dit
« inséré » plutôt que « posé ».

---

## 2. LES DIMENSIONS DU MEUBLE

Calculées, jamais écrites à la main — `cotes.js`, fonction `dimensions()` :

```
largeur  = colonnes × 400 mm
hauteur  = rangées  × 360 mm
profond  = 280 mm                 (fixe : la largeur de tôle avant pliage)
```

Avec les bornes de `src/config.js` — colonnes 1 à 5, rangées 2 à 6 :

| | Minimum | Défaut (3 × 4) | Maximum |
|---|---|---|---|
| Largeur | 400 mm | **1 200 mm** | 2 000 mm |
| Hauteur | 720 mm | **1 440 mm** | 2 160 mm |
| Modules | 2 | **12** | 30 |

Le maximum de 30 modules n'est pas un choix de cadrage : c'est
`BORNES.colonnes.max × BORNES.rangees.max`, et c'est aussi le plafond de
modules du brief. Les deux coïncident parce que les bornes ont été posées
pour ça.

**225 compositions** = 5 choix de colonnes × 5 de rangées × 3 aciers × 3
essences.

> **Correction du 30 novembre.** La session A avait écrit **270**, soit
> `5 × 6 × 3 × 3`. Ce produit est juste pour le PLAFOND DE MODULES, qui est
> `max × max` ; il a été repris tel quel pour les compositions, qui demandent
> le nombre de CHOIX. Rangées va **de 2 à 6** : cinq choix, pas six. Une
> cause d'emprunt, dans un projet qui a la règle écrite — et aucun outil ne
> recalculait ce nombre, alors que la phrase disait qu'il se recalculait.
>
> Il est désormais écrit dans `index.html` avec un `data-pli`, et
> `outils/verifier.mjs` le recalcule depuis `config.js` à chaque contrôle.

---

## 3. UN MODULE EST UNE TÔLE PLIÉE DEUX FOIS

Le procédé de PLI : la matière n'est ni coupée ni soudée, elle est repliée
sur elle-même. Le modèle le reproduit littéralement — **quatre pièces, dont
trois sont la même tôle** :

| Pièce | Matériau | Rôle |
|---|---|---|
| `base` | acier | le fond de la case, à plat |
| `flancG` | acier | le flanc gauche, replié vers le haut |
| `flancD` | acier | le flanc droit, replié vers le haut |
| `tablette` | bois | le plateau, inséré entre les flancs |

### Où tombe l'origine de chaque pièce, et pourquoi

C'est la décision la plus importante du fichier, et elle ne se voit pas :

```
base      centrée — elle ne tourne pas
flancG    origine sur l'arête gauche, la pièce part vers −x
flancD    origine sur l'arête droite, la pièce part vers +x
tablette  centrée
```

**L'origine d'un flanc EST la ligne de pli.** Plier devient alors une simple
rotation autour de Z, sans jamais toucher un sommet.

Une géométrie centrée obligerait à composer une translation avec chaque
rotation, à chaque image, pour chaque module. Trente modules, soixante
flancs, soixante compositions de matrices par image — pour un résultat
identique à l'écran.

---

## 4. QUATRE APPELS DE DESSIN, QUEL QUE SOIT LE NOMBRE DE MODULES

Un `InstancedMesh` par pièce — base, flanc gauche, flanc droit, tablette —
et chaque module n'est qu'une matrice dans ces quatre tableaux.

**Trente modules coûtent quatre appels, pas cent vingt**, et ce chiffre ne
bouge pas quand la configuration grandit. Le budget du brief en autorise
cinquante.

Deux réglages qui accompagnent ce choix, et dont la raison est écrite dans
le code :

- `instanceMatrix.setUsage(DynamicDrawUsage)` — les matrices sont réécrites
  souvent, à chaque pli.
- `frustumCulled = false` — **la boîte englobante bouge à chaque pli.**
  Laisser le moteur l'évaluer ferait disparaître des modules au milieu de
  leur propre animation.

---

## 5. CE QUI RESTE OUVERT SUR LA GÉOMÉTRIE

**Le haut du meuble n'est pas fini.** Les flancs de la rangée supérieure
montent sans rien porter. C'est cohérent avec le modèle — la tablette est au
bas de chaque case — mais ça se voit. Deux réponses possibles, et aucune
n'est tranchée : une tablette de couronnement, ou des flancs plus courts en
dernière rangée.

C'est le résidu déclaré du projet, et il est au planning de la session C.
