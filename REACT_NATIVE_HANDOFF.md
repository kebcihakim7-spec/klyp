# Klyp — Guide de portage React Native (iOS)

Ce dépôt contient l'intégralité du prototype web/PWA **Klyp** (React + TypeScript + Tailwind v4).
Il sert de référence visuelle, ergonomique et fonctionnelle pour la version **React Native iOS** avec accès natif à la galerie Photos.

## 1. Écrans & navigation
Barre de navigation inférieure Liquid Glass à 4 onglets (**74px** de haut, encoche animée sous l'onglet actif) :
- **Accueil** (`src/components/HomeScreen.tsx`) : Aperçu épuré de la prochaine photo à trier + 3 bulles (`Réglages`, `Play/Trier`, `Corbeille`) + pilules utilitaires (`50` / `Complet`).
- **Trier** (`src/components/SwipeScreen.tsx`) :
  - Barre supérieure compacte : pilule date/filtre actif, bouton **Dés** (aléatoire / chronologique), bouton **Dossier** (ouvre la grille **Récent / Utilitaires / Albums** à 3 colonnes), **jauge Corbeille liquide** (vert → orange → rouge selon le seuil), bouton fermer.
  - Pile de cartes swipables : **gauche = Corbeille**, **droite = Garder** (les photos conservées disparaissent immédiatement de la file d'attente de l'app).
  - 3 boutons ronds en bas : `Corbeille`, `Annuler`, `Garder`.
- **Corbeille** (`src/components/TrashScreen.tsx`) : Grille 2 colonnes, sélection multiple, bouton `Garder` (retire de la corbeille / app) et `Supprimer` (suppression réelle).
- **Bilan** (`src/components/SummaryScreen.tsx`) : Anneau de progression, compteurs `Conservées` / `Corbeille` / `Supprimées` et espace libéré.

## 2. Identité visuelle & Logo
- **Logo Klyp** (`src/components/KlypLogo.tsx` + `public/klyp-mark.svg`) :
  - Fixe en haut à gauche sur **tous** les écrans, taille constante (`K`: `52px`, `lyp`: `42px`, triangle: `34px`).
  - `K` angulaire soudé à 45° (fente laser ~3px) : barre verticale émeraude, bras supérieur cyan, jambe inférieure rose.
  - `lyp` avec dégradé contrasté `.klyp-wordmark` (éviter violet sur violet).
  - Triangle Play composé de **4 mini-triangles** en prisme bleu/cyan.
- **Mode portrait uniquement** : bloquer l'app en portrait dans Xcode / `app.json` (`"orientation": "portrait"`).
- **Thèmes** (`src/index.css`) :
  - Clair : fond `#f8fbff → #eef5ff → #e4efff`.
  - Sombre : fond `#091020 → #0d172b → #111f39`.
  - Bulles diagonales violettes douces avec léger relief (`.bg-orb-relief`).
  - Boutons verre liquide transparent (~89% transparence) avec fin bord lumineux et léger relief.
- **Icônes app** : `public/klyp-icon-192.png`, `public/klyp-icon-512.png`, `public/klyp-maskable-512.png`, `public/apple-touch-icon.png`.

## 3. Remplacement natif iOS (sans import ni Raccourcis)
En React Native / Expo, ces modules remplacent le stockage web et le raccourci `KlypSupprimer` :
- **Accès direct aux albums & photos** : `expo-media-library` (PhotoKit) ou `@react-native-camera-roll/camera-roll`.
  - Permission unique `NSPhotoLibraryUsageDescription` (lecture/suppression).
  - Afficher directement les smart albums (`Aujourd'hui`, `Hier`, `7 derniers jours`, `Favoris`, `Captures d'écran`, `Vidéos`, `Photos`, `Enregistrements`) et les albums utilisateur dans le tiroir du bouton **Dossier** de **Trier**.
  - Utiliser des miniatures légères pour un swipe instantané sans attendre le téléchargement iCloud.
- **Suppression réelle** : `MediaLibrary.deleteAssetsAsync(assetIds)` place directement les médias dans *Supprimées récemment* (plus besoin de l'app Raccourcis).
- **Animations & gestes** : `react-native-gesture-handler` + `react-native-reanimated`.
- **Effet Liquid Glass** : `expo-blur` (`BlurView`).
- **Persistance des décisions (IDs conservés/triés)** : `@react-native-async-storage/async-storage` ou `react-native-mmkv`.
