# Sentinelle mondiale™ — Revue technique et frontières d'intégration

**Branche examinée :** `feature/sentinelle-mondiale-foundation`  
**Base de code :** `feature/univora-business-foundation`  
**Date de revue :** 2026-12-27  
**Nature :** revue statique des fichiers accessibles ; aucun test d'exécution ni test d'intrusion effectué.

## 1. Constat vérifié

Le schéma Prisma actuel est principalement un modèle métier UNIVORA BUSINESS. Il contient notamment :

- `User`, `Organization`, `Membership` et `MembershipRole` pour l'identité et les droits par organisation.
- `AuthSession`, `AuthToken` et `RateLimitBucket` pour les mécanismes d'authentification.
- `AuditLog` lié obligatoirement à `Organization`, avec `userId` facultatif.
- Des entités métier (clients, produits, devis, factures, paiements, stocks et dépenses).

Les permissions de `lib/business/access.ts` sont explicitement des permissions métier par organisation. Elles ne doivent pas devenir les autorisations globales de Sentinelle.

## 2. Écarts importants pour le noyau Sentinelle

| Domaine | État observé | Conséquence |
|---|---|---|
| Identité globale de sécurité | Aucun principal global distinct repéré | Définir une identité de sécurité indépendante des adhésions métier |
| RBAC global | `MembershipRole` et permissions métier uniquement | Créer des rôles/permissions globaux séparés |
| MFA | Aucun facteur TOTP ni code de secours repéré | À concevoir avant les privilèges élevés |
| Sessions | Sessions rattachées à `User`, cookie `univora_business_session` | Définir un modèle central sans casser les sessions existantes |
| Audit | `AuditLog` rattaché à une organisation | Ajouter un journal de sécurité global distinct |
| Rate limiting | Limiteur PostgreSQL préfixé `univora-business` | Évaluer une abstraction partagée et des clés de service dédiées |
| Applications clientes | Aucun registre central de services repéré | Ajouter identité de service, permissions et rotation de secrets |

## 3. Points de vigilance issus du code examiné

1. **En-têtes IP :** les routes login/register lisent `x-real-ip` ou `x-forwarded-for`. La confiance dans ces valeurs dépend impérativement de la configuration du proxy d'hébergement, qui doit écraser les valeurs entrantes. Ne jamais utiliser cette adresse comme preuve d'identité ou d'autorisation.
2. **Vérification e-mail :** la route d'inscription indique qu'aucun fournisseur e-mail n'est connecté et ne renvoie le jeton de vérification qu'en développement. Le parcours d'activation doit être finalisé avant un lancement public.
3. **Sessions :** le mécanisme existant utilise un jeton aléatoire stocké sous forme de hash, un cookie HTTP-only et la révocation. La durée est de sept jours. Cela reste le mécanisme UNIVORA BUSINESS, pas encore un service de session central.
4. **Audit :** le modèle actuel ne fournit pas à lui seul une garantie append-only. Le journal Sentinelle devra prévoir des droits DB minimaux, une écriture contrôlée, une chaîne d'intégrité ou un stockage inviolable adapté, ainsi qu'une politique de rétention.
5. **Privilèges :** le rôle `OWNER` de `MembershipRole` signifie propriétaire d'une organisation métier. Il ne doit jamais conférer automatiquement le rôle global `OWNER` de Sentinelle.

Ces points sont des constats statiques, pas des preuves d'exploitation ou des vulnérabilités confirmées.

## 4. Frontière d'architecture recommandée

Pour éviter de mélanger les responsabilités, Sentinelle sera un domaine autonome dans le dépôt, avec ses propres modules et tables :

- `lib/sentinelle/identity`
- `lib/sentinelle/access`
- `lib/sentinelle/mfa`
- `lib/sentinelle/sessions`
- `lib/sentinelle/audit`
- `lib/sentinelle/monitoring`
- `lib/sentinelle/services`

Les routes devront être isolées sous un espace dédié, par exemple `app/api/sentinelle/`, et la console sous `app/sentinelle/`. Cette organisation est une proposition ; elle n'est pas encore créée.

Les tables Sentinelle devront utiliser des noms et relations propres. Aucune migration ne doit modifier ou supprimer les tables `User`, `Membership`, `AuthSession`, `AuditLog` ou les données métier existantes sans une décision distincte et une stratégie de compatibilité.

## 5. Décision de conception

**Ne pas réutiliser directement `MembershipRole` ou `AuditLog` comme fondation globale.**  
Créer un modèle de sécurité distinct, puis prévoir des adaptateurs explicites pour que les applications puissent transmettre des événements et demander une décision d'accès.

La première implémentation devrait commencer par le modèle de permissions et le registre des services, puis le journal global. Le MFA et les sessions centralisées viennent ensuite avec des parcours de récupération testés.

## 6. Conditions avant toute mise en production

- Tests unitaires et d'intégration automatisés.
- Vérification des permissions côté serveur sur chaque route sensible.
- Tests de révocation et d'expiration des sessions.
- Tests TOTP, anti-rejeu et codes de secours.
- Vérification de la configuration proxy et des en-têtes.
- Sauvegarde et exercice de restauration.
- Revue de sécurité indépendante et validation explicite du propriétaire.

**Limite de cette revue :** elle ne couvre pas tous les fichiers du dépôt, la configuration réelle de l'hébergement, les secrets, les règles réseau, les journaux de production ni les dépendances transitoires. Elle ne constitue donc pas un audit de sécurité exhaustif.
