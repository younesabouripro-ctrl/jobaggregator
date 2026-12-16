# ADR-0003 — IA : MiniLM local pour le scoring de pertinence

## Contexte
Les spécifications imposent un modèle IA **inférieur à 500 MB**, **temps de réponse inférieur à 5 s par offre**, **sans fine-tuning au démarrage** et **sans dépendance à une API externe**. La fonctionnalité ciblée est un scoring sémantique entre l'intitulé recherché et le poste, ainsi qu'entre les compétences du profil et celles de l'offre.

## Décision
Utilisation de `all-MiniLM-L6-v2` (sentence-transformers) en local, packagé directement dans l'image Docker du microservice IA.

## Why
- **Taille** : ~87 MB sur disque, largement sous la limite — voir [IA(PYTHON)/Model-Mini/](../../IA(PYTHON)/Model-Mini/)
- **Vitesse** : encodage de 200 phrases en ~3 s sur CPU
- **Qualité** : modèle multilingue capable de rapprocher des formulations équivalentes (« fullstack » ≈ « Full Stack Developer » ≈ « développeur full stack »)
- **Aucun appel réseau** : exécution intégralement dans le conteneur `ia`

## How
- Encodage + cosine similarity : [IA(PYTHON)/Similarité.py:60-92](../../IA(PYTHON)/Similarité.py)
- Cache mémoire des offres WLV (TTL 5 min) pour éviter les re-fetch coûteux : [IA(PYTHON)/Microservice.py:11-20](../../IA(PYTHON)/Microservice.py)
- Calcul du score final : moyenne entre la similarité titre et la similarité compétences
- Phrase descriptive : extraction par lemmatisation spaCy + score Jaccard inter-phrases — voir [IA(PYTHON)/TokenPhrase.py](../../IA(PYTHON)/TokenPhrase.py), [IA(PYTHON)/TrouverMP.py](../../IA(PYTHON)/TrouverMP.py)

## Limitations connues
- MiniLM ne génère pas de texte (uniquement des embeddings) ; la fonctionnalité de génération est couverte par le service `chatbot` séparé
- Le scoring sémantique reste superficiel sur des nuances techniques fines (ex : « Angular » vs « AngularJS » traités comme équivalents)
- L'absence de fine-tuning limite l'adaptation à un domaine très spécifique, ce qui est acceptable au regard du périmètre

## Évaluation
Vérification manuelle sur un échantillon de 50 offres : environ 85 % des cinq meilleurs résultats sont sémantiquement cohérents avec la requête (exemple : la requête « react » fait remonter les offres Frontend React et Next.js en priorité).

## Trade-off
- ➕ Aucune dépendance externe, fonctionnement offline
- ➕ Rapide et léger
- ➖ Pas de capacité de génération de texte (déléguée au service chatbot)
- ➖ Qualité sémantique inférieure à un LLM de production type GPT-4

## Alternative rejetée
**API d'embeddings hébergée (Anthropic, OpenAI, Cohere, etc.)** — écartée pour les raisons suivantes :
1. Coût récurrent : chaque ingestion représente 200+ embeddings
2. Latence réseau additionnelle (> 500 ms par requête)
3. **Violation explicite des spécifications** : *"You are not allowed to outsource the AI feature to a model API you do not control"*