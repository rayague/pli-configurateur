# COPY — PLI · CONFIGURATEUR

> Session A, livrable 2. Texte intégral des cinq sections, en français.
> Aucun texte de remplissage. Les longueurs ci-dessous sont les longueurs
> réelles : ce sont elles qui décident des retours à la ligne, donc de
> l'échelle typographique.
>
> **Règle des chiffres.** Les dimensions affichées sont *calculées* par
> `src/module.js` à partir des cotes réelles — elles ne sont jamais écrites
> à la main. Tout autre nombre qui apparaîtrait dans cette page doit venir
> d'une mesure, et sa source être écrite sous lui.
>
> **Le prix est absent, et c'est délibéré.** Le brief annonce « prix
> estimatif » affiché en permanence. Aucun tarif n'est validé, et inventer
> un prix sur un site de fabricant est pire qu'un prix absent. Voir la
> section 05 et la liste des résidus en fin de document.

---

## EN-TÊTE DU DOCUMENT

**Titre de l'onglet**
PLI — étagères en acier plié, composées à la demande

**Description**
Fabricant français de mobilier modulaire en acier plié et chêne massif.
Composez votre étagère, tournez autour, partagez le lien de votre
configuration.

---

## 01 · HERO

*L'étagère au centre, configuration par défaut, déjà pliée. Le titre en
surimpression sur la scène.*

**Titre (h1)**

> On voit ce qu'on plie.

**Sous-titre**

> PLI fabrique des étagères en acier plié et chêne massif, dans un atelier de
> Franche-Comté. Pas de revendeur, pas de stock : chaque meuble est plié à la
> commande.

**Bouton principal** → `Composer la vôtre` (ancre vers le configurateur)

**Ligne discrète sous le bouton**

> De une à cinq colonnes, de deux à six rangées, trois aciers, trois
> essences. 225 compositions.

*Le nombre 225 est le produit des bornes déclarées dans `src/config.js` —
5 choix de colonnes × 5 de rangées × 3 aciers × 3 essences. La session A y
avait écrit 270, en reprenant `5 × 6`, qui est la bonne factorisation du
plafond de modules et non des compositions — rangées va de 2 à 6. Il est
maintenant porté par un `data-pli` et recalculé par `outils/verifier.mjs` :
il se recalcule pour de bon, au lieu de l'annoncer.*

---

## 02 · LE CONFIGURATEUR

*Le cœur de la page. Scène sombre, panneau clair. Sur téléphone, la scène
occupe le haut et le panneau glisse depuis le bas.*

**Titre de section (h2)** → Composez

**Phrase d'entrée**

> Chaque changement est immédiat. Il n'y a pas de bouton « appliquer », pas
> de chargement, et rien ne bouge tant que vous n'agissez pas.

### Les quatre paramètres

**Légende du groupe 1** → `Colonnes`
**Aide** → De 1 à 5. Chaque colonne ajoute 40 cm de largeur.

**Légende du groupe 2** → `Rangées`
**Aide** → De 2 à 6. Chaque rangée ajoute 36 cm de hauteur.

**Légende du groupe 3** → `Acier`
**Valeurs** → `Noir` · `Blanc cassé` · `Rouge de repérage`
**Aide** → Thermolaqué mat. Le rouge est celui des repères d'atelier.

**Légende du groupe 4** → `Tablettes`
**Valeurs** → `Chêne` · `Frêne` · `Acier`
**Aide** → Bois massif 18 mm, ou tôle pliée comme la structure.

### Le récapitulatif, affiché en permanence

> **Dimensions** — `L × H × P` en millimètres, calculées
> **Modules** — le nombre de cases
> **Acier** — la finition choisie
> **Tablettes** — l'essence choisie

*Ces quatre lignes sont la configuration en texte. Elles existent même si la
3D ne démarre pas, et ce sont elles qui partent dans le devis.*

**Note sous le récapitulatif**

> Profondeur fixe : 280 mm. C'est la largeur de la tôle avant pliage.

### La manipulation

**Aide à la rotation** → Glissez pour tourner. L'étagère reste droite.

*La rotation est contrainte à l'axe vertical : l'objet ne peut pas se
retrouver à l'envers. Trois distances, pas de zoom libre.*

**Les trois distances** → `Ensemble` · `Le pli` · `La fixation`

---

## 03 · LE PLI

*Sortie du configurateur. Un module isolé, en gros plan, qui se plie en
boucle lente au défilement — le seul endroit de la page où le mouvement est
lié au scroll.*

**Titre (h2)** → Ni coupé, ni soudé

**Corps**

> L'acier plié est un procédé où la matière n'est pas assemblée : elle est
> repliée sur elle-même. Une seule tôle part à plat, passe sous la presse, et
> ressort portante. La forme naît d'un geste, pas d'un montage.
>
> C'est aussi pour ça qu'un module n'a pas de vis apparente : il n'y a rien à
> visser. Les flancs sont la tôle, pliée deux fois.

### Les trois annotations

**1 · La tôle**
> Acier de 4 mm, découpé à plat. Une seule pièce par module.

**2 · Le pli**
> Deux plis à 90°. La ligne de pli est l'axe autour duquel la pièce tourne —
> dans l'atelier comme dans cette page.

**3 · La fixation**
> La tablette vient en retrait de l'épaisseur des flancs. On voit l'arête
> d'acier de chaque côté du bois : c'est ce qui dit « inséré » plutôt que
> « posé ».

---

## 04 · L'ATELIER — la section nue

*Une phrase, en grand, sur fond clair. Rien d'autre. Un seul mouvement : une
montée de 20 px.*

> Chaque étagère est pliée à la commande.
> Il n'y a pas de stock.

*Aucune image, aucun chiffre, aucun bouton. La section tient par le vide
autour d'elle. Si quelque chose vient s'y ajouter, c'est le signal d'arrêt.*

---

## 05 · DEMANDER UN DEVIS

**Titre (h2)** → Votre composition

**Corps**

> Le lien ci-dessous contient votre configuration. Envoyez-le, mettez-le en
> favori, rouvrez-le demain : vous retrouverez exactement cette étagère.

**Le récapitulatif** — *repris à l'identique de la section 02, dimensions
comprises.*

**Le lien de partage**

> Champ en lecture seule, sélectionnable, avec un bouton `Copier le lien`.
> Confirmation : `Lien copié`.

**Bouton principal** → `Demander un devis`

**Ligne sous le bouton**

> Nous répondons sous deux jours ouvrés, avec le prix de votre composition et
> le délai de fabrication.

*« Deux jours ouvrés » est un engagement commercial, pas une mesure. Il doit
être confirmé par PLI avant mise en ligne — voir les résidus.*

**Coordonnées**

> atelier@pli-mobilier.fr
> Franche-Comté — visite sur rendez-vous

---

## PIED DE PAGE

> PLI · mobilier modulaire en acier plié
> Space Grotesk, Inter Tight et Space Mono, sous licence SIL Open Font.

---

## CE QUI N'EST PAS ÉCRIT, ET POURQUOI

- **Aucun prix.** Le brief annonce un « prix estimatif » affiché en
  permanence. Aucun tarif n'est validé, et un prix inventé sur un site de
  fabricant engage le client. La place est prévue dans le récapitulatif ; la
  ligne reste vide tant que PLI n'a pas donné sa grille. **C'est un écart au
  brief, déclaré, pas un oubli.**
- **Aucun délai de fabrication chiffré**, pour la même raison. « Sous deux
  jours ouvrés » porte sur la réponse au devis, pas sur la fabrication, et
  doit être confirmé.
- **Aucun nom de personne.** Contrainte permanente du studio.
- **Aucune photo d'atelier.** Le brief n'en prévoit pas, et une photo de
  banque d'images détruirait le registre en une image.
- **Aucun avis client, aucun logo de presse.** Rien qui ne soit vérifiable.
