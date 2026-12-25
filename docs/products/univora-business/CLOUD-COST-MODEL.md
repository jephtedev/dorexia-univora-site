# UNIVORA BUSINESS — Modèle financier comparatif cloud (v1)

> Date de préparation : 25 décembre 2026. Statut : modèle de coûts prévisionnel, non contractuel. Aucun compte cloud, service payant ou abonnement n'a été créé.
> Important : les montants finaux par région ne sont pas renseignés lorsqu'un tarif régional exact n'a pas pu être confirmé dans les calculateurs officiels. Aucun prix ne doit être déduit d'un tarif affiché pour une autre région.

## 1. Objet et méthode

Comparer une architecture fonctionnellement équivalente pour UNIVORA BUSINESS, sans choisir définitivement le fournisseur :

- Google Cloud : Cloud Run + Cloud SQL for PostgreSQL + Cloud Storage.
- AWS : ECS avec Fargate + Amazon RDS for PostgreSQL + S3.
- Microsoft Azure : Container Apps + Azure Database for PostgreSQL Flexible Server + Blob Storage.

Comparer les coûts complets et non uniquement le calcul : base de données, stockage, sauvegardes, réseau, équilibrage, protection, logs, secrets, registre d'images et support éventuel.

Toutes les estimations seront exprimées en USD, avec 730 heures par mois et 8 760 heures par an comme convention de calcul. La facture réelle peut varier selon la consommation, les taxes, le change, les remises, le programme commercial et les prix régionaux.

## 2. Scénarios de charge de travail

Ces scénarios sont des hypothèses destinées à alimenter les calculateurs et les tests. Ils ne représentent ni une prévision commerciale ni une capacité garantie.

| Paramètre | Pilote | Croissance | Production renforcée |
|---|---:|---:|---:|
| Organisations actives / mois | 25 | 150 | 500 |
| Utilisateurs simultanés au pic | 5 | 25 | 75 |
| Requêtes applicatives / mois | 1 million | 5 millions | 20 millions |
| Application — CPU indicatif | 1 vCPU | 2 vCPU | 2 vCPU |
| Application — mémoire indicative | 2 GiB | 4 GiB | 4 GiB |
| Nombre maximal d'instances | 2 | 5 | 15 |
| PostgreSQL — CPU indicatif | 2 vCPU | 4 vCPU | 8 vCPU |
| PostgreSQL — mémoire indicative | 8 GiB | 16 GiB | 32 GiB |
| Stockage DB initial | 50 GiB | 200 GiB | 500 GiB |
| Documents stockés | 100 GiB | 500 GiB | 2 TiB |
| Sortie réseau estimée | 100 GiB/mois | 500 GiB/mois | 2 TiB/mois |
| Haute disponibilité DB | Non | À arbitrer | Oui, à chiffrer |

Les tailles CPU/RAM doivent être confirmées par les tests. Le nombre d'organisations ne permet pas à lui seul de dimensionner le système : les habitudes d'utilisation, la taille des documents, les rapports et les pointes de trafic comptent davantage.

## 3. Architecture équivalente par fournisseur

| Couche | Google Cloud | AWS | Microsoft Azure |
|---|---|---|---|
| Région candidate | Johannesburg `africa-south1` | Cape Town `af-south-1` | South Africa North |
| Conteneurs | Cloud Run | ECS Fargate | Container Apps |
| PostgreSQL | Cloud SQL | RDS for PostgreSQL | Flexible Server |
| Fichiers | Cloud Storage | S3 | Blob Storage |
| Secrets | Secret Manager | Secrets Manager | Key Vault |
| Logs / métriques | Cloud Logging / Monitoring | CloudWatch | Azure Monitor |
| Images OCI | Artifact Registry | ECR | Azure Container Registry |
| Infrastructure | Terraform | Terraform | Terraform |

**Réserve AWS :** confirmer dans le calculateur et la documentation de chaque service la disponibilité effective dans `af-south-1`, notamment ECS/Fargate, le type d'instance RDS choisi, les options de stockage et les services réseau. Ne pas utiliser les prix App Runner publiés pour quelques régions comme s'ils s'appliquaient à Cape Town.

**Réserve Azure :** confirmer la disponibilité des SKU exacts de Container Apps, PostgreSQL, stockage et fonctions réseau dans South Africa North. La page tarifaire Azure affiche des tarifs dépendant de la région, de la devise et de l'offre commerciale.

## 4. Structure du calcul mensuel

Pour chaque fournisseur et chaque scénario, utiliser la formule suivante :

`Total mensuel = Calcul + PostgreSQL + Stockage + Sauvegardes + Réseau + Sécurité + Observabilité + Livraison + Support + Taxes`

Détail :

1. **Calcul applicatif** : vCPU-secondes, mémoire-secondes, requêtes ou capacité provisionnée, nombre d'instances minimales, jobs et durée d'exécution.
2. **PostgreSQL** : vCPU-heures, mémoire-heures, type de machine, édition, stockage, IOPS/throughput éventuels, haute disponibilité, réplicas.
3. **Sauvegardes** : taille consommée, rétention, PITR, copie inter-région et restaurations.
4. **Stockage objet** : GiB-mois, opérations, classe de stockage, récupération, réplication et suppression.
5. **Réseau** : load balancer, WAF, sortie Internet, transferts inter-zones/régions, NAT et connectivité privée.
6. **Sécurité** : secrets, KMS si nécessaire, protections réseau et outils de sécurité supplémentaires.
7. **Observabilité** : ingestion et rétention des logs, métriques, traces, alertes.
8. **Livraison** : registre d'images, stockage des artefacts et exécutions CI/CD éventuellement facturées.
9. **Support et fiscalité** : support commercial, taxes, frais de paiement et taux de change.

Coût annuel théorique = coût mensuel estimé × 12. Ajouter séparément les coûts ponctuels de migration, mise en place, audit, tests de reprise et accompagnement.

## 5. Feuille de saisie des calculateurs

Remplir cette grille à partir des calculateurs officiels, avec le même scénario et les mêmes unités pour les trois fournisseurs :

| Poste | Pilote | Croissance | Production renforcée |
|---|---:|---:|---:|
| Calcul applicatif — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| PostgreSQL — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Stockage DB — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Sauvegardes — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Stockage objets — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Réseau / Load Balancer / WAF — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Logs / métriques / secrets / registre — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| Support / taxes — USD/mois | À chiffrer | À chiffrer | À chiffrer |
| **Total mensuel** | **À calculer** | **À calculer** | **À calculer** |
| **Total annuel** | **À calculer** | **À calculer** | **À calculer** |
| **Coût par organisation active / mois** | **À calculer** | **À calculer** | **À calculer** |

Ne pas remplacer les cellules « À chiffrer » par une estimation arbitraire. Les calculateurs doivent être réglés sur la région et le SKU réels.

## 6. Sources tarifaires officielles

### Google Cloud

- Cloud Run : https://cloud.google.com/run/pricing
- Cloud SQL : https://cloud.google.com/sql/pricing
- Calculateur : https://cloud.google.com/products/calculator
- Cloud Storage : https://cloud.google.com/storage/pricing
- Réseau : https://cloud.google.com/vpc/network-pricing

Cloud Run facture selon la configuration de facturation, les ressources consommées et la région. Cloud SQL facture notamment CPU, mémoire, stockage et options HA ; la page de prix permet de choisir Johannesburg. Ne pas reprendre le tarif par défaut d'une autre région comme tarif Johannesburg.

### AWS

- Calculateur officiel : https://calculator.aws/
- RDS PostgreSQL : https://aws.amazon.com/rds/postgresql/pricing/
- ECS : https://aws.amazon.com/ecs/pricing/
- Fargate : https://aws.amazon.com/fargate/pricing/
- S3 : https://aws.amazon.com/s3/pricing/

Le calculateur AWS permet de sélectionner les régions prises en charge et d'obtenir les coûts mensuels et sur 12 mois. Il ne faut pas supposer que les crédits Free Tier s'appliquent : le calculateur peut les exclure par défaut.

### Microsoft Azure

- PostgreSQL Flexible Server : https://azure.microsoft.com/pricing/details/postgresql/flexible-server/
- Calculateur : https://azure.microsoft.com/pricing/calculator/
- Container Apps : https://azure.microsoft.com/pricing/details/container-apps/
- Blob Storage : https://azure.microsoft.com/pricing/details/storage/blobs/

Azure indique que les estimations varient selon la région, l'offre, la devise et le taux de change. Les prix doivent être calculés avec la région South Africa North sélectionnée.

## 7. Règles de décision

Aucun fournisseur ne sera sélectionné sur le seul prix de calcul.

Pondération de comparaison proposée :
- 25 % coût total prévisionnel et prévisibilité ;
- 20 % disponibilité régionale et latence pour les utilisateurs visés ;
- 20 % sécurité, sauvegardes et reprise ;
- 15 % simplicité d'exploitation ;
- 10 % portabilité et risque de dépendance fournisseur ;
- 10 % capacité de montée en charge.

Les critères de conformité et de résidence des données sont des conditions obligatoires à vérifier, pas des points compensables par un prix inférieur.

## 8. Décision provisoire

- Google Cloud reste le candidat prioritaire à chiffrer en premier, en raison de l'architecture déjà étudiée autour de Cloud Run et Cloud SQL à Johannesburg.
- AWS et Azure restent des alternatives ouvertes.
- Aucun classement tarifaire n'est établi tant que les SKU régionaux et les devis comparables ne sont pas confirmés.
- Aucun budget n'est autorisé.
- Aucune ressource ne doit être provisionnée sans validation explicite.

## 9. Validation nécessaire pour transformer ce modèle en devis

Pour affiner les scénarios, obtenir :
- nombre d'entreprises clientes visé à 6 et 12 mois ;
- utilisateurs simultanés attendus au pic ;
- volume moyen de factures, devis et pièces jointes par entreprise ;
- taille moyenne des fichiers ;
- disponibilité attendue (heures ouvrables ou 24/7) ;
- RPO/RTO souhaités et durée de conservation des sauvegardes.

**État :** modèle comparatif et hypothèses documentés. Tarifs régionaux complets non confirmés, totaux mensuels/annuels non calculés, aucun compte ni service cloud créé, aucun engagement financier.
