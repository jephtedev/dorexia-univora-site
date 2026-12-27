# UNIVORA Studio

Espace de création audiovisuelle de DORÉXIA UNIVORA™.

## Première version
- Espaces de création vidéo, musique/audio, images/design et voix/narration.
- Création de projets avec brief, format et langue.
- Bibliothèque de projets locale au navigateur.
- Import local de médias pour préparer les productions.
- Éditeur de scénario avec scènes, lieux, descriptions visuelles, dialogues et durées.
- Storyboard réorganisable, avec modification et suppression des scènes.
- Prévisualisation de timeline basée sur les durées estimées.
- Éditeur multipiste local : clips vidéo, musique et voix, position, durée, volume, début de source (découpage non destructif), aperçu et suppression.
- Transport de lecture synchronisée des pistes audio/voix et vidéo, avec curseur de lecture et horloge.
- Interface responsive ordinateur, tablette et mobile.

## État actuel
Cette branche contient une première interface de prototype. Les moteurs de génération vidéo, musique, image et voix ne sont pas encore connectés. Aucun rendu IA ni export final MP4 n'est actif. La lecture synchronisée fonctionne sur les médias importés localement et dépend des formats pris en charge par le navigateur. Le stockage des projets reste local au navigateur; les fichiers médias sont conservés dans IndexedDB sur l'appareil. Aucun média n'est téléversé vers un serveur.

## Étapes suivantes
1. Tester la lecture synchronisée sur ordinateur, tablette et mobile.
2. Ajouter un rendu vidéo/audio MP4 avec un moteur adapté, puis tester la qualité et la synchronisation.
3. Concevoir le backend, l'authentification et le stockage sécurisé.
4. Comparer les fournisseurs de génération et leurs coûts avant toute connexion.
5. Ajouter tests, contrôles de sécurité et déploiement après validation.

## Utilisation du prototype
Ouvrir le fichier index.html dans un navigateur moderne. Les projets sont conservés dans le stockage local du navigateur.
## Intégration Wix préparée
- Site cible : DORÉXIA UNIVORA — UNIVORA.
- URL de l'espace prévu : `/studio/`.
- La page d'accueil contient un lien de navigation « Studio » et une présentation dédiée.
- Le dossier `studio/` est autonome : HTML, CSS et JavaScript chargés avec des chemins relatifs.
- Cette intégration est préparée sur la branche `feature/univora-studio-wix-integration`; elle n'a pas encore été publiée sur Wix.
- La publication doit envoyer les fichiers complets `index.html`, `studio/index.html`, `studio/studio.css`, `studio/studio.js` et `studio/editorial-policy.js`, sans remplacer les autres pages et médias du site.

## Fonctionnalités créatives locales ajoutées
- Bibliothèque de médias par projet avec stockage IndexedDB sur l'appareil et prévisualisation des images, vidéos et fichiers audio.
- Générateur musical procédural local : quatre ambiances, tempo réglable, durées de 15 à 60 secondes, écoute et export WAV.
- Narration par synthèse vocale native du navigateur, avec sélection des voix disponibles et réglage du débit.
- Créateur d'affiche avec formats portrait, carré et paysage, palettes visuelles et export PNG.
- Export du dossier de projet en JSON avec scénario et inventaire des médias.
- Route applicative Next.js prévue sous `/studio`, avec ressources statiques isolées dans `public/studio-app`.


## Mise à niveau — gestion de production et interface
- Types de production détaillés : film, court métrage, série familiale éducative, série éducative, documentaire, clip musical, web-série, vidéo courte, musique originale, bande originale, podcast et campagne visuelle.
- Métadonnées dédiées aux séries : saison, numéro d'épisode, public cible et objectif éducatif.
- Tableau de suivi par projet : concept, scénario/composition, storyboard, médias, montage/arrangement, son/voix/musique et contrôle qualité/export. Les étapes sont cochables et sauvegardées localement.
- Modernisation des boutons, états actifs, survols, focus clavier, cartes et prise en compte de la préférence de mouvement réduit.
- Ces outils organisent et préparent la production ; ils ne remplacent pas encore un moteur de génération vidéo IA ni un export MP4 final.

- Gestion des séries : ajout et suppression d'épisodes avec saison, titre, résumé et objectif éducatif, conservés dans le projet local.

## Rendu vidéo local — première version
- Un moteur de rendu navigateur expérimental assemble les clips de la timeline sur une toile vidéo 1280 × 720 à 30 images/s.
- Le navigateur enregistre le flux avec MediaRecorder et télécharge un fichier WebM; les pistes audio/voix et le son intégré aux clips vidéo sont mixés localement lorsque Web Audio est disponible.
- Les médias restent sur l'appareil. Le rendu s'effectue en temps réel : la page doit rester ouverte jusqu'à la fin.
- Ce rendu ne produit pas de MP4 et ne remplace pas encore un moteur de montage professionnel. Les scènes sans média visuel sont représentées par des cartons de titre simples.
- Compatibilité variable selon navigateur, mémoire, codecs et capacités de l'appareil; tester sur ordinateur, tablette et mobile avant toute utilisation de production.

## Habillage cinématographique des clips
- Chaque clip vidéo peut recevoir un titre et un sous-titre superposés au rendu.
- Transition de fondu d’entrée et de sortie, appliquée sur 0,8 seconde.
- Les paramètres d’habillage sont conservés avec le projet local et éditables clip par clip.
- Le fondu est appliqué au rendu vidéo exporté; il ne s’agit pas encore d’un système de transitions entre deux plans ni d’un éditeur de sous-titres synchronisés mot à mot.

## Sous-titres synchronisés
- Chaque clip vidéo accepte une liste de répliques horodatées, une par ligne, au format `MM:SS|Texte` ou `secondes|Texte`.
- Une réplique apparaît à son horodatage et reste visible jusqu’au prochain repère, ou quatre secondes si aucun repère ne suit.
- Les sous-titres sont intégrés au rendu WebM local. Ils restent modifiables dans les paramètres du clip.
- Cette version ne génère pas automatiquement les transcriptions et ne fait pas de reconnaissance vocale; les dialogues doivent être saisis et horodatés manuellement.

## Effets visuels par clip
- Préréglages : original, cinématique, noir et blanc, sépia, couleurs vives et tons froids.
- Réglages individuels de luminosité (50–150 %), contraste (50–150 %) et zoom (100–160 %).
- Les réglages sont sauvegardés dans le clip et appliqués au rendu vidéo WebM local pour les sources vidéo et images.
- Les effets sont appliqués au rendu final expérimental; la prévisualisation de lecture multipiste dans la page ne reproduit pas encore tous les effets visuels.


## Charte éditoriale DORÉXIA UNIVORA™
- UNIVORA Studio est réservé aux créations éducatives, familiales, positives et constructives qui transmettent des leçons utiles à la société.
- Sont exclus : les films et séries d’horreur, la nudité, la pornographie, les contenus à caractère sexuel, ainsi que les films et séries centrés sur la guerre.
- Une garde éditoriale locale vérifie les textes saisis dans les projets, épisodes et scènes, ainsi que les actions de narration, d’affiche, de musique, d’export et de rendu vidéo. Lorsqu’un terme interdit est détecté, l’action concernée est bloquée et un rappel de la charte s’affiche.
- Cette première garde repose sur des règles lexicales locales : elle n’est pas une modération sémantique exhaustive. Les médias importés (images, vidéos et sons) doivent encore être contrôlés manuellement; une analyse automatique des fichiers sera nécessaire avant une production ouverte au public.
- Aucun service distant, abonnement ou crédit de génération n’est utilisé par cette fonctionnalité.


## UNIVORA Music — première extension produit
- Deux modes de brief : chanson complète avec voix chantées et arrangement, ou instrumental sans voix.
- Paramètres : description, style musical, ambiance, langue, durée cible, tempo, style vocal et paroles facultatives.
- Les briefs sont sauvegardés localement dans le navigateur et exportables en JSON.
- L’outil sonore procédural antérieur est conservé séparément comme esquisse de test; il ne doit pas être présenté comme une chanson générée.
- Aucun moteur de génération musicale distant n’est connecté dans cette étape. Le panneau indique explicitement cette limite.
- Architecture à venir : API serveur authentifiée, validation éditoriale, adaptateur fournisseur indépendant, suivi de tâche, stockage sécurisé des fichiers audio, quotas et consentement avant toute dépense. Les clés des fournisseurs ne doivent jamais être exposées dans le navigateur.
- Toute génération payante, activation d’abonnement ou consommation de crédits exige une validation explicite distincte.

## UNIVORA Music — fondation serveur
- La page UNIVORA Music propose deux briefs : chanson complète avec voix chantées et instrumental sans voix.
- Les briefs sont sauvegardés localement et exportables en JSON depuis l'atelier.
- API Next.js intégrée au site : `GET /api/music/capabilities` et `POST /api/music/generations`.
- La route de génération utilise la session serveur existante `univora_business_session`, exige une adresse e-mail vérifiée, contrôle l'origine, limite les requêtes par utilisateur via PostgreSQL, valide les paramètres et applique une première vérification de la charte.
- Tant qu'aucun fournisseur musical n'est configuré, l'API répond explicitement `503 MUSIC_PROVIDER_NOT_CONFIGURED`. Aucune tâche audio, aucun paiement et aucun crédit ne sont déclenchés.
- Le statut du moteur dans l'interface vérifie la disponibilité de l'API de capacités sur le même domaine. Sur une version statique Wix sans cette API, le message de repli reste affiché.
- Avant toute vraie génération : intégrer un adaptateur fournisseur côté serveur, une file de tâches persistante, le stockage privé des audios, les quotas, l'estimation des coûts et un consentement explicite par génération. Ajouter une modération sémantique au filtre lexical.
- Les tests de validation musicale sont inclus dans la commande racine `npm test`.
