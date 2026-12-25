# UNIVORA BUSINESS — Dossier de dimensionnement cloud

> Statut : étude d'architecture et de capacité préliminaire. Aucun service cloud n'a été créé, aucune base réelle n'est connectée et aucun coût n'a été engagé.
> Date de vérification documentaire : 25 décembre 2026.

## 1. Décision d'architecture proposée

- Fournisseur prioritaire à étudier : Google Cloud.
- Région applicative et base principale candidate : `africa-south1` (Johannesburg).
- Application : Next.js / React / TypeScript, empaquetée en conteneur OCI, exécutée sur Cloud Run.
- Données : Cloud SQL for PostgreSQL, réseau privé, sauvegardes automatiques et restauration à un instant donné.
- Fichiers : Cloud Storage, bucket privé, accès signé et limité dans le temps.
- Sécurité réseau : HTTPS via Load Balancer, Cloud Armor à évaluer, aucun accès public direct à PostgreSQL.
- Secrets : Secret Manager. Déploiement : GitHub Actions avec Workload Identity Federation, Terraform pour l'infrastructure.
- Architecture applicative : monolithe modulaire. Pas de Kubernetes, Redis, Pub/Sub ou microservices au lancement sans besoin mesuré.

Cette architecture est une cible de conception, pas une infrastructure déployée.

## 2. Disponibilité régionale vérifiée

| Fournisseur | Région candidate | Services vérifiés | Conclusion |
|---|---|---|---|
| Google Cloud | Johannesburg `africa-south1` | Cloud Run, Cloud SQL PostgreSQL, Cloud Storage | Candidat prioritaire cohérent |
| AWS | Cape Town `af-south-1` | Région AWS et endpoint RDS régional confirmés ; le choix exact de classe RDS et des services annexes reste à vérifier | Alternative crédible, étude détaillée à poursuivre |
| Microsoft Azure | South Africa North (Johannesburg) | Azure Database for PostgreSQL Flexible Server répertorié dans la région | Alternative crédible ; vérifier SKU, zones et fonctions avant décision |

Les catalogues régionaux et éditions évoluent. Avant toute souscription, vérifier dans le portail du fournisseur la disponibilité réelle du SKU, des zones, des sauvegardes géo-redondantes, des quotas et des fonctions réseau dans le compte concerné.

## 3. Dimensionnement initial — hypothèses de travail

Les chiffres ci-dessous sont des tailles de départ à tester, non des garanties de capacité. Ils supposent un lancement contrôlé avec une charge modérée, des opérations CRUD métier, des exports PDF/CSV et une croissance progressive.

### Application Cloud Run

| Paramètre | Départ recommandé pour test de charge | Ajustement |
|---|---:|---|
| CPU | 1 à 2 vCPU par instance | Monter si CPU soutenu ou latence augmente |
| Mémoire | 1 à 2 GiB par instance | Mesurer le pic mémoire et les OOM |
| Concurrence | Commencer à 20 requêtes/instance | Ajuster selon latence, CPU et mémoire |
| Instances minimum | 0 en environnement non critique ; 1 si démarrage à froid inacceptable | Le minimum augmente les coûts d'inactivité |
| Instances maximum | Limite initiale contrôlée de 10 | Augmenter après tests et vérification DB |
| Timeout | Définir selon les routes ; déplacer les exports longs vers un job si nécessaire | Ne pas bloquer les requêtes web |

Ne pas utiliser le nombre maximal d'instances comme substitut à la capacité PostgreSQL. Le pool de connexions doit être borné et testé ; la limite d'instances doit tenir compte du nombre de connexions possibles vers la base.

### PostgreSQL managé

| Élément | Base de test | Cible de production à valider |
|---|---|---|
| Classe | Instance non-HA de petite/moyenne taille pour tests | Dedicated-core, dimensionnée à partir des mesures |
| CPU / RAM | Point de départ d'essai : 2 vCPU / 8 GiB | Augmenter selon CPU, mémoire, IOPS et connexions |
| Stockage | SSD initial 50–100 GiB | Croissance surveillée, marge de capacité et coûts |
| Réseau | IP privée et accès applicatif contrôlé | Aucun endpoint DB public |
| Sauvegarde | Automatique, rétention de test documentée | PITR, politique de rétention et copie hors région à définir |
| Haute disponibilité | Désactivée en test si non nécessaire | Activer régional HA après analyse de criticité et de budget |

Cloud SQL Enterprise et Enterprise Plus ne proposent pas exactement les mêmes familles de machines dans chaque région. À Johannesburg, vérifier la matrice régionale avant de figer le SKU. Une instance HA implique des ressources redondantes et un coût supérieur ; ne pas la considérer comme incluse gratuitement.

### Stockage documentaire

- Commencer par un bucket privé pour factures, devis et pièces jointes.
- Séparer les environnements et, si nécessaire, les catégories de documents.
- Chiffrer au repos et en transit ; ne jamais exposer les objets publiquement.
- Générer des URL signées à durée courte après contrôle d'autorisation côté serveur.
- Définir une politique de cycle de vie pour les exports temporaires.
- Mesurer stockage moyen, croissance mensuelle, opérations et volume téléchargé.

## 4. Sécurité et isolation des entreprises

- Chaque donnée métier doit être liée à une organisation et filtrée côté serveur.
- Vérifier les droits à chaque opération ; ne jamais faire confiance à un organizationId fourni par le navigateur.
- PostgreSQL non public, secrets hors du dépôt Git, permissions IAM minimales.
- Journaliser les actions sensibles sans écrire de mots de passe, jetons ou données personnelles inutiles dans les logs.
- Sauvegardes chiffrées et tests de restauration réguliers.
- Séparer projets, comptes de service, secrets et données de développement, préproduction et production.
- Ne jamais utiliser de données réelles de clients en développement ou en test.
- Ajouter des limites de débit sur authentification, exports et routes sensibles.

## 5. Méthode de calcul des coûts

Aucun total mensuel ou annuel ferme n'est donné à ce stade : il manquerait le nombre d'organisations actives, d'utilisateurs simultanés, de requêtes, les durées CPU, le stockage, les téléchargements, la rétention des sauvegardes, le besoin HA et les objectifs de disponibilité. Donner un prix fixe sans ces données serait trompeur.

Le modèle de coût doit additionner au minimum :

1. Cloud Run : vCPU-secondes, GiB-secondes, requêtes, instances minimales et éventuels jobs.
2. Cloud SQL : CPU, mémoire, stockage SSD, sauvegardes, haute disponibilité, éventuels read replicas et trafic.
3. Cloud Storage : volume stocké, opérations, récupération, réplication et sorties réseau.
4. Réseau : Load Balancer, Cloud Armor, sorties Internet, transferts inter-régions et connectivité privée.
5. Observabilité : journaux conservés, métriques, traces et alertes.
6. Sécurité et livraison : Secret Manager, Artifact Registry, KMS si nécessaire, éventuels outils tiers.
7. Taxes, devise de facturation, frais de paiement et variations de change à examiner séparément.

Calculer trois scénarios : pilote contrôlé, croissance initiale, production avec HA. Pour chaque scénario, afficher le coût mensuel et annuel, les hypothèses, le coût par organisation active et une marge de sécurité. Les prix affichés par les calculateurs sont régionaux et peuvent changer ; utiliser les calculateurs officiels au moment de la décision.

## 6. Facteurs qui peuvent modifier le dimensionnement

À collecter lors des tests :
- organisations actives par jour et par mois ;
- utilisateurs simultanés et requêtes par seconde au pic ;
- temps de réponse p50, p95 et p99 ;
- CPU et mémoire par instance Cloud Run ;
- nombre de connexions DB, CPU, mémoire, IOPS et temps des requêtes lentes ;
- documents créés, taille moyenne, stockage total et téléchargements par mois ;
- fréquence et durée des exports PDF/CSV ;
- volume de journaux et rétention ;
- objectifs RPO et RTO validés par les responsables métier.

## 7. Continuité, sauvegardes et reprise

- Définir les objectifs RPO/RTO avant de choisir la topologie HA/DR.
- HA régionale pour réduire l'interruption liée à une panne de zone, si le budget le permet.
- Copie de sauvegarde dans une région secondaire seulement après analyse de résidence des données, disponibilité du service et coûts de transfert.
- Tester périodiquement la restauration complète, l'intégrité des données et la reprise de l'application.
- Documenter les responsabilités, procédures d'incident, alertes et escalades.
- Ne pas annoncer un RPO/RTO garanti tant qu'il n'a pas été testé.

## 8. Portabilité vers AWS et Azure

Conserver les éléments portables : images OCI, PostgreSQL standard, Prisma, Terraform avec modules séparés, OpenTelemetry, stockage via une interface applicative et configuration par variables d'environnement.

| Besoin | Google Cloud | AWS | Azure |
|---|---|---|---|
| Conteneurs managés | Cloud Run | App Runner ou ECS Fargate | Container Apps |
| PostgreSQL managé | Cloud SQL | Amazon RDS for PostgreSQL | Azure Database for PostgreSQL Flexible Server |
| Objets | Cloud Storage | S3 | Blob Storage |
| Secrets | Secret Manager | Secrets Manager | Key Vault |
| Observabilité | Cloud Logging / Monitoring | CloudWatch | Azure Monitor |

Une migration n'est pas automatique : IAM, réseau, stockage objet, sauvegardes, observabilité, CI/CD et mécanismes de secrets devront être adaptés. Prévoir un test de restauration PostgreSQL et une répétition de migration avant tout changement de fournisseur.

## 9. Conditions préalables à toute décision d'achat

1. Valider les régions et SKU exacts dans le compte cloud.
2. Construire une charge de test représentative sans données clients.
3. Mesurer les performances et connexions PostgreSQL.
4. Générer un devis détaillé avec les calculateurs officiels et les hypothèses écrites.
5. Vérifier les obligations juridiques et fiscales applicables en RDC et dans les pays ciblés.
6. Obtenir une validation explicite du budget et du fournisseur avant toute création de ressource payante.

## 10. Références officielles consultées

- Google Cloud Run — régions et configuration : https://docs.cloud.google.com/run/docs/setup
- Google Cloud SQL PostgreSQL — disponibilité régionale : https://docs.cloud.google.com/sql/docs/postgres/region-availability-overview
- Google Cloud SQL — tarifs : https://cloud.google.com/sql/pricing
- Google Cloud Run — tarifs : https://cloud.google.com/run/pricing
- Google Cloud Storage — tarifs : https://cloud.google.com/storage/pricing
- Google Cloud — tarifs réseau : https://cloud.google.com/vpc/network-pricing
- AWS — régions et zones RDS : https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.RegionsAndAvailabilityZones.html
- AWS — tarifs RDS PostgreSQL : https://aws.amazon.com/rds/postgresql/pricing/
- Azure — régions et capacités PostgreSQL Flexible Server : https://learn.microsoft.com/azure/postgresql/flexible-server/overview

---
**État :** dossier de dimensionnement préliminaire documenté. Pas de compte cloud créé, pas de ressource provisionnée, pas de test de charge exécuté, aucun devis final ni engagement financier.
