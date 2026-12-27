# Sentinelle mondiale™ — architecture de sécurité DORÉXIA UNIVORA™

Statut : conception et première protection technique sur la branche `feature/univora-studio-wix-integration`.  
Périmètre : site web, API, UNIVORA Studio, UNIVORA Music, applications téléchargeables (Android/ordinateur), mises à jour, comptes et médias.  
Règle de déploiement : aucune publication, migration de base de données, activation de fournisseur payant ou dépense sans validation explicite du propriétaire.

## 1. Principes non négociables

1. Le client (navigateur, APK ou application desktop) est considéré comme modifiable et potentiellement compromis.
2. Aucun secret fournisseur, jeton maître, clé privée ou identifiant de stockage ne doit être inclus dans un binaire, un bundle JavaScript ou une application distribuée.
3. Toute action sensible est autorisée côté serveur, pour chaque utilisateur, ressource et organisation.
4. Refus par défaut : fournisseur absent, permission inconnue, signature invalide ou stockage indisponible = action bloquée.
5. Les événements de sécurité sont horodatés, minimisés et protégés contre l'altération; ne jamais enregistrer mots de passe, cookies, jetons bruts, clés API ou contenus privés complets.
6. La sécurité ne doit pas dépendre d'un écran ou d'un bouton Sentinelle : les contrôles sont appliqués dans les services et API.

## 2. Couche déjà présente dans l'application

- Sessions serveur persistées en base; cookie de session HttpOnly, SameSite=Lax et Secure en production.
- Jeton de session opaque aléatoire, stocké sous forme de hash SHA-256 côté base; révocation individuelle et globale disponibles.
- Contrôle d'origine exact sur les endpoints sensibles qui l'utilisent.
- Limitation de débit PostgreSQL avec identifiant haché.
- Événements `auth.register` et `auth.login` inscrits dans `AuditLog`; l'inscription et son événement sont atomiques. Les journaux n'enregistrent ni mot de passe, ni e-mail, ni adresse IP, ni jeton de session.
- API de consultation des journaux réservée aux rôles `OWNER` et `ADMIN` de l'organisation concernée, avec pagination, limite de débit et liste blanche des métadonnées exposées. Les autres rôles et les utilisateurs d'une autre organisation reçoivent un refus.
- UNIVORA Music exige une session et une adresse e-mail vérifiée; corps JSON limité, validation du brief et blocage éditorial.
- Le fournisseur musical reste désactivé; aucune génération ni dépense n'est possible.

Ces contrôles sont des fondations, pas une certification ni une garantie d'immunité.

## 3. Première protection technique activée sur la branche

Les réponses Next.js reçoivent désormais les en-têtes suivants :
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-DNS-Prefetch-Control: off`
- `Permissions-Policy` restreignant caméra, géolocalisation et paiement par défaut.
- HSTS en production pendant un an; `includeSubDomains` volontairement omis jusqu'à validation HTTPS de tous les sous-domaines.

Une politique CSP stricte n'est pas activée dans ce changement : elle doit être préparée après inventaire des scripts, styles, images, lecteurs audio et intégrations autorisés, pour éviter de casser les fonctions légitimes. Le mode de déploiement réel doit ensuite être testé.

## 4. Architecture cible Sentinelle

### Identité et accès
- Authentification forte pour les comptes propriétaires et administrateurs; MFA obligatoire pour les opérations privilégiées.
- RBAC/permissions explicites et principe du moindre privilège.
- Réauthentification pour changements sensibles, révocation des sessions, rotation des secrets et protection contre les tentatives automatisées.
- Séparation stricte des rôles propriétaire, administrateur, opérateur et utilisateur.

### API et services
- Validation stricte des entrées et schémas; limites de taille, pagination et quotas.
- Autorisation côté serveur sur chaque objet (anti-IDOR); séparation des données par utilisateur/organisation.
- Défense CSRF adaptée aux cookies, CORS en liste blanche, contrôle des origines et des en-têtes Fetch Metadata.
- Rate limits par compte, adresse IP de confiance et action; protections contre abus, rejeu et coûts inattendus.
- Secrets dans le gestionnaire de secrets de l'hébergeur; rotation et jamais dans le dépôt.
- Journalisation structurée sans données sensibles; alertes sur anomalies et comportements à risque.

### Fichiers, audio et téléchargements
- Stockage privé par défaut; URLs signées de courte durée et autorisées par ressource.
- Contrôle MIME réel, taille, extension, durée et décodage des fichiers; analyse antivirus/malware à l'import lorsque disponible.
- Traitement des fichiers dans des processus isolés; pas d'exécution de fichiers importés.
- Quotas de stockage, rétention, suppression et sauvegardes testées.
- APK/desktop signés avec clés de signature hors du dépôt; empreintes SHA-256 publiées.
- Manifests de mise à jour signés, vérification de signature avant installation, protection anti-downgrade et procédure de révocation.
- Mises à jour vérifiées; pas d'auto-update exécutant un fichier sans validation cryptographique.

### Applications hors connexion
- Stockage local minimal; secrets dans Android Keystore / iOS Keychain / coffre-fort OS desktop.
- Chiffrement des données sensibles locales; verrouillage, expiration et effacement local des sessions.
- L'accès hors ligne ne doit jamais conférer des droits serveur ou contourner les paiements, quotas et permissions.
- Synchronisation avec résolution de conflits et validation serveur; les opérations sensibles attendent une connexion.
- Les protections anti-tampering sont un signal de défense supplémentaire, jamais un substitut à l'autorisation serveur.

### Résilience et réponse aux incidents
- Inventaire des composants, SBOM, dépendances surveillées, correctifs et analyse de vulnérabilités.
- Tests automatisés d'authentification, autorisation, validation, limites, fichiers et contrôles de sécurité.
- Sauvegardes chiffrées, restauration testée, procédure d'incident, révocation de clés et retour arrière.
- Revue de sécurité avant chaque version publique et avant l'ouverture de nouvelles fonctions de téléchargement.

## 5. Référentiel de contrôle

La sécurité des applications mobiles doit être évaluée à l'aide d'OWASP MASVS/MASTG (stockage, cryptographie, authentification, réseau, plateforme, code, résilience et confidentialité). Les API et applications web doivent également être vérifiées contre OWASP ASVS et les recommandations OWASP API Security Top 10. Une revue et des tests indépendants seront nécessaires avant toute déclaration de conformité.

## 6. Points bloquants avant une distribution publique

- Politique CSP testée et adaptée aux domaines réels.
- MFA et matrice de permissions propriétaire/administrateurs.
- Étendre l'audit aux déconnexions, changements de rôles, révocations, actions administratives et événements de fichiers; définir alertes, accès au journal et rétention. L'API de lecture existe, mais l'écran d'administration Sentinelle et les alertes ne sont pas encore construits.
- Analyse des fichiers importés et stockage privé.
- Gestion des secrets, rotation, sauvegardes et plan d'incident.
- Pipeline de build reproductible, SBOM, scans de dépendances et de secrets.
- Signature des APK/installateurs et des mises à jour; vérification sur appareils propres.
- Tests de sécurité sur les builds web, Android et desktop.
- Vérification de la politique de confidentialité, des conditions fournisseurs et des droits sur les médias.

## 7. Décisions de sécurité pour UNIVORA Music

- Les clés ElevenLabs, Google ou ACE seront exclusivement côté serveur.
- Chaque génération devra présenter son fournisseur, sa durée, son coût estimé, sa devise et une confirmation explicite du plafond accepté.
- Le serveur vérifiera le coût réel avant soumission; dépassement du plafond = refus.
- Quotas par utilisateur, anti-rejeu, file persistante, stockage audio privé et suppression seront requis avant activation.
- Aucun audio généré ni aucune tâche payante ne sera créé tant que le propriétaire n'aura pas approuvé le fournisseur, le budget et chaque génération.

## 8. Registre des décisions et limites

- Ce document et les en-têtes sont préparés sur la branche de développement uniquement.
- Aucun changement de base de données ou de données de production n'est inclus.
- Aucun fournisseur n'est activé; aucun crédit dépensé.
- Aucune APK, application desktop ou mise à jour signée n'est encore produite.
- L'audit actuellement branché couvre uniquement l'inscription et la connexion réussies; il ne constitue pas encore une traçabilité complète ni une alerte en temps réel.
- L'ajout d'en-têtes ne remplace pas les tests de déploiement, CSP, MFA, stockage, signatures ou audit.


## 9. Première API de consultation de l'audit

Route `GET /api/business/security/audit-logs?organizationId=...` : session vérifiée obligatoire; seuls `OWNER` et `ADMIN` de l'organisation demandée peuvent lire les événements. Pagination temporelle, maximum 50 éléments par page, 120 lectures par utilisateur et par fenêtre de 15 minutes. Les métadonnées renvoyées sont limitées à `method`, `outcome` et `reason`; aucune métadonnée arbitraire n'est exposée. Les réponses sont privées et non mises en cache. Les tests de politique de rôle sont inclus dans `npm test`.
