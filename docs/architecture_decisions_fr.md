# SPÉCIFICATIONS PRODUIT & ARCHITECTURAL DECISION RECORDS (ADR)

Ce document constitue la source unique de vérité concernant les choix d'ingénierie, la conception algorithmique, le cycle de vie des données et les mesures de sécurité de la plateforme JOB_AGGREGATOR.

---

## 1. MÉTRIQUES PRODUIT & STRATÉGIE CONCURRENTIELLE

### Contexte du Marché & Définition du Problème
* **Le Problème :** Les plateformes d'emploi techniques souffrent d'une extrême fragmentation, de payloads textuels non standardisés et d'un ciblage taxonomique imprécis. Les candidats perdent une bande passante cognitive importante à analyser des définitions de salaire inconsistantes et des stacks techniques ambiguës à travers plusieurs portails.
* **Notre Proposition de Valeur :** Une plateforme d'agrégation technique à haute fréquence qui extrait la télémétrie réelle des écosystèmes d'emploi en production, normalise les schémas de données de manière déterministe et implémente un pipeline de traitement isolé pour calculer des vecteurs de correspondance précis et multidimensionnels entre le profil et l'offre.

### Justification de l'Interface du Dashboard
* **Hypothèse Produit :** La recherche textuelle traditionnelle introduit une latence de traitement pour l'utilisateur. En exécutant l'extraction d'attributs et la corrélation de profil *avant* l'étape de rendu (rendering), l'efficacité analytique de l'utilisateur augmente linéairement avec le volume de recherche.
* **KPIs & Validation du Succès :**
  * La latence globale du système doit rester $\le 200\text{ms}$ sur les requêtes indexées standards.
  * La courbe de distribution des scores doit minimiser les faux positifs via des contraintes de similarité pondérées de Jaccard / Cosinus.
  * Le taux de réussite du parsing de données doit maintenir un seuil de validation $\ge 98.5\%$ face aux chaînes de caractères brutes et non structurées reçues en entrée.

---

## 2. ARCHITECTURAL DECISION RECORDS (ADR)

### ADR #01 : Micro-Architecture Distribuée Fullstack
* **Contexte :** Le système doit gérer deux charges de travail concurrentes : la réhydratation rapide des composants frontend (event-driven) et des threads lourds d'exécution pour le parsing de texte.
* **Décision :** Séparation des responsabilités en utilisant Next.js (App Router, React 19) pour la couche de présentation et FastAPI (Python 3.11) pour la couche d'orchestration et de calcul backend.
* **Implémentation :** Le frontend s'appuie sur des états réseau unifiés (`@tanstack/react-query`) pour consommer les données des routeurs FastAPI (`/routes/offers.py`).
* **Alternative Rejetée :** Une architecture monolithique en Node.js/Express. Rejetée en raison du blocage de la boucle d'événements (event loop) monothread lors de l'exécution de la tokenisation de chaînes de caractères et des flux de classification locale à forte charge CPU.
* **Compromis (Trade-offs) :** Introduit des contextes d'exécution distribués, nécessitant un découplage réseau explicite et des configurations strictes du Cross-Origin Resource Sharing (CORS) dans `backend/main.py`.

### ADR #02 : Collecte Déterministe des Données & Contrôles de Flux (Throttling)
* **Contexte :** Intégration de l'écosystème de production de WeLoveDevs via une spécification OpenAPI 3.0, soumise à une validation structurelle stricte et à un plafond de rate-limit en amont ($1\text{ req/sec}$).
* **Décision :** Conception d'un pipeline d'ingestion asynchrone (`backend/routes/offers.py`) gérant la pagination par lots avec des barrières explicites d'atténuation du rate-limit.
* **Implémentation :** La boucle d'ingestion encapsule les requêtes d'exécution avec un décorateur de fenêtre glissante (`backend/routes/limiter.py`) imposant un intervalle de pause strict $\ge 1.0\text{s}$ entre chaque appel sortant. Les schémas de données entrants passent par des pipelines de validation stricts, nettoyant les variations de salaire et unifiant les métriques géographiques dans des schémas standardisés avant la persistance en base.
* **Compromis (Trade-offs) :** Des cycles de synchronisation d'ingestion retardés sont acceptés pour préserver l'intégrité du jeton de connexion et garantir une conformité absolue avec le SLA du fournisseur.

### ADR #03 : Couche d'Extraction Locale Isolée (Fonctionnalité IA)
* **Contexte :** Les exigences de classification et de parsing de mots-clés doivent respecter les politiques d'isolation des données, fournir des réponses en moins d'une seconde et respecter un budget de stockage local inférieur à $500\text{ Mo}$.
* **Décision :** Déploiement d'un microservice de parsing localisé (`IA(PYTHON)/Microservice.py`) utilisant un modèle léger (`Model-Mini/`) embarqué directement dans l'espace de stockage du conteneur backend.
* **Implémentation :** Les payloads textuels extraits des offres entrantes sont tokenisés localement. Le script extrait les exigences techniques et les compare aux tableaux du profil utilisateur via des métriques vectorielles, évitant ainsi tout appel réseau à un LLM distant.
* **Alternative Rejetée :** Appels d'API vers des modèles cloud (OpenAI API / Anthropic). Rejetés en raison de la latence réseau induite ($>1.5\text{s}$ par appel), des coûts de facturation des jetons externes et de la violation structurelle des mandats stricts de sécurité des données.
* **Compromis (Trade-offs) :** Capacités de génération sémantique réduites, compensées par des vitesses d'exécution inférieures à $50\text{ms}$, une empreinte de ressources minimale et une dépendance nulle envers des services tiers.

### ADR #04 : Authentification Explicite & Protections contre l'Escalade de Privilèges
* **Contexte :** Les routines administratives (déclenchement manuel de l'ingestion, mises à jour structurelles) doivent être strictement isolées des privilèges des utilisateurs standards au niveau de la couche serveur.
* **Décision :** Validation de jetons de bout en bout via les états JWT de Clerk, combinée à des filtres de protection de routage statiques basés sur le domaine de messagerie.
* **Implémentation :**
  * **Protection Frontend :** Les composants serveur et client vérifient les permissions via les métadonnées d'email avant de monter les chemins sensibles (`/src/app/admin`).
  * **Protection Backend :** Chaque route opérationnelle dans `backend/routes/` lit, décrypte et valide l'état du jeton porteur (Bearer token) entrant à l'aide des dépendances d'état (`backend/routes/deps.py`). Les profils de domaine standard sont immédiatement bloqués à la passerelle du serveur avec des codes d'état explicites `403 Forbidden`.
* **Compromis (Trade-offs) :** Dépendance directe envers la disponibilité de Clerk pour les routines de vérification cryptographique ; gérée via une mise en cache agressive des états d'authentification.

### ADR #05 : Pipelines d'Intégration Continue Auto-Hébergés (CI)
* **Contexte :** Les validations automatisées de build doivent s'exécuter dans des environnements identiques aux cibles de déploiement pour intercepter toute fragmentation des dépendances.
* **Décision :** Création d'un pipeline automatisé via GitHub Actions, configuré pour s'exécuter exclusivement sur des environnements d'architecture personnalisés.
* **Implémentation :** Le fichier de workflow `.github/workflows/ci.yml` utilise la directive stricte `runs-on: self-hosted`. L'agent automatisé configure les runtimes virtuels Python/Node, initialise des environnements propres, exécute les scripts de non-régression pour les modules de nettoyage de données et valide la conformité du code face aux points de terminaison (endpoints) principaux de l'API.
* **Compromis (Trade-offs) :** Charge d'infrastructure déplacée vers la maintenance et la configuration d'agents physiques ou virtuels locaux, garantissant une isolation totale des tests sans dépendance aux runners publics standards.