# DORÉXIA Control Center™ — Architecture technique

## Statut
Spécification initiale créée sur la branche `feature/dorexia-video-control-center`.
Cette branche part de `feature/univora-studio-wix-integration`. Elle est destinée à la prévisualisation protégée uniquement. Aucun changement de production, aucune fusion vers `main`, aucun service externe ni dépense n'est autorisé par ce document.

## Objectif
Intégrer le centre d'administration de DORÉXIA Video Creator™ directement dans l'écosystème et le site principal DORÉXIA UNIVORA™. Il ne s'agit pas d'un portail public indépendant.

## Navigation fonctionnelle
- Vue d'ensemble : activité, tâches vidéo, consommation, alertes.
- Utilisateurs : comptes, statuts, rôles de plateforme, sessions.
- Abonnements : plans, échéances, renouvellements, état des paiements.
- Portefeuille et crédits : attribution, réservation, consommation, restitution, ledger.
- AI Engine Hub : fournisseurs, capacités, santé, limites et coûts configurés.
- Générations : file d'attente, état des tâches, erreurs, relance contrôlée.
- Stockage : volumes, quotas, fichiers, rétention et restauration.
- Sécurité : authentification forte, sessions, événements, audit.
- Analytics : utilisation et coûts réels mesurés.

## Principes de sécurité obligatoires
1. Le Control Center est privé et réservé au propriétaire et aux administrateurs de plateforme explicitement autorisés.
2. Les rôles `MembershipRole` actuels (OWNER, ADMIN, ACCOUNTANT, SALES, INVENTORY, VIEWER) appartiennent au module d'organisation commerciale. Ils ne confèrent aucun privilège d'administration globale DORÉXIA.
3. Ajouter un modèle d'identité/permission de plateforme distinct, avec permissions minimales, révocation et vérification côté serveur sur chaque route et action.
4. Exiger une authentification renforcée et une nouvelle confirmation pour les actions sensibles.
5. Journaliser les opérations administratives sans enregistrer secrets, mots de passe, jetons ou clés API.
6. Les secrets fournisseurs sont stockés uniquement côté serveur et chiffrés ; ils ne sont jamais envoyés au navigateur.
7. Aucune génération, dépense fournisseur, achat, renouvellement, attribution ou débit payant sans consentement/autorisation conforme aux règles produit.
8. Aucun faux indicateur ne doit être présenté comme une métrique réelle. Les données absentes sont indiquées comme « non configurées » ou « indisponibles ».
9. Les opérations financières sont transactionnelles, idempotentes et réconciliables. Un webhook non vérifié ne peut pas créditer un portefeuille.
10. Les opérations de suppression respectent la politique de rétention et les demandes de suppression des utilisateurs.

## Architecture applicative proposée
- Interface : Next.js App Router + TypeScript, intégrée au shell existant.
- API : routes serveur Node.js, validation stricte des entrées et contrôle d'accès centralisé.
- Données : PostgreSQL + Prisma.
- Tâches longues : Redis + BullMQ lorsque l'infrastructure de production sera sélectionnée et autorisée.
- Événements : WebSocket/SSE selon le besoin réel.
- Médias : stockage objet S3-compatible, avec politiques de cycle de vie.
- Observabilité : journaux structurés, métriques, alertes et audit.
- Notifications : centre interne et e-mail pour événements importants.

## Modèles de données à concevoir avant migration
- PlatformAdminIdentity / PlatformRole / PlatformPermission / PlatformRoleAssignment.
- PlatformAuditEvent.
- VideoProject / VideoScene / VideoAsset / VideoProjectMember / VideoInvitation.
- VideoGenerationJob / ProviderAdapter / ProviderCapability / ProviderCostRecord.
- CreditWallet / CreditLot / CreditReservation / CreditLedgerEntry.
- Subscription / PaymentTransaction / PaymentWebhookEvent.
- StorageObject / StorageQuota / BackupRecord.
- InAppNotification / EmailNotificationPreference / NotificationDelivery.

Les modèles existants du module Business ne doivent pas être détournés pour ces domaines. Une migration Prisma séparée sera conçue et testée avant tout accès à une base partagée.

## Écrans et indicateurs
Le tableau de bord affichera uniquement des valeurs issues de sources connectées et vérifiées :
- utilisateurs actifs et nouveaux comptes ;
- abonnements actifs, expirant et en échec ;
- crédits attribués, réservés, consommés et restaurés ;
- tâches vidéo en attente, en cours, réussies et échouées ;
- disponibilité des fournisseurs et coûts observés ;
- stockage utilisé, erreurs et état des sauvegardes ;
- alertes de sécurité et événements d'audit.

Chaque indicateur doit avoir une définition, une période, une source et un horodatage de dernière mise à jour.

## Actions administratives et confirmations
- Lecture et inspection : permissions de consultation.
- Suspendre/réactiver un compte : permission dédiée, motif requis et audit.
- Ajuster des crédits : permission financière dédiée, motif, idempotency key et double vérification.
- Configurer un fournisseur : permission technique dédiée ; aucun achat de crédits fournisseur implicite.
- Relancer une génération : confirmation, estimation de coût et vérification du solde avant lancement.
- Modifier une offre ou un prix : opération sensible, confirmation du propriétaire.
- Supprimer un projet ou un compte : confirmation renforcée, politique de conservation et journal d'audit.

## Plan de réalisation
### Phase 1 — Fondation sécurisée
- Concevoir et tester l'identité et les rôles d'administration de plateforme.
- Ajouter les contrôles d'accès serveur et les tests d'autorisation négative.
- Ajouter le journal d'audit plateforme.
- Définir les contrats API et les migrations Prisma.

### Phase 2 — Interface intégrée
- Construire la navigation et le tableau de bord responsive.
- Ajouter les écrans de lecture et les états vides explicites.
- Connecter uniquement les indicateurs dont les sources sont réellement disponibles.

### Phase 3 — Opérations contrôlées
- Ajouter gestion des utilisateurs, moteurs, tâches, stockage et alertes.
- Ajouter les opérations financières après tests d'idempotence et de réconciliation.
- Ajouter notifications internes et e-mail.

### Phase 4 — Validation
- Tests unitaires, intégration, sécurité et permissions.
- Vérification de build et migrations sur environnement de test.
- Prévisualisation protégée.
- Aucun déploiement de production sans validation explicite du propriétaire.

## Critères d'acceptation
- Aucun utilisateur non autorisé ne peut afficher le Control Center ni appeler ses API.
- Un administrateur commercial ne devient pas administrateur plateforme.
- Aucune métrique fictive ou valeur financière inventée.
- Les secrets ne sont jamais exposés au client.
- Les actions sensibles exigent confirmation et produisent une trace d'audit.
- Les tests de permissions couvrent les refus d'accès.
- La production et la branche `main` restent inchangées tant qu'elles ne sont pas explicitement autorisées.
