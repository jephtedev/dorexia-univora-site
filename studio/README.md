# UNIVORA Studio

Espace de création audiovisuelle de DORÉXIA UNIVORA™.

## Première version
- Espaces de création vidéo, musique/audio, images/design et voix/narration.
- Création de projets avec brief, format et langue.
- Bibliothèque de projets locale au navigateur.
- Import local de médias pour préparer les productions.
- Éditeur de scénario avec scènes, lieux, descriptions visuelles, dialogues et durées.
- Storyboard réorganisable, avec modification et suppression des scènes.
- Prévisualisation de timeline basée sur les durées estimées.\n- Éditeur multipiste local : clips vidéo, musique et voix, position, durée, volume, aperçu des médias et suppression.
- Interface responsive ordinateur, tablette et mobile.

## État actuel
Cette branche contient une première interface de prototype. Les moteurs de génération vidéo, musique, image et voix ne sont pas encore connectés. Aucun rendu IA, export final, stockage cloud, compte utilisateur ou paiement n'est actif. Les scènes et briefs sont enregistrés dans le stockage local du navigateur; les fichiers importés ne sont pas téléversés et leur sélection n'est pas encore conservée après fermeture de la session.

## Étapes suivantes
1. Valider l'expérience et les modules prioritaires.
2. Concevoir le backend, l'authentification, le stockage sécurisé et la base de données.
3. Construire le pipeline vidéo : scénario, storyboard, scènes, voix, musique, montage et rendu.
4. Comparer les fournisseurs de génération et leurs coûts avant toute connexion.
5. Ajouter timeline, mixage et export.
6. Ajouter tests, contrôles de sécurité et déploiement après validation.

## Utilisation du prototype
Ouvrir le fichier index.html dans un navigateur moderne. Les projets sont conservés dans le stockage local du navigateur.
## Intégration Wix préparée
- Site cible : DORÉXIA UNIVORA — UNIVORA.
- URL de l'espace prévu : `/studio/`.
- La page d'accueil contient un lien de navigation « Studio » et une présentation dédiée.
- Le dossier `studio/` est autonome : HTML, CSS et JavaScript chargés avec des chemins relatifs.
- Cette intégration est préparée sur la branche `feature/univora-studio-wix-integration`; elle n'a pas encore été publiée sur Wix.
- La publication doit envoyer les fichiers complets `index.html`, `studio/index.html`, `studio/studio.css` et `studio/studio.js`, sans remplacer les autres pages et médias du site.

## Fonctionnalités créatives locales ajoutées
- Bibliothèque de médias par projet avec stockage IndexedDB sur l'appareil et prévisualisation des images, vidéos et fichiers audio.
- Générateur musical procédural local : quatre ambiances, tempo réglable, durées de 15 à 60 secondes, écoute et export WAV.
- Narration par synthèse vocale native du navigateur, avec sélection des voix disponibles et réglage du débit.
- Créateur d'affiche avec formats portrait, carré et paysage, palettes visuelles et export PNG.
- Export du dossier de projet en JSON avec scénario et inventaire des médias.
- Route applicative Next.js prévue sous `/studio`, avec ressources statiques isolées dans `public/studio-app`.
