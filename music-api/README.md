# UNIVORA Music API — fondation sécurisée

Microservice Node.js natif, indépendant du site vitrine et du fournisseur musical.

## État actuel
- `GET /health` : contrôle de disponibilité.
- `GET /v1/music/capabilities` : modes et limites annoncés.
- `POST /v1/music/generations` : valide session, brief et charte éditoriale, puis répond volontairement `503 MUSIC_PROVIDER_NOT_CONFIGURED`.
- Aucun fournisseur n'est appelé, aucune génération n'est simulée, aucun crédit ou paiement n'est consommé.
- Le service refuse les origines non autorisées, limite le corps JSON, applique une limite de requêtes par utilisateur authentifié et exige un jeton utilisateur HS256 signé par le système d'authentification.

## Démarrage local
```bash
npm test
npm start
```

Variables nécessaires pour autoriser l'API privée :
- `UNIVORA_AUTH_JWT_SECRET` : secret HS256 d'au moins 32 caractères, partagé uniquement avec le service d'authentification.
- `UNIVORA_AUTH_JWT_ISSUER` : émetteur attendu du jeton.
- `UNIVORA_AUTH_JWT_AUDIENCE` : audience attendue.
- `UNIVORA_ALLOWED_ORIGINS` : liste séparée par des virgules des origines exactes autorisées.
- `PORT` : port HTTP (8787 par défaut).

Le service ne crée pas de jetons et ne remplace pas l'authentification de l'application. Il attend un jeton utilisateur existant. Ne jamais placer le secret JWT ni les clés d'un fournisseur musical dans le navigateur.

## Prochaine intégration obligatoire avant génération réelle
1. Connecter l'authentification existante de DORÉXIA au format de jeton convenu (issuer/audience/secret).
2. Ajouter un adaptateur fournisseur côté serveur, avec sélection du modèle et gestion des erreurs.
3. Ajouter une file de tâches persistante et une base de données; le limiteur par utilisateur actuel est en mémoire et ne convient pas à un déploiement multi-instance.
4. Ajouter le stockage privé des fichiers audio et des URL temporaires.
5. Ajouter quotas, estimation des coûts, consentement explicite avant chaque génération payante, et journal d'audit.
6. Ajouter une modération sémantique réelle en complément du filtre lexical; ce filtre ne suffit pas à lui seul.

## Limites de sécurité
Le service est une fondation de développement, pas une mise en production. Déployer uniquement après intégration de l'authentification, du stockage, du rate limiting distribué, de la file persistante, des tests de sécurité et de l'adaptateur fournisseur.
