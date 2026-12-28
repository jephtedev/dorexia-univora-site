# UNIVORA Music — file persistante des générations

Statut : fondation de données et lecture d'historique en place. Aucun fournisseur n'est activé et aucune génération n'est déclenchée.

## Modèle persistant

La table `MusicGeneration` conserve :
- le propriétaire (`userId`) et le fournisseur sélectionné côté serveur ;
- le brief musical dans un champ JSON privé ;
- l'état de traitement : `QUEUED`, `PROCESSING`, `SUCCEEDED`, `FAILED` ou `CANCELLED` ;
- l'identifiant de tâche du fournisseur, lorsqu'il existe ;
- l'estimation, le plafond accepté, la devise et l'horodatage du consentement tarifaire ;
- une clé de stockage privé (jamais une URL publique) ;
- des dates de mise en file, de début et de fin ainsi qu'un code d'échec non sensible.

Les index permettent de retrouver l'historique d'un utilisateur et les tâches en attente. L'identifiant fournisseur est unique lorsqu'il est renseigné. Les colonnes `attempts`, `leaseTokenHash`, `leaseExpiresAt`, `lastAttemptAt` et `nextAttemptAt` préparent une réservation de tâche résistante aux interruptions.

## API actuellement disponible

- `GET /api/music/generations` : historique privé paginé de l'utilisateur connecté et vérifié.
- Paramètres : `limit` (1–50, défaut 20) et `offset` (0–5000, défaut 0).
- La requête est filtrée côté serveur par l'identifiant de session. Aucun identifiant utilisateur fourni par le navigateur n'est accepté.
- Les clés de stockage, identifiants fournisseur et secrets ne sont jamais retournés.
- Les réponses sont privées, non mises en cache et limitées en fréquence.
- `POST /api/music/generations` valide encore le brief mais reste fermé tant que le moteur et la chaîne complète ne sont pas activés.

## Règles obligatoires avant activation

1. Vérifier l'identité, l'adresse e-mail et les droits du propriétaire de la tâche à chaque lecture ou modification.
2. Estimer le coût côté serveur et présenter le montant exact et la devise avant soumission.
3. Exiger un consentement explicite lié à la génération, au montant maximal et à la devise. Un consentement ancien ne vaut pas pour une nouvelle tâche.
4. Refuser la soumission si le coût dépasse le plafond accepté, si le fournisseur n'est pas autorisé ou si les quotas sont atteints.
5. Créer la tâche et son événement d'audit dans une transaction idempotente avant l'appel externe, puis gérer les reprises sans double facturation.
6. Ne jamais exposer la clé API, l'identifiant fournisseur brut, les clés de stockage ou les détails internes d'erreur au navigateur.
7. Stocker les audios dans un espace privé, avec contrôle d'accès, durée de conservation définie et URL signée à courte durée uniquement au téléchargement.
8. Valider les callbacks du fournisseur (signature, horodatage, anti-rejeu) ou interroger son API depuis le serveur.
9. Appliquer la charte éditoriale et une modération des médias avant de rendre un résultat disponible.
10. Journaliser les actions sensibles dans Sentinelle sans y copier les paroles, les secrets ou les contenus audio.

## États autorisés

- `QUEUED` → `PROCESSING`, `CANCELLED` ou `FAILED`
- `PROCESSING` → `SUCCEEDED`, `FAILED` ou `CANCELLED`
- `SUCCEEDED`, `FAILED` et `CANCELLED` sont terminaux.

La fonction `canTransitionMusicGeneration` centralise la vérification de ces transitions. Les événements répétés et les tentatives de réouverture d'un état terminal sont rejetés. Toute transition doit être exécutée côté serveur, jamais imposée par le client.

## Préparation de l'adaptateur ACE-Step 1.5

Le module `lib/music/providers/ace-step.ts` traduit un brief UNIVORA validé vers le contrat JSON documenté par ACE-Step (`/release_task`) et valide strictement l'enveloppe de réponse et l'identifiant de tâche. Les tests couvrent les briefs chantés en français, les instrumentaux et les réponses invalides.

Cette couche est volontairement un adaptateur de traduction/parsing uniquement : elle ne fait aucun appel réseau, ne configure aucune URL, ne stocke aucun secret et n'est pas enregistrée dans `getMusicProvider()`. L'API ACE-Step documente une file et un stockage de tâches en mémoire ; son serveur API doit être exécuté avec un seul worker. La future intégration devra donc fournir une instance persistante, isolée et authentifiée, un worker UNIVORA durable et un transfert des fichiers audio vers le stockage privé avant d'activer le moteur.

## Réservation du worker

Le schéma réserve un bail de travail à durée limitée. La réservation doit être atomique : sélectionner une tâche éligible, puis la réclamer par une mise à jour conditionnelle sur son état et son échéance. Seule l'empreinte SHA-256 du jeton de bail est conservée. Avant chaque écriture de résultat, le worker doit vérifier l'empreinte et l'expiration du bail. Une tâche `PROCESSING` expirée avec un identifiant fournisseur doit être réconciliée avec le fournisseur avant toute nouvelle soumission afin d'éviter une génération ou une facturation en double.

La migration `20261228233000_music_generation_worker_lease` ajoute uniquement les champs et index nécessaires. Elle n'a pas été appliquée à une base de production.

## Ce qui n'est pas encore activé

- aucun adaptateur fournisseur ;
- aucune file de travail ni worker ;
- aucun stockage audio distant ;
- aucune route de création, d'annulation ou de callback de tâche persistante ;
- aucun paiement ni consommation de crédits.

Aucune migration de production, aucun déploiement public et aucun achat ne sont effectués dans cette phase. La migration doit être appliquée uniquement dans un environnement de développement/test avant toute décision de production.
