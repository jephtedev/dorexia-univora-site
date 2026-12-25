# UNIVORA BUSINESS — Architecture de référence

**Produit :** UNIVORA BUSINESS  
**Éditeur :** DORÉXIAUNIVORA  
**Statut :** conception technique de référence — produit non opérationnel à ce stade  
**Branche :** feature/univora-business-foundation

## 1. Vision

UNIVORA BUSINESS est un logiciel de gestion pour petites et moyennes entreprises, commerces, prestataires de services et entrepreneurs. Il réunit clients, catalogue, devis, factures, paiements, dépenses, stocks et rapports.

Le lancement sera RDC-first, avec prise en charge d'au moins USD et CDF, paramètres régionaux configurables et architecture extensible à d'autres pays.

## 2. Architecture retenue

Démarrer par un monolithe modulaire plutôt que des microservices : coûts d'exploitation réduits, développement plus simple et séparation claire des domaines métier.

- Interface : Next.js 15.5 (correctif de sécurité 15.5.31), React 19, TypeScript, responsive.
- Style : identité DORÉXIAUNIVORA, bleu nuit et or, avec contrastes accessibles.
- API et logique métier : Route Handlers et services serveur Next.js, validation typée.
- Base de données : PostgreSQL.
- Accès aux données : Prisma ORM 7.10.1, adaptateur PostgreSQL `@prisma/adapter-pg` et migrations versionnées; client généré dans `generated/prisma`.
- Authentification : e-mail + mot de passe, sessions opaques stockées côté serveur, cookies HttpOnly/SameSite/Secure en production, vérification d'e-mail et réinitialisation par jetons à usage unique.
- Fichiers : stockage objet compatible S3 pour les documents lorsque cette brique sera activée.
- Déploiement : prévisualisations isolées; aucune base de production ni déploiement public sans validation explicite.
- Tests : tests unitaires métier, intégration PostgreSQL et parcours navigateur.

## 3. Isolation des entreprises et autorisations

Le logiciel est multi-entreprise (multi-tenant). Un utilisateur peut appartenir à une ou plusieurs organisations.

Rôles initiaux :
- Propriétaire : paramètres, membres, accès complet.
- Administrateur : opérations et accès autorisés.
- Comptable : factures, paiements, dépenses et rapports financiers.
- Commercial : clients, devis et ventes.
- Gestionnaire de stock : catalogue, dépôts et mouvements.
- Lecture seule : consultation sans modification.

Règles obligatoires :
- Toute donnée métier est rattachée à une organisation.
- Le serveur vérifie appartenance et permission pour chaque lecture/écriture; masquer un bouton n'est pas une protection.
- Un utilisateur d'une organisation ne peut jamais lire les données d'une autre.
- Journaliser les opérations sensibles.
- Utiliser des décimaux pour les montants, jamais des nombres flottants; enregistrer la devise explicitement.

## 3.1 Authentification et cycle de vie des accès

La première version utilise une authentification locale par e-mail et mot de passe. Google pourra être ajouté ultérieurement sans remplacer le modèle d'organisation et d'autorisations.

- Le mot de passe est stocké uniquement sous forme de hachage fort (jamais en clair).
- Les sessions utilisent des jetons aléatoires opaques; seule leur empreinte SHA-256 est conservée en base.
- Les cookies de session sont HttpOnly et SameSite; Secure est obligatoire en production.
- Les jetons de vérification d'e-mail et de réinitialisation sont aléatoires, hachés en base, expirables et utilisables une seule fois.
- Les réponses d'inscription et de réinitialisation ne doivent pas révéler si une adresse e-mail existe déjà.
- Les tentatives de connexion, d'inscription et de réinitialisation sont limitées en débit avant exposition publique. Les compteurs sont stockés dans PostgreSQL avec une incrémentation atomique, afin de fonctionner sur plusieurs instances. Les clés sont hachées avant stockage; les fenêtres expirées devront être purgées périodiquement.
- Les sessions peuvent être révoquées; changement de mot de passe et réinitialisation révoquent les sessions existantes.
- Aucun e-mail réel n'est envoyé tant qu'un fournisseur et ses paramètres n'ont pas été validés. En développement, les liens de test restent locaux et ne sont jamais affichés en production.

La création du compte et de l'organisation propriétaire doit être atomique. Chaque requête métier vérifie la session, l'appartenance à l'organisation et la permission côté serveur.

## 4. Modules fonctionnels

### MVP — première version réellement exploitable

1. Espace entreprise : création et paramètres, devise par défaut, coordonnées, logo, fuseau horaire.
2. Clients : création, modification, recherche, coordonnées et historique.
3. Produits et services : références, description, prix, devise, unité; distinction produit/service.
4. Devis : lignes, quantités, remises configurables, validité et statuts brouillon/envoyé/accepté/refusé/expiré.
5. Factures : conversion contrôlée d'un devis accepté, numérotation par entreprise, échéance, émission et PDF.
6. Paiements : paiements partiels ou complets, moyen, date, référence, solde et statut.
7. Dépenses : catégorie, fournisseur facultatif, montant, devise, date, justificatif facultatif.
8. Stocks simples : dépôts, entrées, sorties, ajustements historisés et seuil d'alerte. Les services ne portent pas de stock.
9. Tableau de bord : indicateurs calculés depuis les données réelles, période et devise clairement indiquées.
10. Exports : PDF des devis/factures et CSV des listes/rapports.

### Après MVP

Bons de commande et fournisseurs avancés, multi-dépôts et inventaires, notes de crédit/avoirs, rapprochement bancaire, notifications, import/export comptable, API publique, intégrations et application mobile.

## 5. Modèle de données initial

Entités principales :
- User, AuthSession, AuthToken, RateLimitBucket, Organization, Membership, Invitation
- Customer, Supplier
- Product, Warehouse, StockMovement
- Quote, QuoteLine
- Invoice, InvoiceLine
- Payment
- Expense, ExpenseCategory
- DocumentSequence, AuditLog

Chaque entité métier porte un organizationId. Les documents conservent un instantané des coordonnées du client, descriptions, prix, taxes et devise au moment de leur émission. Les montants utilisent Decimal. Les dates sont stockées de manière cohérente et affichées selon le fuseau de l'organisation. La devise est enregistrée sur chaque document et paiement. Aucun taux de change n'est supposé.

## 6. Règles métier essentielles

- Un devis reste modifiable en brouillon; son acceptation est tracée.
- Une facture émise reçoit un numéro unique dans son organisation et ne peut pas être réécrite silencieusement. Les corrections passent par une procédure documentée.
- Un paiement ne peut dépasser le solde restant sans procédure explicite de trop-perçu.
- Les mouvements de stock sont historisés; on ne modifie pas directement une quantité agrégée sans mouvement.
- Taxes, mentions légales, formats de facture et règles de numérotation sont configurables. La conformité fiscale RDC devra être vérifiée avant toute affirmation de conformité.
- Les rapports affichent leurs filtres, période et devise; ils ne mélangent pas USD et CDF dans un total unique.

## 7. Structure de code cible

    app/
      business/
        (auth)/
        (workspace)/
          dashboard/
          customers/
          catalog/
          quotes/
          invoices/
          payments/
          expenses/
          inventory/
          reports/
          settings/
        api/
    components/business/
      layout/
      forms/
      tables/
      documents/
    lib/
      auth/
      db/
      permissions/
      validation/
      business/
        customers/
        catalog/
        quotes/
        invoices/
        payments/
        expenses/
        inventory/
        reports/
    prisma/
      schema.prisma
      migrations/
    tests/
      unit/
      integration/
      e2e/

## 8. Sécurité, qualité et exploitation

- Validation serveur de toutes les entrées et contrôle des permissions au niveau service/API.
- Protection contre l'accès inter-organisation, limitation de débit sur les points sensibles et journalisation.
- Secrets uniquement dans les variables d'environnement, jamais dans Git.
- Sauvegardes PostgreSQL et procédure de restauration testée avant les premières données réelles.
- Migrations relues et testées sur une base de développement.
- Tests des arrondis, devises, numérotation, droits et isolation multi-tenant.
- Aucune donnée client réelle dans les environnements de démonstration.

## 9. Phases de réalisation

**Phase 0 — Fondation :** dépôt/branche dédiés, structure, variables d'environnement documentées, schéma Prisma initial, base de test, CI et conventions.

**Phase 1 — Accès et organisation :** authentification, création d'entreprise, membres, rôles et isolation multi-tenant.

**Phase 2 — Gestion commerciale :** clients, catalogue, devis, factures et PDF.

**Phase 3 — Finance et stock :** paiements, dépenses et mouvements de stock.

**Phase 4 — Pilotage :** tableau de bord, rapports, exports, tests E2E et durcissement sécurité.

**Phase 5 — Pré-lancement :** tests utilisateurs, sauvegarde/restauration, documentation, conditions d'utilisation et validation réglementaire.

## 10. Hors périmètre tant que non construit

Aucun paiement en ligne, service bancaire, fiscalité certifiée, envoi WhatsApp/e-mail, génération IA, synchronisation cloud externe ou application mobile native n'est annoncé comme disponible avant que l'intégration soit construite, testée et activée.

Ce document n'autorise aucun déploiement en production, achat de service, abonnement ou dépense.

## 11. État de la fondation d'authentification

Les routes API suivantes sont en cours d'implémentation sur la branche de fondation :
- `POST /api/business/auth/register` : création atomique du compte, de l'organisation et du rôle OWNER; mot de passe haché; jeton de vérification à usage unique.
- `POST /api/business/auth/verify-email` : vérification par jeton à usage unique et durée limitée.
- `POST /api/business/auth/login` et `POST /api/business/auth/logout` : connexion e-mail/mot de passe et révocation de session.
- `POST /api/business/auth/request-password-reset` et `POST /api/business/auth/reset-password` : demande générique et réinitialisation à jeton unique; les sessions actives sont révoquées après changement du mot de passe.

Les routes modifiant l'état exigent un en-tête Origin de même origine et appliquent des limites de tentatives persistées dans PostgreSQL. Les réponses d'inscription et de réinitialisation évitent de révéler si une adresse e-mail existe. Les jetons bruts ne sont jamais stockés en base; en environnement de développement uniquement, les routes peuvent exposer un jeton de test pour permettre une vérification manuelle.


### 11.1 Interface d’accès et espace protégé

Les pages d’interface suivantes sont maintenant présentes sur la branche de fondation :
- `/business` : présentation du produit et accès aux parcours.
- `/business/register`, `/business/login` : formulaires reliés aux routes API.
- `/business/verify-email`, `/business/forgot-password`, `/business/reset-password` : vérification et récupération d’accès.
- `/business/dashboard` : point d’entrée protégé qui relit la session côté serveur et affiche les organisations et rôles associés au compte.
- Déconnexion via la route API existante; redirection vers la page de connexion après succès.

Les formulaires affichent les erreurs serveur et un état de traitement. Le jeton de test n’est proposé que lorsque l’API tourne en mode développement. La connexion ouvre une session puis redirige vers l’espace protégé; les modules métier ne sont pas encore opérationnels.

**Limites avant toute utilisation réelle :**
- Aucun fournisseur d'e-mail n'est connecté. Aucun e-mail de vérification ou de réinitialisation n'est envoyé; les flux ne sont donc pas prêts pour un lancement public.
- Le schéma Prisma contient les modèles de sessions, jetons et limitation de débit, mais aucune migration n'a encore été appliquée à une base. Les routes nécessitent une base de développement migrée pour fonctionner.
- Les tests d'intégration, tests de sécurité et tests multi-tenant restent à écrire et exécuter.
- Les en-têtes IP doivent être fournis/normalisés par le proxy d'hébergement de confiance; ils ne servent jamais à autoriser l'accès.
- Aucun déploiement, aucune base réelle et aucune fusion vers `main` ne sont autorisés par cette étape.


### 11.2 Renforcement et tests de l’authentification

- Les changements de mot de passe et la consommation du jeton de réinitialisation sont désormais réalisés dans une même transaction PostgreSQL.
- La vérification d’adresse e-mail consomme le jeton et marque l’adresse comme vérifiée dans une seule transaction.
- Les routes de vérification d’e-mail et de réinitialisation appliquent également une limite par adresse IP, en plus de la limite par jeton.
- Une suite de tests unitaires couvre la normalisation d’e-mail, la politique de mot de passe, la validation d’inscription et la génération du slug d’organisation.
- La commande `npm test` est intégrée au workflow CI avant la compilation.

Ces tests sont des tests unitaires ciblés. Ils ne remplacent pas encore les tests d’intégration avec PostgreSQL, les tests de concurrence multi-tenant, ni un audit de sécurité complet.

- Le workflow CI produit aussi un résumé de `npm audit`. Les alertes de dépendances doivent être examinées et corrigées avant toute exposition publique; aucune mise à jour majeure automatique n’est appliquée.

### 11.3 Mise à jour des dépendances de sécurité

L'audit npm du 25 décembre 2026 a identifié une vulnérabilité critique dans Next.js 15.5.9 et plusieurs alertes élevées dans l'arbre de dépendances Prisma 6.19.3. La branche de fondation utilise maintenant Next.js 15.5.31 et Prisma ORM 7.10.1 avec l'adaptateur PostgreSQL. Prisma 6 n'étant plus maintenu, la mise à niveau a adapté la configuration CLI, le client généré et la connexion PostgreSQL. Le workflow CI a validé le schéma Prisma, la génération du client, les 7 tests unitaires et le build Next.js.

Les versions transitoires suivantes sont explicitement forcées vers leurs versions corrigées dans `package.json` : `effect@3.22.1`, `mysql2@3.25.0` et `postcss@8.5.23`. Ces correctifs répondent aux avis GHSA-7589-6fvf-x4pw, GHSA-f763-mv98-7rv9 et GHSA-fxqj-rqcc-2cmp. Le workflow doit confirmer que ces remplacements restent compatibles avec Prisma, Next.js, les tests et la compilation.

**Résultat d'audit du 25 décembre 2026 :** après l'ajout des versions corrigées d'`effect`, `mysql2` et `postcss`, `npm audit` et `npm audit --omit=dev` signalent tous deux **0 vulnérabilité** sur la branche de fondation. Cet état doit être recontrôlé lors des prochaines mises à jour de dépendances.
