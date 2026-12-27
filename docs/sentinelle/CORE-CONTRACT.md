# Sentinelle mondiale™ — contrat du noyau initial

**Statut :** fondation applicative initiale, non connectée à une base de données et non déployée.

## Périmètre livré

- Vocabulaire fermé des rôles globaux et permissions (lib/sentinelle/access.ts).
- Évaluation des permissions en refus par défaut.
- Contrats de base pour l'enregistrement des services et les événements (lib/sentinelle/contracts.ts).
- Tests unitaires du vocabulaire, des limites de rôles et de la validation des identifiants (tests/sentinelle/access.test.ts).

## Règles de sécurité

1. Les rôles MembershipRole d'UNIVORA BUSINESS ne sont pas convertibles en rôles Sentinelle.
2. SERVICE n'est pas un rôle humain et ne reçoit aucune permission via la matrice des rôles humains.
3. Une demande d'enregistrement de service ne crée pas automatiquement une identité active.
4. Les permissions demandées par un service doivent être examinées et accordées explicitement par une autorité autorisée.
5. Aucun secret, jeton ou mot de passe ne doit être inclus dans un objet de demande d'enregistrement ou dans les métadonnées d'événement.
6. Les permissions inconnues, rôles inconnus et formats invalides sont refusés.
7. Ces fonctions ne réalisent pas encore l'authentification, la persistance, la rotation de secrets, la révocation ni la journalisation append-only.

## Cycle de vie cible d'un service

PENDING → ACTIVE → SUSPENDED → ACTIVE

PENDING → REVOKED et ACTIVE → REVOKED

- PENDING : demande reçue, aucun accès.
- ACTIVE : activation après approbation et émission d'un secret stocké sous forme hachée.
- SUSPENDED : accès temporairement bloqué.
- REVOKED : accès définitivement retiré; réactivation interdite, nouvelle demande nécessaire.

## Vérifications restantes avant toute utilisation réelle

- Exécuter npm test, npm run db:validate et npm run build dans un environnement de développement isolé.
- Ajouter les modèles Prisma dédiés et une migration relue, sans toucher aux données de production.
- Implémenter l'approbation administrative, les secrets de service hachés/rotatifs et la révocation.
- Implémenter un journal d'événements central avec contrôles d'intégrité et politique de conservation.
- Ajouter des tests d'intégration et une revue de sécurité indépendante.

**Limite connue :** les fichiers ont été enregistrés et relus sur la branche de travail. Les commandes de test et de compilation n'ont pas été exécutées dans cet environnement; aucune réussite de test n'est revendiquée.
