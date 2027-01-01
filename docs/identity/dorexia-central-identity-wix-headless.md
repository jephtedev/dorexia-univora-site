# DORÉXIA Central Identity ↔ Wix Headless Integration

## Décision produit validée
DORÉXIA Central Identity est la source d'autorité pour l'identité, les identifiants, la vérification e-mail, les sessions et les règles de sécurité de l'écosystème. Wix Members ne devient pas le fournisseur principal d'identité.

## Site Wix cible
- Site : DORÉXIA UNIVORA — UNIVORA
- Wix site ID : 1afc56df-27c2-423a-b2de-27f878b8b123
- URL actuelle : https://headless-lzllnhsrynb-jephtemanwana-140d.wix-site-host.com/
- Type de site : Wix Headless / Editorless
- Langue : français
- Région : RDC
- Fuseau : Africa/Kinshasa
- Devise Wix actuellement configurée : INR. À vérifier et corriger avec l'accord du propriétaire avant toute facturation Wix.

## Architecture cible
1. L'utilisateur s'inscrit/se connecte auprès de DORÉXIA Central Identity.
2. Le serveur DORÉXIA valide les identifiants, l'e-mail vérifié, les sessions, les permissions et les exigences 2FA.
3. Pour les fonctions Wix qui exigent une identité de membre Wix, le backend associe le compte DORÉXIA à un Wix member ID et établit la session Wix selon le flux Wix « Bring Your Own Identity Provider ».
4. Les jetons Wix d'accès/renouvellement sont stockés uniquement côté serveur, chiffrés et renouvelés/révoqués selon le cycle de vie de session.
5. Les applications DORÉXIA (Video Creator, Music et futures applications) consomment le jeton/session DORÉXIA, jamais un mot de passe Wix.
6. Le navigateur ne reçoit jamais la clé API Wix, les secrets d'application, les jetons d'administration ou les secrets du fournisseur d'identité.

## Point technique Wix confirmé
La documentation Wix « Bring Your Own Identity Provider » décrit un flux où le fournisseur externe authentifie l'utilisateur, le serveur recherche ou crée le membre Wix, puis demande les jetons de membre Wix via `getMemberTokensForExternalLogin()`. Cela nécessite un projet Headless auto-géré, un client Headless configuré et une clé API Wix avec les permissions Members & Contacts. Cette clé est strictement serveur.
Documentation : https://dev.wix.com/docs/go-headless/authentication/members/identity-providers/bring-your-own-identity-provider

## Règles de sécurité et de cohérence
- Identifiant immuable DORÉXIA : `dorexiaUserId`; ne jamais utiliser l'adresse e-mail comme clé primaire durable.
- Table de liaison dédiée : `WixMemberIdentity(dorexiaUserId, wixSiteId, wixMemberId, status, linkedAt, lastSyncedAt)`, avec contrainte unique par site et membre.
- Vérifier l'adresse e-mail et gérer explicitement les collisions/compte existant avant toute association automatique.
- Ne jamais fusionner automatiquement deux comptes sur la seule égalité d'e-mail non vérifié.
- Utiliser des opérations idempotentes pour la création/liaison de membre.
- En cas d'indisponibilité Wix, la connexion DORÉXIA doit rester possible ; seules les fonctionnalités Wix nécessitant une session Wix sont temporairement indisponibles.
- Déconnexion DORÉXIA : révoquer la session centrale et invalider/révoquer les jetons Wix liés selon les possibilités API.
- Journaliser liaison, création, renouvellement, révocation et échec sans consigner les jetons.
- Les permissions d'administration DORÉXIA restent indépendantes des rôles Wix et des rôles Business/Organization existants.
- Pas de SSO cross-domain basé sur un jeton DORÉXIA dans une URL. Utiliser un flux d'autorisation à code court, à usage unique, avec PKCE/state/nonce selon le protocole retenu, ou une session partagée sécurisée sous un domaine parent contrôlé.
- Cookies de session : Secure, HttpOnly, SameSite adapté, rotation et protection CSRF.
- Aucune synchronisation de données personnelles non nécessaires.

## Étapes d'intégration
### Étape A — Préparation (sans modifier le site Wix)
- Confirmer le domaine final et la stratégie de domaines/sous-domaines.
- Vérifier la configuration du client Headless Wix et les permissions de la clé API.
- Auditer le schéma Prisma et le mécanisme de session DORÉXIA existants.
- Définir la table de liaison et les contrats de synchronisation.

### Étape B — Implémentation sur branche de fonctionnalité
- Ajouter le service serveur d'identité Wix.
- Ajouter la table de liaison et les tests de migration.
- Ajouter les flux de connexion, liaison, renouvellement et déconnexion.
- Ajouter les tests de collisions d'e-mail, de rejeu, de révocation, d'échec Wix et de fuite de secrets.
- Ne pas réutiliser les rôles de MembershipRole des organisations comme rôles globaux DORÉXIA.

### Étape C — Intégration UX
- Le bouton « Se connecter » du site Wix renvoie vers l'authentification centrale DORÉXIA.
- Après authentification, retour vers le site Wix via un callback autorisé et validé.
- Entrée Video Creator dans la navigation du site principal, ouvrant l'application DORÉXIA sur le même compte.
- Les pages publiques Wix restent accessibles sans compte.
- Le compte DORÉXIA est la seule interface de gestion du mot de passe et de récupération.

### Étape D — Validation contrôlée
- Test sur environnement de développement Wix et prévisualisation.
- Vérifier la continuité de session, logout, comptes existants, permissions et audit.
- Aucun changement de production, publication, achat, abonnement ou activation payante sans validation explicite du propriétaire.

## Éléments manquants avant connexion réelle
- Domaine personnalisé définitif et contrôle DNS.
- Headless Client Wix configuré (client ID / redirect URIs).
- Clé API Wix serveur avec permissions minimales Members & Contacts, fournie/configurée dans le gestionnaire de secrets d'hébergement, jamais dans GitHub.
- Domaine de déploiement de l'application centrale et URL callback HTTPS.
- Confirmation du comportement des membres Wix existants et stratégie de liaison.
- Vérification de l'offre Wix et des éventuels coûts de fonctionnalités nécessaires.

## Statut
Architecture documentée uniquement. Aucun client Wix n'a été créé, aucune clé API n'a été demandée ou stockée, aucun membre Wix n'a été créé/modifié, aucun code d'authentification Wix n'a été connecté et le site publié n'a pas été modifié.


## Implémentation initiale — branche de fonctionnalité
- Ajout du modèle Prisma `WixMemberIdentity`, lié à `User` et limité par site Wix.
- Un seul membre Wix par compte DORÉXIA et par site ; un membre Wix ne peut pas être associé à plusieurs comptes DORÉXIA sur le même site.
- États de liaison : PENDING, ACTIVE, REVOKED.
- Jetons Wix stockés uniquement sous forme chiffrée AES-256-GCM ; la clé est une variable serveur distincte et n'est pas dans Git.
- Migration SQL ajoutée, non exécutée sur une base de données.
- Tests unitaires ajoutés pour le chiffrement, le rejet des altérations et les clés invalides.
- Variables d'environnement documentées dans `.env.example` avec valeurs factices uniquement.

### Limite actuelle
Le flux OAuth Wix n'est pas encore activé. Aucun client OAuth Wix ni clé API n'est configuré, aucune identité n'est synchronisée, et aucun jeton réel n'est enregistré. L'implémentation du callback et l'appel `getMemberTokensForExternalLogin()` attendent la configuration officielle du client Headless, les URI de redirection autorisées et les secrets stockés dans le gestionnaire de secrets de l'hébergement.


## Précisions issues du tutoriel officiel Wix
- Le flux externe Wix s'appuie sur un client Headless OAuth (client ID) et une clé API Wix ayant la permission Members & Contacts.
- Le client SDK utilise `OAuthStrategy({ clientId, tokens })`; les jetons visiteur doivent être présents avant l'appel d'administration `getMemberTokensForExternalLogin()`.
- Le tutoriel Wix de référence utilise un fournisseur externe OAuth (ex. GitHub), puis récupère l'e-mail, recherche/crée le membre Wix et génère les jetons Wix. Pour DORÉXIA, le fournisseur externe sera notre authentification centrale, avec une callback signée et protégée contre le rejeu.
- Important : le flux « Bring Your Own Identity Provider » n'est pas pris en charge par Wix Astro Integration. Le type exact d'intégration du site doit donc être confirmé avant de coder la callback.
- Le client ID Wix n'est pas un secret ; la clé API Wix est strictement serveur. Un client secret n'est pas nécessaire pour le flux OAuth membre décrit ici, sauf si un autre flux d'administration l'exige.

## Préparation Wix requise
Dans le tableau de bord du projet Headless, ouvrir **Headless Settings** et créer/configurer un client pour le site DORÉXIA :
- autoriser le domaine HTTPS final du site ;
- enregistrer les URL de redirection/callback utilisées par le flux central DORÉXIA ;
- relever le client ID ;
- générer une clé API avec le minimum de permissions **Members & Contacts** ;
- conserver la clé dans le gestionnaire de secrets du serveur, jamais dans le navigateur ou GitHub.

Documentation Wix consultée :
- https://dev.wix.com/docs/go-headless/authentication/members/identity-providers/bring-your-own-identity-provider
- https://dev.wix.com/docs/go-headless/self-managed-headless/tutorials/other-tutorials/set-up-an-externally-managed-login-flow-with-next-js-and-github
- https://dev.wix.com/docs/go-headless/authentication/setup/create-an-sdk-client-with-oauth


## Socle OAuth central — première implémentation

Sur la branche de fonctionnalité, un premier socle de codes d'autorisation OAuth a été ajouté pour préparer le passage sécurisé entre DORÉXIA Central Identity et les applications de l'écosystème :

- Modèle Prisma `OAuthAuthorizationCode`, lié à l'utilisateur DORÉXIA.
- Code aléatoire opaque de 256 bits ; seule son empreinte SHA-256 est persistée.
- Expiration courte de cinq minutes et consommation à usage unique, protégée contre les appels concurrents.
- Liaison stricte au `clientId`, à l'URI de redirection exacte et au challenge PKCE S256.
- Vérification du PKCE en comparaison à temps constant.
- Aucun jeton brut enregistré dans cette table.

Service : `lib/auth/oauth-authorization-code.ts`.
Migration : `prisma/migrations/20270101100000_oauth_authorization_codes/migration.sql`.

### Limites avant de rendre le flux utilisable

Ce socle n'est pas encore un serveur OAuth complet : les routes d'autorisation et d'échange de jetons, le registre serveur des clients autorisés, l'interface de connexion centrale et les tests d'intégration restent à construire. La migration est présente dans Git, mais n'a pas été appliquée à une base de données.

Le flux Wix « Bring Your Own Identity Provider » attend un fournisseur d'identité externe réellement exploitable. Il faudra donc compléter les endpoints OAuth centraux et la synchronisation Wix (recherche/création contrôlée du membre, génération de jetons via `getMemberTokensForExternalLogin()`, stockage chiffré) avant de parler de connexion Wix active.

Aucun secret, client Wix, membre Wix, domaine DNS, paramètre SSO, site publié ou environnement de production n'a été modifié.


## Registre des applications DORÉXIA

Un registre de clients OAuth côté serveur est disponible dans `lib/auth/oauth-client-registry.ts`.
Il est configuré via `DOREXIA_OAUTH_CLIENTS_JSON`, variable d'environnement serveur uniquement.
Le registre est vide par défaut : aucun produit DORÉXIA ne peut obtenir de code d'autorisation tant que son identifiant, ses URI de retour HTTPS exactes et ses portées autorisées ne sont pas configurés.

Les URI avec joker, en HTTP, avec identifiants intégrés ou fragment sont rejetées. Les URI de retour sont comparées exactement, sans sous-domaines ni préfixes implicites. Les identifiants clients et portées dupliqués sont rejetés. Les tests dédiés sont dans `tests/auth/oauth-client-registry.test.ts`.

Cette configuration n'est pas encore renseignée avec des clients réels : les identifiants et callbacks officiels des applications DORÉXIA restent à confirmer. Aucune authentification inter-applications n'est donc déclarée opérationnelle à ce stade.
