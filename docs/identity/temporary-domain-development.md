# Développement sans domaine personnalisé

## Configuration provisoire retenue

Le site Wix public conserve son adresse actuelle :

- Site Wix : https://headless-lzllnhsrynb-jephtemanwana-140d.wix-site-host.com/
- Origine Wix autorisée à enregistrer dans le client Headless : https://headless-lzllnhsrynb-jephtemanwana-140d.wix-site-host.com

L'application DORÉXIA reste sur le projet Vercel de prévisualisation. Pour les URL de déploiement Vercel, utiliser les variables système Vercel (notamment `VERCEL_URL` et, si disponible pour l'environnement, `VERCEL_BRANCH_URL`) plutôt que coder en dur une URL de déploiement éphémère. Une URL canonique explicite peut être fournie par `DOREXIA_APP_BASE_URL`.

## Variables serveur

Configurer uniquement dans les variables d'environnement du projet Vercel Preview, jamais dans le navigateur ni dans Git :

- `DOREXIA_APP_BASE_URL` : URL HTTPS canonique de l'application de prévisualisation, si une URL stable de branche est retenue.
- `WIX_REDIRECT_URI` : URL exacte de callback HTTPS de l'application, par exemple `https://<hôte-vercel-preview>/api/auth/wix/callback`.
- `WIX_SITE_ID` : identifiant du site Wix documenté dans `.env.example`.
- `WIX_CLIENT_ID` et `WIX_API_KEY` : à configurer après création du client Headless et de la clé API Wix avec les permissions minimales nécessaires.
- `WIX_TOKEN_ENCRYPTION_KEY` : clé aléatoire de 32 octets encodée en Base64, uniquement côté serveur.

Ne jamais créer de valeurs factices en production, coller de secrets dans le chat, ni committer de vrais secrets.

## Contrôle d'origine et sécurité

- Les routes d'authentification DORÉXIA qui modifient l'état continuent d'exiger une origine identique exacte via `isSameOriginRequest`. Ne pas autoriser globalement l'origine Wix dans ce contrôle : un callback OAuth doit appliquer son propre contrôle `state` à usage unique, `nonce`, PKCE si applicable, validation stricte de l'URL de retour et protection contre le rejeu.
- Ne jamais transmettre un jeton DORÉXIA ou Wix dans une URL.
- Le retour du navigateur doit transporter uniquement un code d'autorisation opaque, court, à usage unique, lié à la session et à la transaction.
- L'API Wix, les jetons de membre et la clé de chiffrement restent exclusivement côté serveur.
- Ne jamais associer automatiquement deux comptes à partir d'une adresse e-mail non vérifiée.

## Blocage connu à lever avant un test Wix réel

La prévisualisation Vercel est protégée par SSO. Cette protection est au niveau du déploiement : une callback de prévisualisation ne sera pas joignable depuis le navigateur Wix tant que le SSO bloque les requêtes externes. Aucune modification de cette protection n'est autorisée à ce stade. Ne pas la désactiver sans accord explicite du propriétaire.

Options sans achat :
1. garder le SSO et développer/tester les routes localement ou dans un environnement de test accessible de façon contrôlée ;
2. demander explicitement l'autorisation d'ouvrir uniquement la prévisualisation pour un test externe, sans toucher à la production ;
3. plus tard, connecter un domaine personnalisé et configurer les URL de redirection Wix sur ce domaine.

## État

Cette configuration documente le mode de travail sans domaine personnalisé. Elle ne prétend pas que le client Wix, la callback, les secrets ou la connexion réelle sont déjà configurés. Aucun changement au site Wix, à la production Vercel, au DNS ou aux paramètres de sécurité n'est effectué par cette préparation.
