# Modifications prévues pour Klyp

Ce document sert de journal de bord. Il sera mis à jour après chaque modification et pourra être transmis avec le projet à la personne qui fabriquera la version iPhone finale.

## Règle générale

Le fonctionnement principal de Klyp doit rester identique : accès à la galerie, tri garder/supprimer, corbeille et bilan. Les changements concernent surtout la rapidité, l’ergonomie et le design.

## À faire

### 1. Affichage rapide des photos iCloud

- Afficher d’abord une miniature légère, même si elle est moins nette.
- Ne pas attendre automatiquement le téléchargement de l’original iCloud.
- Permettre le tri et la suppression à partir de cette miniature.
- Prévoir éventuellement un affichage haute qualité seulement lorsque l’utilisateur le demande.
- Conserver la suppression et le tri par identifiant de photo.
- Point technique à étudier : demander une miniature à iOS/PhotoKit plutôt que charger directement l’original.
- Ajouter un bouton discret permettant de demander l’affichage de l’original en haute qualité.
- Tester l’apparence et le placement du bouton dans l’aperçu web ; tester son vrai chargement uniquement sur iPhone.
- Le bouton est ajouté localement comme un cercle translucide `HD` dans la barre supérieure de l’écran Trier, près de la corbeille.
- Un appui alterne entre la miniature rapide et la demande de l’original haute qualité.
- Le comportement réel de chargement iCloud reste à valider sur un iPhone après le build natif.

### État vide de l’écran Trier

- La barre supérieure reste visible même lorsqu’il n’y a aucune photo ou que l’accès à la galerie n’est pas encore autorisé.
- La zone centrale affiche une carte vide avec un message clair.
- Le bouton `Autoriser Photos` apparaît dans cette carte lorsque l’autorisation manque.

### Démarrage plus rapide

- Les métadonnées de la galerie et des albums sont maintenant conservées dans un cache local léger.
- Au prochain démarrage, la dernière galerie connue peut s’afficher immédiatement.
- Une actualisation de la galerie continue ensuite en arrière-plan pour détecter les nouvelles photos ou les suppressions.
- Les fichiers photo eux-mêmes ne sont pas copiés dans ce cache.

### Animation des boutons de tri

- Les boutons `Corbeille` et `Garder` utilisent maintenant le même départ de carte que le swipe manuel.
- La carte sort de l’écran avant que la décision soit enregistrée.
- La décision est validée à la fin de l’animation, afin d’éviter une disparition instantanée.

### 2. Bouton « Ajouter »

- Ajouter un bouton « Ajouter » discret ou peu visible dans l’interface.
- Définir ensemble son emplacement exact et son action avant de coder.

### 3. Bouton de suppression avec animation de swipe

- Quand l’utilisateur appuie sur le bouton Supprimer, la carte doit effectuer visuellement le même mouvement qu’un swipe vers la gauche.
- L’action de suppression doit être déclenchée après ou pendant cette animation, au lieu de disparaître immédiatement sans mouvement.
- Vérifier ensuite si le même principe doit aussi être appliqué au bouton Garder.

### 4. Écran « Bilan »

- Réduire la surcharge visuelle de l’écran actuel.
- Proposer une organisation plus claire et choisir la version avec l’utilisateur avant de modifier.
- Version choisie : remplacer la longue liste par des sphères de progression liquide regroupées par année.
- Les années sont affichées en grille ; l’année la plus récente est ouverte automatiquement.
- Un appui sur une année affiche ses mois sous forme de petites sphères liquides.
- La couleur est bleue pendant la progression et verte lorsque la période est entièrement triée.
- Le bouton `Réinitialiser le tri` est placé en haut de l’écran Bilan, avec la même confirmation qu’avant.

## En cours

- Modification 1 : affichage rapide des miniatures iCloud.
- Le module natif iOS et son branchement JavaScript sont écrits.
- La validation finale nécessite un build iOS et un test sur une vraie photo stockée dans iCloud.
- Modification 4 : première version du Bilan liquide codée localement.
- Les fonctionnalités et les calculs existants du Bilan n’ont pas été modifiés ; seul l’affichage a changé.

## Terminé

*Aucun changement fonctionnel n’est encore déclaré terminé avant validation sur un vrai iPhone.*

## Fichiers concernés par la modification 1

- `mobile/modules/klyp-photo-thumbnails/` : module iOS qui demande une image redimensionnée à PhotoKit et la met en cache.
- `mobile/src/lib/photoThumbnails.ts` : appel JavaScript optionnel vers le module natif.
- `mobile/src/components/MediaView.tsx` : affichage de la miniature, avec transition et solution de secours.

## Notes pour la livraison finale

- Tester les changements sur l’iPhone.
- Garder une liste des fichiers modifiés.
- Préparer un résumé simple des changements pour le frère qui effectuera le build iOS avec son compte Apple Developer.
- Ne pas modifier les réglages Apple, Expo ou les identifiants du projet sans validation préalable.
