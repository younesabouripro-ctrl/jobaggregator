# Job Aggregator

Plateforme qui regroupe des offres d'emploi et les rapproche d'un profil grâce à de la similarité sémantique.

## Stack
- **Frontend** : Next.js
- **Backend** : Python, PostgreSQL
- **Authentification** : Clerk
- **IA** : modèle d'embeddings MiniLM en local, chatbot
- **Monitoring** : Go, Prometheus
- **Infra** : Docker Compose

## Organisation
| Dossier | Contenu |
|---|---|
| `frontend/` | Interface web |
| `backend/` | API |
| `IA(PYTHON)/` | Microservice de matching + monitoring |
| `CHATBOT/` | Chatbot |
| `docs/` | Décisions d'architecture |

Projet réalisé à Epitech.
