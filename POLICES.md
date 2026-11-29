# LES POLICES DE PLI

> Session A, livrable 3. Trois familles, trois rôles, **51,6 Ko livrés** pour
> un budget de 60. Tous les poids ci-dessous sont mesurés après
> sous-ensemblage, pas estimés.

---

## Les trois faces livrées

| Fichier | Famille | Rôle | Poids |
|---|---|---|---|
| `space-grotesk-600-700.woff2` | Space Grotesk, variable `wght 600..700` | display et h2 | **18 640 o** |
| `inter-tight-400.woff2` | Inter Tight 400 | corps | **19 408 o** |
| `space-mono-400.woff2` | Space Mono 400 | chiffres, dimensions, étiquettes | **14 820 o** |
| | | **total** | **52 868 o — 51,6 Ko** |

Les trois sont sous **SIL Open Font License**, prises dans `google/fonts`,
dont le chemin `ofl/` atteste la licence. Les trois `OFL-*.txt` sont livrés
à côté des fichiers.

**Trois familles, et c'est la norme du §6 de la méthode**, pas une entorse :
display, texte, mono. Le site du studio en retient deux parce que son propre
brief le demande ; ici le monospace tabulaire n'est pas un ornement — il
compose des dimensions qui changent à chaque clic, et qui ne doivent pas
danser d'un caractère à l'autre.

---

## La décision qui s'est mesurée : variable ou statique

Le répertoire §3.15 impose de mesurer le coût d'un axe avant de le retenir.
Space Grotesk porte `wght 300..700` ; la page a besoin de **600 et 700**.

Sous-ensemblé au répertoire français (144 caractères), en woff2 :

| Voie | Poids | |
|---|---|---|
| Variable, bornée à `wght 600..700` | **18 640 o** | **retenue** |
| Deux instances statiques, 600 + 700 | 24 084 o | — |
| *(pour référence : une seule statique 700)* | *11 800 o* | — |

**La variable gagne de 5 444 octets, soit 22,6 %.** Le second poids coûte
6 840 octets en axe, contre 12 284 en fichier séparé.

**Et ce résultat est l'inverse de celui du site du studio**, où l'axe `wdth`
de Bricolage Grotesque coûtait 28,5 Ko et perdait largement contre deux
instances fixes. Même question, même méthode, réponse opposée — c'est
exactement pourquoi la règle dit de mesurer et non de se souvenir. Un axe
étroit entre deux graisses voisines est bon marché ; un axe de chasse sur
toute sa plage ne l'est pas.

---

## Un défaut de couverture, mesuré et à respecter

Le `cmap` des trois faces a été vérifié, pas supposé :

| | Accents français | Ponctuation | `U+00A0` | `U+202F` |
|---|---|---|---|---|
| Space Grotesk | tous | toute | oui | **absent** |
| Inter Tight | tous | toute | oui | oui |
| Space Mono | tous | toute | oui | **absent** |

**L'espace fine insécable `U+202F` manque dans Space Grotesk et Space Mono.**
La typographie française la demande devant `;`, `!` et `?`.

**La règle qui en découle :** aucune de ces trois ponctuations dans une
chaîne composée en Space Grotesk ou en Space Mono — titres, étiquettes,
dimensions. Si l'une devient nécessaire, employer `U+00A0`, que les trois
possèdent.

À ce jour la copy respecte cette contrainte sans effort : aucun titre ni
aucune étiquette ne porte de ponctuation haute. C'est vérifié, pas espéré —
et c'est à revérifier si la copy change.

---

## Ce qui reste ouvert

- **Le préchargement n'est pas décidé.** Il se décidera en session B, quand
  on saura ce qui est réellement peint au premier écran. Précharger les trois
  reviendrait à n'en prioriser aucune.
- **L'interlettrage du display n'est pas calculé.** Le brief pose `-0.03em`.
  Le site du studio calcule le corps de son titre à la pleine chasse de la
  mesure ; ici l'échelle est petite et volontairement fixe, donc la question
  ne se pose peut-être pas. À trancher en session B, avec une mesure.
