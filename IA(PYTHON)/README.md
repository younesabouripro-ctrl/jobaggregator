# Job Matching Microservice

Microservice de matching d'offres d'emploi basé sur la similarité sémantique entre un profil utilisateur (compétences + intitulé de poste) et des offres récupérées depuis l'API WeLoveDevs.

---

## Arborescence du projet

```
.
├── Client.json
├── ClientTest.py
├── Dockerfile
├── InstallerModel.py
├── Microservice.py
├── Model-Mini
│   ├── 1_Pooling
│   │   └── config.json
│   ├── 2_Normalize
│   ├── README.md
│   ├── config.json
│   ├── config_sentence_transformers.json
│   ├── model.safetensors
│   ├── modules.json
│   ├── sentence_bert_config.json
│   ├── tokenizer.json
│   └── tokenizer_config.json
├── RequeteApi.py
├── Similarité.py
├── TEST
│   ├── ExempleReponse.json
│   ├── offrePourTest.json
│   ├── test_Token.py
│   ├── test_TrouverJobCorrespondant.py
│   └── test_TrouverMP.py
├── TokenPhrase.py
├── TrouverMP.py
├── requirements.txt
└── swagger.json
```

---

## Choix du modèle IA : `all-MiniLM-L6-v2`

Le modèle utilisé pour les embeddings sémantiques est **`all-MiniLM-L6-v2`**, un modèle de la famille Sentence Transformers. Ce choix est délibéré et motivé par plusieurs raisons pratiques.

Il s'agit d'un modèle particulièrement **léger** : une fois sauvegardé sur disque via `InstallerModel.py`, il n'occupe que **87 Mo** (`du -sh Model-Mini → 87M Model-Mini`) ce qui respecte les exigeances du projet. Cette empreinte réduite le rend parfaitement adapté à un contexte de microservice conteneurisé où la taille de l'image Docker et la RAM disponible sont des contraintes réelles.

Malgré sa légèreté, il produit des **embeddings de qualité** (vecteurs de dimension 384) capables de capturer la similarité sémantique (`plus simplement dit comparer les vecteurs`) entre des intitulés de poste et des listes de compétences. Il a été entraîné sur un corpus massif de paires de phrases, ce qui le rend robuste pour des comparaisons en langage naturel même sur des données techniques comme les noms de frameworks ou de langages.

Le modèle est sauvegardé localement via `InstallerModel.py` et chargé depuis le dossier `./Model-Mini` au démarrage du serveur, ce qui évite tout téléchargement réseau à l'exécution et garantit des temps de démarrage prévisibles.

```python
# InstallerModel.py
model = SentenceTransformer('all-MiniLM-L6-v2')
model.save('Model-Mini')
```

---

## Classe principale : `TrouverJobCorrespondant` (`Similarité.py`)

La logique métier est entièrement encapsulée dans cette classe. Elle est instanciée une seule fois au démarrage du serveur via une fonction **LifeSpan** et réutilisée pour chaque requête.

### `__init__`

Charge en mémoire le modèle d'embeddings depuis `./Model-Mini` et le pipeline NLP spaCy (`fr_core_news_sm`). Si le dossier du modèle est absent, une `FileNotFoundError` est levée immédiatement, évitant un démarrage silencieusement dégradé.

### `ExtraireOffreParPage(ApiKey, page, size)`

Effectue une requête GET authentifiée vers l'API `epi-api.welovedevs.com/v1` avec une pagination (`size`, `page`). Les offres récupérées sont indexées dans un dictionnaire sous la forme `{"offre 1": {...}, "offre 2": {...}, ...}`. Une `ValueError` est levée si aucune offre n'est retournée.

### `ComparerProfils(skills, intitulé, allOffres)`

C'est le cœur du matching. Pour chaque offre, la méthode extrait l'intitulé du poste (champ `en.displayName`) et la liste des compétences requises. Elle encode ensuite ces données et les données utilisateur avec le modèle, puis calcule une **similarité cosinus** sur deux axes indépendants :

- **Axe intitulé** : similarité entre l'intitulé recherché et celui du poste (`> 0.20` requis)
- **Axe compétences** : moyenne des similarités entre chaque compétence utilisateur et les compétences du poste (`> 0.20` requis)

Seules les offres passant les deux seuils simultanément sont conservées. Ce double filtre permet de ne retenir que les offres véritablement pertinentes sans être trop restrictif.

### `TrouverPhraseDescriptive(OffreCorrespond)`

Pour chaque offre retenue, cette méthode sélectionne la phrase la plus **représentative** de la description. Elle s'appuie sur `TokenisationPhrase` pour nettoyer et lemmatiser le texte, puis sur `TrouverMeilleurPhrases` pour scorer chaque phrase par rapport aux autres via l'indice de Jaccard. La phrase obtenant le score agrégé le plus élevé (celle qui partage le plus de lemmes avec l'ensemble des autres phrases) est considérée comme la plus descriptive et est ajoutée à la réponse finale.

---

## Format de l'output

La réponse de l'endpoint `/offres` est un dictionnaire JSON structuré comme suit :

```json
{
  "offre 1": [
    { /* objet offre brut (API WeLoveDevs) */ },
    { "score": "0.2777" },
    { "description": "Phrase la plus représentative de la description du poste." }
  ],
  "offre 2": [ ... ]
}
```

Chaque entrée contient trois éléments dans une liste :
- L'objet offre complet tel que retourné par l'API source
- L'identifiant isolé de l'offre pour faciliter les traitements ultérieurs
- La phrase descriptive sélectionnée automatiquement

---

## Serveur FastAPI (`Microservice.py`)

### Démarrage rapide avec `asynccontextmanager`

L'un des choix techniques les plus importants pour les performances est l'utilisation de `@asynccontextmanager` pour gérer le **cycle de vie de l'application**.

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.objet = TrouverJobCorrespondant()
    yield
    app.state.objet = None
```

Sans ce mécanisme, l'objet `TrouverJobCorrespondant` serait instancié à chaque requête, ce qui impliquerait de recharger le modèle d'embeddings (87 Mo) et le pipeline spaCy en mémoire à chaque appel — un coût prohibitif. Grâce au `lifespan`, le chargement se fait **une seule fois au démarrage** du serveur et l'objet est stocké dans `app.state`, accessible instantanément pour chaque requête suivante. La différence de vitesse est significative et mesurable.

### Performance mesurée

Le script `ClientTest.py` permet de mesurer le temps d'exécution complet d'une requête (appel API externe + embeddings + matching + sélection de phrase) :

```bash
python ClientTest.py --file
```

> **Temps d'exécution mesuré :**

en sachant que d'après lee fichier `swagger.json` la limite de d'offre par page est de 100, le serveur répondant en renvoyant la data en moins de 5 secondes dans un interval situé entre 1 et 3.5 secondes

pour tester la rapiditer il faut:

 ```bash 
#1 Lancer le serveur
fastapi dev Microservice.py # attendre que le serveur charge en mémoire les modèles

#- 2 requèter le serveur via ClientTest.py
python3 ClientTest.py # --file si exportation en json voulu
``` 
### Validation du modèle de requête avec Pydantic

La requête entrante est validée strictement via un modèle Pydantic :

```python
class ModelRequete(BaseModel):
    model_config = ConfigDict(strict=True, extra='forbid')
    competence: list
    size: int
    page: int
    apiKey: str
    intitule: str
```

Le mode `strict=True` et `extra='forbid'` garantissent qu'aucun champ inattendu ni aucun type incorrect ne peut atteindre la logique métier. FastAPI retourne automatiquement une erreur `422 Unprocessable Entity` en cas de non-conformité.

### Sécurité : middleware de filtrage par IP

Un middleware HTTP intercepte toutes les requêtes entrantes avant qu'elles n'atteignent les routes :

```python
IP_AUTORISER = {"127.0.0.1"}

@app.middleware("http")
async def VerifIp(req: Request, etape_suivante):
    ip = req.client.host
    if ip not in IP_AUTORISER:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    return await etape_suivante(req)
```

Seules les requêtes provenant de `127.0.0.1` (localhost) sont autorisées. Toute autre origine reçoit immédiatement un `401 Unauthorized` sans que la requête ne soit traitée plus loin. Ce choix est adapté à un usage interne ou en environnement Docker bridgé, où le microservice n'est pas censé être exposé directement sur le réseau public.

---

## Docker (`Dockerfile`)

Le Dockerfile utilise un **build multi-stage** pour séparer clairement les responsabilités :

```dockerfile
FROM python:3.14.3-slim AS base
# Installation des dépendances + modèle spaCy

FROM base AS test
# Copie des fichiers de test + exécution pytest
RUN PYTHONPATH=. pytest TEST/

FROM base AS final
# Copie du modèle IA et des sources
# Démarrage du serveur FastAPI
```

L'étape `test` exécute la suite pytest à la construction de l'image. Si les tests échouent, le build s'arrête, ce qui garantit qu'aucune image défectueuse ne peut être produite et déployée.

---

## Tests (`TEST/`)

Trois fichiers de tests couvrent les composants critiques du pipeline :

- `test_TrouverMP.py` — teste la fonction de scoring Jaccard (`TrouverMeilleurPhrases`) sur différents cas : phrases identiques, disjointes, vides
- `test_Token.py` — vérifie que la tokenisation/lemmatisation produit bien des listes de mots propres à partir d'une description simulée
- `test_TrouverJobCorrespondant.py` — teste le comportement de la classe principale sur des données de fixture issues de `offrePourTest.json`

Les tests sont lancés automatiquement lors du build Docker (`pytest TEST/`) et peuvent aussi être exécutés localement :

```bash
PYTHONPATH=. pytest TEST/
```

---

## BONUS (`MONITORING/`)
Un outil en go de monitoring pour suivre les performances du conteneur Docker:

- `PROMETHEUS`- Création de métrics promehteus pour suivre l'utilisation du cpu ainsi que la mémoire ram qui on le sait sera beaucoup utilisé par le modèle et les calculs

- `GRAFANA`- Création de graphique pour suivre l'évolution des métrics.

## Installation locale

```bash
# 1. Créer et activer un environnement virtuel
python -m venv venv
source venv/bin/activate

# 2. Installer les dépendances
pip install -r requirements.txt
python -m spacy download fr_core_news_sm

# 3. Télécharger et sauvegarder le modèle
python InstallerModel.py

# 4. Créer un fichier .env avec votre clé API
echo "APIKEY=votre_clé_ici" > .env

# 5. Démarrer le serveur
fastapi run Microservice.py --host 0.0.0.0 --port 8000
```

## Lancement via Docker

```bash
docker build --target final -t microservice .
docker run -p 8000:8000 microservice
```
