# UNIVORA Music — file persistante des générations

Statut : fondation de données uniquement. Aucun fournisseur n'est activé et aucune génération n'est déclenchée.

## Modèle persistant

La table `MusicGeneration` conserve :
- le propriétaire (`userId`) et le fournisseur sélectionné côté serveur ;
- le brief musical dans un champ JSON privé ;
- l'état de traitement : `QUEUED`, `PROCESSING`, `SUCCEEDED`, `FAILED` ou `CANCELLED` ;
- l'identifiant de tâche du fournisseur, lorsqu'il existe ;
- l'estimation, le plafond accepté, la devise et l'horodatage du consentement tarifaire ;
- une clé de stockage privé (jamais une URL publique) ;
- des dates de mise en file, de début et de fin ainsi qu'un code d'échec non sensible.

Les index permettent de retrouver l'historique d'un utilisateur et les tâches en attente. L'identifiant fournisseur est unique lorsqu'il est renseigné.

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

Toute transition doit être vérifiée côté serveur et ne peut pas être imposée par le client.

## Ce qui n'est pas encore activé

- aucun adaptateur fournisseur ;
- aucune file de travail ni worker ;
- aucun stockage audio distant ;
- aucune route de création ou de suivi des tâches persistantes ;
- aucun paiement ni consommation de crédits.

La route de génération existante reste en mode fermé tant que l'ensemble de la chaîne et les contrôles de coût ne sont pas prêts. La migration doit être appliquée uniquement dans un environnement de développement/test avant toute décision de production.
