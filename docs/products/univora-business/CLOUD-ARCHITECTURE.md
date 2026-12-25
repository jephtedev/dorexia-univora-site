# UNIVORA BUSINESS — Architecture Cloud de référence

**Statut :** conception uniquement — aucune ressource cloud créée  
**Candidat prioritaire :** Google Cloud  
**Alternatives :** AWS et Microsoft Azure  
**Région principale étudiée :** Google Cloud `africa-south1` (Johannesburg)  
**Branche de travail :** `feature/univora-business-foundation`

> Ce document décrit une architecture cible. Il n'autorise ni souscription, ni création de ressources, ni dépense, ni connexion à une base de production, ni déploiement.

## 1. Décisions d'architecture

- Commencer par un monolithe modulaire conteneurisé, et non par des microservices.
- Garder PostgreSQL comme base relationnelle de référence et Prisma comme ORM.
- Privilégier les services managés pour réduire la charge d'exploitation.
- Utiliser des standards portables : OCI/Docker, PostgreSQL, OpenTelemetry, Terraform et stockage objet derrière une interface applicative.
- Isoler strictement développement, préproduction et production.
- Héberger les données principales dans une région africaine lorsque les services requis, la disponibilité, les obligations contractuelles et les tests le permettent.
- Ne jamais placer de secrets, clés privées ou identifiants de service dans Git.

## 2. Topologie logique cible sur Google Cloud

### Entrée et protection

1. Cloud DNS pour la résolution du domaine.
2. External Application Load Balancer avec terminaison TLS.
3. Cloud Armor pour les règles WAF et la protection contre les abus.
4. Cloud CDN uniquement pour les ressources publiques et statiques qui peuvent être mises en cache sans exposer de données privées.

Les routes applicatives authentifiées et les documents privés ne doivent pas être mis en cache publiquement.

### Couche applicative

- Application Next.js et logique métier empaquetées dans une image OCI.
- Cloud Run comme première cible d'exécution managée, sous réserve de vérifier les quotas, la disponibilité régionale et les besoins de réseau privé au moment du choix.
- Plusieurs instances gérées par la plateforme, avec limites de concurrence et de mise à l'échelle configurées.
- Tâches longues et traitements asynchrones séparés du cycle HTTP lorsque leur volume le justifiera.
- Pas de Kubernetes/GKE au démarrage : complexité opérationnelle non justifiée pour le monolithe initial.

### Données

- Cloud SQL for PostgreSQL, instance régionale haute disponibilité (primaire et secours dans des zones distinctes lorsque l'option est proposée pour la configuration retenue).
- Adresse privée et accès depuis le réseau applicatif privé; aucune exposition publique directe de PostgreSQL.
- Sauvegardes automatisées, récupération à un instant précis (PITR) et politique de rétention définie.
- Cloud Storage pour les pièces jointes, PDF et exports; compartiments privés par défaut, chiffrement et accès temporaires contrôlés.
- Redis/Valkey managé seulement si les mesures montrent un besoin de cache, de sessions distribuées ou de coordination.
- Pub/Sub ou une file de tâches managée seulement lorsque les traitements asynchrones sont réellement nécessaires.

### Opérations

- Secret Manager pour les secrets d'exécution.
- Cloud KMS pour les clés gérées par le client si l'analyse de risque le justifie.
- Cloud Logging, Cloud Monitoring et Cloud Trace pour journaux, métriques, alertes et traces.
- OpenTelemetry dans l'application pour conserver une instrumentation portable.
- Artifact Registry pour les images conteneurisées.
- GitHub Actions pour CI; authentification vers Google Cloud par Workload Identity Federation si cette intégration est retenue, sans clé JSON de service persistante.

## 3. Environnements et frontières de sécurité

Chaque environnement doit avoir des ressources, identités et secrets distincts.

| Environnement | Usage | Données |
|---|---|---|
| Local | Développement individuel | Données fictives |
| CI | Tests automatisés éphémères | Fixtures synthétiques |
| Préproduction | Validation fonctionnelle et sécurité | Données synthétiques ou anonymisées |
| Production | Service destiné aux clients | Données réelles autorisées |

- Projet Google Cloud distinct par environnement, au minimum séparation stricte des projets non-production et production.
- Comptes de service dédiés avec privilège minimal.
- Aucun accès direct d'un développeur à la base de production par défaut.
- Accès d'urgence temporaire, approuvé, journalisé et révoqué après intervention.
- Règles réseau entrantes restrictives; services de données non exposés à Internet.
- Les permissions métier multi-tenant dans l'application restent obligatoires : l'isolation réseau/cloud ne remplace pas les contrôles par organizationId.

## 4. Flux de requête

1. Le navigateur résout le domaine via Cloud DNS.
2. Le trafic HTTPS arrive sur le Load Balancer et traverse les règles Cloud Armor.
3. La requête est dirigée vers l'application Cloud Run.
4. L'application authentifie l'utilisateur et vérifie son appartenance à l'organisation et la permission demandée.
5. Les lectures/écritures passent par Prisma vers PostgreSQL via le chemin réseau privé.
6. Les fichiers sont déposés dans Cloud Storage par flux serveur ou URL signée à durée courte; aucun compartiment n'est public.
7. Les événements techniques et actions sensibles sont journalisés sans mots de passe, jetons ni données financières inutiles.

## 5. Haute disponibilité, sauvegarde et reprise

### Haute disponibilité régionale

- Exécuter l'application sur une plateforme régionale redondante.
- Configurer Cloud SQL en haute disponibilité régionale lorsque la configuration choisie le permet.
- Tester le comportement pendant une indisponibilité d'instance, de zone et de dépendance.
- Les composants partagés (DNS, identité, secrets, réseau, stockage) doivent être inclus dans les tests de panne.

### Reprise après sinistre

- Sauvegardes chiffrées et protégées contre la suppression accidentelle.
- Copie des sauvegardes critiques dans une région secondaire choisie après analyse des coûts, de la résidence des données et des services disponibles.
- Documenter les procédures de restauration PostgreSQL et de récupération des objets.
- Effectuer des exercices de restauration; une sauvegarde non restaurée n'est pas considérée comme vérifiée.
- Une réplication inter-région peut être étudiée pour réduire la perte de données, mais elle est asynchrone et peut entraîner des coûts et des contraintes supplémentaires.

### Objectifs de reprise à valider

Les objectifs suivants sont des cibles de conception, pas des garanties contractuelles :

- Disponibilité applicative visée : 99,9 % mensuelle après validation des dépendances et du dispositif d'exploitation.
- RPO régional initial à définir après choix de la stratégie de réplication et tests de restauration.
- RTO initial à définir après exercices chronométrés.
- Ne pas annoncer RPO de quelques minutes ou RTO d'une heure avant preuve mesurée.

## 6. Capacité et dimensionnement

Aucune taille de machine n'est figée dans ce document. Le dimensionnement sera établi à partir de tests de charge et de mesures.

Mesures requises :
- utilisateurs actifs simultanés et requêtes par seconde;
- latence p50, p95 et p99 des principales API;
- CPU, mémoire, concurrence et démarrages à froid de l'application;
- connexions PostgreSQL, CPU, mémoire, IOPS, stockage et retard de réplication;
- taille et croissance des documents;
- volume de transfert sortant;
- fréquence des tâches PDF, exports et notifications.

Le pool de connexions PostgreSQL doit être borné et adapté au nombre maximal d'instances applicatives. Le scaling applicatif ne doit pas pouvoir épuiser les connexions de la base.

## 7. Estimation des coûts — méthode, pas devis

Aucun montant mensuel n'est approuvé. Les estimations précédentes sont des enveloppes indicatives uniquement et ne doivent pas être utilisées comme devis.

Avant toute sélection, construire un modèle de coût incluant :
- heures mensuelles de calcul applicatif et nombre minimal d'instances;
- Cloud SQL : vCPU, RAM, stockage, haute disponibilité, sauvegardes et PITR;
- Load Balancer, Cloud Armor, DNS et éventuel CDN;
- Cloud Storage : capacité, opérations, versions et rétention;
- transferts Internet et inter-régions;
- journaux, métriques, traces et durée de conservation;
- région de secours et exercices de restauration;
- taxes applicables et devise de facturation.

Comparer le coût mensuel, le coût annuel, le coût d'une panne régionale et le coût de sortie/migration. Utiliser le calculateur officiel Google Cloud avec des références régionales précises avant de présenter un budget final. Comparer ensuite le même profil de charge sur AWS et Azure.

## 8. Portabilité et stratégie multi-cloud

La portabilité signifie que l'application peut être reconstruite et déplacée; elle ne signifie pas que tous les services managés sont interchangeables automatiquement.

- Image OCI standard pour l'application et les workers.
- PostgreSQL standard, migrations versionnées et sauvegardes exportables.
- Couche d'abstraction pour le stockage objet; éviter d'exposer les SDK cloud dans les domaines métier.
- OpenTelemetry pour l'instrumentation.
- Terraform pour décrire les ressources, avec modules spécifiques au fournisseur isolés.
- Configuration par variables et secrets injectés à l'exécution.
- Documenter les différences entre Cloud SQL, RDS et Azure Database for PostgreSQL.
- Ne pas exploiter simultanément trois clouds au lancement : cela multiplierait les coûts, les permissions et la charge d'exploitation.

## 9. Contrôles obligatoires avant production

- Analyse des menaces et revue de sécurité.
- Tests d'isolation entre organisations.
- Tests d'intrusion applicatifs et vérification des dépendances.
- Tests de charge avec seuils d'acceptation définis.
- Tests de basculement et de restauration.
- Vérification de la résidence, du traitement et de la conservation des données.
- Politique de rétention et suppression des données.
- Alertes opérationnelles avec responsables et procédures d'intervention.
- Revue des coûts et limites budgétaires.
- Validation écrite du propriétaire avant tout achat, provisionnement ou déploiement.

## 10. Étapes suivantes sans dépense

1. Valider ce document d'architecture.
2. Faire une matrice de disponibilité régionale des services Google Cloud requis.
3. Construire un modèle de coûts détaillé avec le calculateur officiel, sans créer de ressources.
4. Définir les modules Terraform et les conventions de configuration sans exécuter `terraform apply`.
5. Continuer le développement local et les tests avec données fictives.
6. Revenir devant le propriétaire avec les résultats et les décisions nécessitant validation.

**Interdictions persistantes :** aucune souscription, aucun achat, aucune ressource cloud créée, aucune base réelle connectée, aucun secret ajouté au dépôt, aucun déploiement en production sans autorisation explicite.
