# Cahier des charges — Application iOS **Klyp**

## 1. Objectif du produit
**Klyp** est une application mobile iPhone (en **français**, **mode portrait uniquement**) permettant de **trier rapidement ses photos et vidéos** par simple glissement (swipe), comme Tinder, avec un accès **direct, fluide et sans importation** à la galerie **Photos** de l'iPhone.

### Problème résolu
Les apps web / Safari sur iPhone ne peuvent pas lire la galerie Photos directement : elles obligent à importer les fichiers à la main, déclenchent le téléchargement complet depuis iCloud et nécessitent un raccourci Apple pour supprimer.
La version **React Native iOS** résout tout cela grâce à l'accès natif **PhotoKit** (`expo-media-library` ou équivalent).

---

## 2. Principes essentiels (règles non négociables)
1. **Zéro importation** : à l'ouverture, l'app demande une seule fois l'autorisation d'accéder à la galerie Photos, puis affiche directement tous les albums, photos et vidéos du téléphone.
2. **Fluidité maximale (iCloud)** : afficher immédiatement des **miniatures légères** sans attendre le téléchargement en qualité 100 % depuis iCloud pour afficher ou supprimer une photo.
3. **Mode portrait uniquement** : l'application ne pivote **jamais** en mode paysage, même si la rotation automatique est activée sur l'iPhone (`orientation: "portrait"`).
4. **Suppression réelle & sûre** : supprimer depuis la corbeille place les fichiers dans l'album natif **Supprimées récemment** de l'iPhone (30 jours pour récupérer en cas d'erreur, synchronisé iCloud).
5. **Confidentialité totale** : 100 % local sur l'appareil. Aucun compte, aucun serveur, aucun envoi de photos dans le cloud tiers, aucune publicité.
6. **Aucune fausse donnée** : aucune photo de démo préchargée.

---

## 3. Navigation & Écrans

L'app repose sur un **en-tête fixe** et une **barre de navigation inférieure** à 4 onglets (style verre liquide transparent, encoche animée sous l'onglet actif, hauteur ~74px) :
- **Accueil**
- **Trier**
- **Corbeille**
- **Bilan**

### En-tête fixe (sur TOUS les écrans)
- Logo **Klyp** aligné **à gauche**, **exactement à la même position et à la même taille** sur toutes les pages (ne jamais rétrécir ni centrer).
- Plein écran bord à bord (aucune bande blanche en haut sous l'heure/la batterie ; gérer les *safe areas* iPhone correctement en mode clair et sombre).
- Sur **Corbeille** et **Bilan**, afficher le titre de section à droite sur la même ligne.

---

### Écran 1 — **Accueil**
- Épuré et minimaliste (ne pas y mettre la grille d'albums).
- Grande prévisualisation de la **prochaine photo à trier** (ratio naturel, sans bandes floues).
- 3 boutons ronds en dessous en verre liquide transparent :
  - Gauche : **Réglages** (ouvre la feuille des paramètres).
  - Centre (plus grand) : **Play / Trier** (ouvre l'écran Trier).
  - Droite : **Corbeille** (passe en rouge pulsant si le seuil de rappel est atteint).
- 2 petites pilules utilitaires sous les boutons :
  - **Rappel corbeille** (`25`, `50` ou `150` médias avant rappel).
  - **Accès galerie** (`Complet` ou `Limité` selon la permission iOS).

---

### Écran 2 — **Trier** (cœur de l'app)
#### Barre supérieure (boutons ronds confortables, ~44px)
1. **Pilule date / filtre actif** : affiche la date/heure du média, ou le nom du filtre/album actif (ex. `Vidéos`, `Aujourd'hui`, `Vacances`).
2. **Dés (ordre)** : bascule en 1 tap entre **chronologique** et **aléatoire**.
3. **Dossier (à côté de la corbeille)** : ouvre la fenêtre **Utilitaires & Albums** (voir ci-dessous).
4. **Jauge Corbeille liquide** : icône corbeille dans une bulle ronde qui se remplit progressivement de liquide animé (vert → orange → rouge) selon le seuil choisi (`25` / `50` / `150`). Un appui ouvre la Corbeille.
5. **Croix (`×`)** : retourne à l'Accueil.

#### Fenêtre « Utilitaires & Albums » (ouverte depuis le bouton **Dossier** dans Trier)
Disposition en **grille 3 colonnes** de cartes verticales aux coins arrondis avec photo de couverture, icône/date en haut à gauche, titre en gras et compteur en dessous (inspirée de l'écran *Utilitaires* de Picnic) :
- **Bouton rapide en haut** : `Toutes les photos` (avec compteur restant).
- **Section `Récent`** :
  - `Aujourd'hui` (badge date ex. `DÉC. 22`)
  - `Hier` (badge date ex. `DÉC. 21`)
  - `7 derniers jours` (icône `•••`)
- **Section `Utilitaires`** :
  - `Mélanger` (icône dés, couverture floutée, tri aléatoire)
  - `Favoris` (icône cœur plein)
  - `Captures d'écran` (icône scan)
  - `Vidéos` (icône caméra)
  - `Photos` (icône image)
  - `Enregistrements` (icône enregistrement d'écran)
- **Section `Albums`** : tous les vrais albums de la galerie Photos de l'iPhone.
- **Comportement clé** : **dès qu'on appuie sur n'importe quelle carte ou album**, la fenêtre se ferme et **le tri démarre immédiatement sur cette sélection**.

#### Gestes & boutons de tri
- **Glisser à gauche** (ou bouton rouge **Corbeille**) : envoie le média dans la Corbeille de l'app (avec animation fluide de sortie + léger retour haptique + lueur rouge).
- **Glisser à droite** (ou bouton vert **Garder**) : marque le média comme **conservé** — **il disparaît immédiatement de l'app** et de la file de tri (il reste évidemment intact dans l'iPhone).
- **Bouton Annuler** (bleu, au centre) : annule la dernière décision (y compris un **Garder** accidentel).
- **Vidéos** : lecture fluide dans la carte avec bouton **Son / Muet**, **Play / Pause** et barre de progression. Afficher la première image tout de suite (pas d'écran noir).
- **Rappel de seuil** : lorsque la corbeille atteint `25`, `50` ou `150` médias (selon réglage), afficher une fenêtre discrète proposant **Ouvrir la corbeille** ou **Continuer**.

---

### Écran 3 — **Corbeille**
- **Une seule vue directe** (pas de double onglet *À vérifier / Supprimées*).
- En-tête : nombre de médias en attente et poids total (en Mo / Go).
- Bandeau d'alerte discret si le seuil est atteint.
- Barre d'outils : **Sélectionner** (multi-sélection avec barre flottante *Tout / Aucun / Garder / Supprimer*) et **Supprimer** (tout vider).
- **Grille 2 colonnes** de vignettes :
  - Appui sur une photo/vidéo : ouvre un aperçu plein écran (avec boutons **Garder** et **Supprimer**).
  - Bouton rond vert sur chaque carte : **Garder** (retire immédiatement de la corbeille et de l'app).
- **Confirmation avant suppression** : feuille en bas affichant le nombre de médias et les Mo/Go libérés → déclenche la suppression native dans **Supprimées récemment** de l'iPhone.

---

### Écran 4 — **Bilan**
- **Anneau de progression** (pourcentage trié + nombre total + espace libéré en Mo/Go).
- **3 compteurs** :
  - **Conservées** (en vert — garde le compte même si les photos conservées ne sont plus affichées dans l'app).
  - **Corbeille** (en rouge, cliquable vers Corbeille).
  - **Supprimées** (confirmées).
- **Progression par mois** avec barres horizontales.
- Bouton **Réinitialiser le tri** (efface l'historique local des décisions, ne supprime aucune photo de l'iPhone).

---

### Feuille **Réglages** (accessible depuis Accueil)
- **Apparence** : sélecteur `Clair` / `Sombre` / `Système`.
- **Rappel corbeille** : `25` / `50` / `150`.
- **Accès galerie** : rappel / bouton pour modifier l'autorisation Photos iOS (Complet / Limité).
- *(Dans la version finale iOS native, il n'y a plus besoin du guide de raccourci `KlypSupprimer` ni des boutons d'import manuel.)*

---

## 4. Direction artistique & Identité visuelle
- **Ambiance** : épurée, futuriste, style iOS **Liquid Glass** (boutons ~89 % transparents avec fin bord lumineux et léger relief — pas de boutons blancs opaques).
- **Fonds** :
  - **Mode clair** : blanc glacé frais (`#f8fbff → #eef5ff → #e4efff`).
  - **Mode sombre** : bleu nuit profond (`#091020 → #0d172b → #111f39`).
- **Décor** : bulles violettes douces placées en **diagonale** (haut-gauche et bas-droite) avec dégradé plat et relief très subtil *(pas d'effet boule 3D brillante)*.
- **Logo Klyp** (voir `public/klyp-mark.svg` et `src/components/KlypLogo.tsx`) :
  - **K** géométrique carré, soudé, coupé net à **45°** avec fine fente laser (~3px) : barre verticale **émeraude**, bras supérieur **cyan**, jambe inférieure **rose**.
  - **`lyp`** avec dégradé contrasté bleu/cyan (pas de violet sur les bulles violettes).
  - **Triangle Play** composé de **4 mini-triangles** en prisme bleu/cyan.
  - Aucun cadre/boîte autour du logo.
- **Tailles tactiles** : tous les boutons doivent être suffisamment grands et confortables au pouce sur iPhone (min. 44px de zone tactile).

---

## 5. Persistance locale (à prévoir en natif)
Stocker localement (MMKV ou AsyncStorage) uniquement de **petits identifiants** (`assetId` PhotoKit), jamais les images :
- `decisions` : `{ [assetId]: 'keep' | 'trash' }` (pour que les photos déjà conservées ne réapparaissent plus dans la file de tri).
- `recentlyDeleted` : compteur et taille cumulée des médias supprimés.
- `history` : pile d'annulation (Undo).
- Préférences : `themeMode`, `batchLimit` (`25`/`50`/`150`), `sortOrder`, `smartFilter`, `selectedAlbum`.

---

## 6. Points expressément refusés (à NE PAS faire)
- ❌ Ne pas remettre la grille **Utilitaires / Albums** sur l'Accueil (elle doit être dans le bouton **Dossier** de **Trier**).
- ❌ Ne pas autoriser la rotation paysage.
- ❌ Ne pas changer la taille ni la position du logo **Klyp** selon les écrans.
- ❌ Ne pas encadrer le logo ni mettre `"lyp"` en violet.
- ❌ Ne pas mettre de bulles brillantes effet 3D plastique.
- ❌ Ne pas mettre de boutons blancs opaques.
- ❌ Ne pas mettre de double onglet (*À vérifier / Supprimées*) dans la Corbeille.
- ❌ Ne pas afficher de badges « SUPER » ou de popups payantes.
- ❌ Ne pas précharger de fausses photos de démo.
- ❌ Ne pas laisser la barre du bas passer au-dessus des fenêtres / modales.

---

## 7. Référence technique
Consulter également `REACT_NATIVE_HANDOFF.md` pour la correspondance exacte des écrans React du prototype et les bibliothèques React Native / Expo recommandées (`expo-media-library`, `react-native-gesture-handler`, `react-native-reanimated`, `expo-blur`, `expo-haptics`).
