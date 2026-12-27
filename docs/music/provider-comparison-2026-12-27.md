# UNIVORA Music — comparaison des moteurs (27 décembre 2026)

Statut : recherche documentaire et lecture du catalogue connecté uniquement. Aucune génération, aucun appel de création, aucune dépense.

## Résumé

| Moteur | Chanson avec voix | Instrumental | Durée publiée | Intégration documentée | Tarif observé dans le catalogue Runway |
|---|---|---|---|---|---|
| Eleven Music v2.5 | Oui; prompt ou plan de composition avec paroles par section | Oui, paramètre `force_instrumental` | 3 s à 10 min | API officielle `POST /v1/music`, plans de composition, streaming | Environ 900 crédits/minute selon le plan; le coût exact s'affiche avant génération |
| Google Lyria 3 Pro | Oui; paroles générées ou fournies, voix multilingues | Oui | Jusqu'à 184 s (3 min 4 s) | Gemini API / Google Cloud; modèle preview `lyria-3-pro-preview` | 0,08 USD/résultat en API Gemini; 8 crédits/résultat dans Runway |
| ACE Music v1 | Oui; paroles facultatives | Oui; sans paroles, le modèle génère une musique instrumentale | 30 à 360 s | API officielle ACE; identifiant API `acemusic1.0` | 0,12 USD/chanson en API ACE; 12 crédits/résultat dans Runway |

## Disponibilité réellement vérifiée dans Runway

Au 27 décembre 2026, le catalogue Runway retourné pour l'espace connecté marque les trois modèles ci-dessus `plan_required`, avec un plan minimum indiqué `standard`. Cela signifie que le catalogue les connaît, mais que l'accès effectif à la génération n'est pas confirmé pour cet espace. Les crédits listés sont des crédits Runway et ne doivent pas être convertis en dollars sans le tarif du plan correspondant.

## Points forts et réserves

### Eleven Music v2.5 — premier candidat d'intégration
- API publique documentée pour générer une piste depuis un prompt ou un plan de composition.
- Plans structurés avec jusqu'à 30 sections; chaque section peut contenir paroles, style et durée.
- Durée totale documentée jusqu'à 10 minutes; instrumentaux explicitement supportés.
- Sorties audio documentées jusqu'à 48 kHz selon modèle/format.
- L'API officielle annonce un usage commercial large sur les plans payants; les droits cinéma, télévision et grands jeux de studio exigent Enterprise. Vérifier le contrat applicable à DORÉXIA avant toute commercialisation.
- La documentation indique que le mode zéro rétention est réservé aux clients Enterprise. Ne pas envoyer de contenus confidentiels sans examiner les réglages de conservation et le contrat.
- Le coût public est d'environ 900 crédits/minute; le nombre de crédits inclus dépend du forfait. Le site affiche le coût avant génération. Le tarif par seconde observé dans Runway est une unité Runway distincte.
- Les forfaits affichés au 27 décembre 2026 commencent à 0 USD (Free, 10 000 crédits/mois), puis 6 USD/mois (Starter, 30 000 crédits), 22 USD/mois (Creator, 121 000 crédits) et 99 USD/mois (Pro, 600 000 crédits). Ces forfaits sont partagés entre les produits; l'accès API, la qualité et les droits exacts doivent être vérifiés avant toute activation.

### Google Lyria 3 Pro — candidat alternatif
- Génère des chansons complètes avec voix, paroles fournies ou générées, et instrumentaux.
- Jusqu'à 184 secondes; documentation actuelle en Preview.
- Le français figure dans les langues prises en charge publiées.
- Sortie audio avec watermark SynthID; filtres de sécurité et vérification de récitation.
- Prix officiel Google Cloud/Gemini observé : 0,08 USD par génération Lyria 3 Pro; tarif distinct du catalogue Runway. Le modèle reste en Preview et les conditions Google applicables doivent être vérifiées avant l'usage commercial en production.
- Tarif Runway observé : 8 crédits par résultat; cela ne représente pas le tarif direct Google Gemini API.

### ACE Music v1 — candidat à tester plus tard
- Documentation officielle ACE : paroles facultatives; sans paroles, génération instrumentale.
- Durée cible de 30 à 360 secondes; MP3 inclus, WAV ou FLAC possibles selon la documentation.
- Identifiant API officiel `acemusic1.0`; le catalogue Runway utilise l'alias distinct `ace-music-v1`.
- Prix API officiel observé : 0,12 USD par chanson. Le pack d'essai API affiché commence à 10 USD; la concurrence d'une tâche est incluse, mais l'accès API nécessite un solde. Les conditions ACE indiquent un usage commercial de l'Output, aucune utilisation des Inputs/Outputs pour l'entraînement, une rétention des fichiers audio de sept jours et l'absence d'indemnisation de copyright dans l'API standard. Le français n'est pas explicitement garanti dans la fiche modèle et doit être testé avant sélection.
- Tarif Runway observé : 12 crédits par résultat; ne pas confondre avec le tarif API ACE.

## Décision provisoire

1. **Lyria 3 Pro est le premier candidat pour un prototype francophone court** : le français est explicitement supporté, 184 secondes suffisent pour de nombreux morceaux et le tarif API publié est 0,08 USD par génération. Réserve : Preview.
2. **ACE Music v1 est le candidat pour des chansons plus longues** jusqu'à 6 minutes, à 0,12 USD par chanson, avec conditions API publiques favorables sur la propriété commerciale et l'absence d'entraînement sur les entrées/sorties. Réserve : vérifier la qualité du français et l'absence d'indemnisation copyright.
3. **Eleven Music v2.5 est le candidat pour le contrôle de composition avancé** et les pistes jusqu'à 10 minutes; son coût en crédits/minute est plus élevé et les droits dépendent du forfait.
4. Préparer une interface fournisseur côté serveur compatible avec ces trois API, sans secret ni appel réseau activé.
5. Ne pas implémenter de bascule automatique entre fournisseurs : le choix et le prix doivent être visibles et approuvés avant chaque tâche.
6. Aucun fournisseur ne doit être activé tant que file persistante, stockage privé, quotas, journal d'audit, consentement tarifaire et contrôles Sentinelle ne sont pas prêts.

## Sources principales

- Google, Lyria 3 pour les développeurs : https://blog.google/innovation-and-ai/technology/ai/lyria-3-developers/
- Google Cloud, spécifications Lyria 3 : https://docs.cloud.google.com/gemini/platform/models/lyria/lyria-3
- ElevenLabs, API Music : https://elevenlabs.io/docs/api-reference/music/compose
- ElevenLabs, plans de composition : https://elevenlabs.io/docs/eleven-api/guides/how-to/music/composition-plans
- ElevenLabs, offre et droits musicaux : https://elevenlabs.io/eleven-music-api
- ACE Music v1, API : https://acemusic.ai/api-docs/models/acemusic-v1/
- ACE Music API pricing : https://acemusic.ai/api-docs/pricing/
- ACE Music API Terms : https://acemusic.ai/api-terms/
- Google Gemini API pricing (Lyria 3 Pro) : https://cloud.google.com/model-garden/pricing
- ElevenLabs pricing : https://elevenlabs.io/pricing

