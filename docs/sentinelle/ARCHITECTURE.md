# Sentinelle mondiale™ — Architecture initiale

**Statut :** conception technique initiale — non déployée, non opérationnelle en production.  
**Périmètre :** noyau de sécurité transversal destiné aux services DORÉXIA UNIVORA™.

## 1. Objectif

Sentinelle mondiale™ doit fournir une couche de gouvernance et de sécurité indépendante des fonctions métier. Elle centralisera les politiques d'accès, les événements de sécurité, les alertes et les contrôles administratifs, sans prétendre garantir une sécurité absolue.

## 2. Séparation des responsabilités

- Sentinelle : identités de sécurité, rôles globaux, politiques d'accès, MFA, sessions, journal d'audit et incidents.
- UNIVORA BUSINESS : clients, factures, devis, stocks et rôles métier.
- Les rôles métier ne donnent jamais automatiquement des privilèges Sentinelle.
- Les applications consommatrices devront s'authentifier auprès de Sentinelle avec des identifiants de service dédiés et des permissions minimales.

## 3. Modules cibles

1. **Identity & Access** — comptes de sécurité, rôles globaux et autorisations explicites (RBAC).
2. **MFA** — TOTP, codes de secours hachés, anti-rejeu et récupération contrôlée.
3. **Session Control** — sessions centralisées, rotation, expiration et révocation.
4. **Audit Ledger** — événements append-only, horodatés, attribués à un acteur et protégés contre l'altération applicative.
5. **Threat Signals** — détection de tentatives répétées, changements de privilèges et comportements inhabituels.
6. **Incident Center** — alertes, niveaux de gravité, état de traitement et historique.
7. **Service Registry** — applications autorisées, secrets rotatifs et permissions minimales.
8. **Owner Console** — administration propriétaire, consultation et approbation des actions sensibles.

## 4. Rôles globaux proposés

- `OWNER` — propriétaire du système, accès critique soumis à MFA et journalisation.
- `SECURITY_ADMIN` — administration des politiques de sécurité.
- `OPERATOR` — traitement des alertes et incidents autorisés.
- `AUDITOR` — lecture des journaux et rapports, sans modification.
- `SERVICE` — identité technique non interactive, limitée à ses permissions.

Toute attribution de rôle privilégié doit être explicitement autorisée, vérifiée et auditée. Le principe du moindre privilège s'applique partout.

## 5. Modèle de données cible

Les entités seront définies après vérification des contraintes du schéma existant :

- SecurityPrincipal
- SecurityRole et SecurityPermission
- PrincipalRole
- ServiceClient
- MfaFactor et RecoveryCode
- SecuritySession
- SecurityEvent
- SecurityAlert et SecurityIncident
- AccessPolicy

Les noms sont des propositions de conception, pas des modèles déjà présents dans Prisma.

## 6. Principes obligatoires

- MFA obligatoire pour les comptes privilégiés.
- Secrets et codes de récupération jamais stockés en clair.
- Aucun secret, mot de passe, jeton ou contenu sensible dans les journaux.
- Vérification serveur de chaque permission ; ne jamais faire confiance à l'interface.
- Protection contre CSRF, limitation de débit, validation stricte et en-têtes sécurisés.
- Horodatage cohérent, traçabilité et conservation définie des événements.
- Sauvegardes chiffrées, restauration testée et procédure de rotation des secrets.
- Tests de sécurité et d'intégration avant toute connexion à des données réelles.

## 7. Déroulement de réalisation

- **Phase A — cadrage :** cartographier les routes, le schéma Prisma, les dépendances et les limites de séparation.
- **Phase B — fondations :** modèles dédiés, migrations non destructives et tests.
- **Phase C — contrôle d'accès :** RBAC, MFA et sessions centralisées.
- **Phase D — détection :** audit global, signaux, alertes et incidents.
- **Phase E — console :** interface propriétaire et administration sécurisée.
- **Phase F — validation :** tests, revue des menaces, sauvegarde/restauration et validation humaine.

## 8. Hors périmètre à ce stade

Aucun déploiement, aucune migration de base de production, aucune connexion à des comptes réels, aucun changement de la branche principale et aucun service payant ne sont autorisés par ce document.

**Critère de passage en production :** tests réussis, revue de sécurité documentée, sauvegarde vérifiée et validation explicite du propriétaire.
