# ADR-0002 — Persistence : PostgreSQL + SQLAlchemy async

## Contexte
Les spécifications imposent une base de données relationnelle ou document, qui survit au redémarrage du conteneur, avec des contraintes d'intégrité explicites et un modèle couvrant les entités users, offers et roles.

## Décision
PostgreSQL 16 (image Docker `postgres:16-alpine`) + SQLAlchemy 2.0 async + asyncpg, avec création automatique des tables au démarrage (pas d'Alembic).

## Why
- **Postgres** : standard de l'industrie, JSONB pour stocker les skills, FK et `UNIQUE` natifs, image officielle Docker stable.
- **SQLAlchemy 2.0 async** : ORM mature qui supporte asyncpg, protège contre les injections SQL via paramétrisation automatique, modèles typés avec `Mapped[]`.
- **Pas d'Alembic** : pour le périmètre du projet (schéma stable, 2 tables), `Base.metadata.create_all` au lifespan est suffisant et limite la complexité du tooling.

## How
- Engine + session factory : [backend/app/db.py](../../backend/app/db.py)
- Modèles `User` + `Offer` : [backend/app/models.py](../../backend/app/models.py)
- Création tables au démarrage : [backend/app/main.py:21-25](../../backend/app/main.py)
- Persistance Docker via volume nommé `db-data` : [docker-compose.yml:12](../../docker-compose.yml)

### Contraintes d'intégrité
| Table | Contrainte | Colonne |
|---|---|---|
| users | `UNIQUE`, indexé | clerk_id, email |
| users | default | role = `"user"` |
| offers | `UNIQUE`, indexé | wlv_id |
| offers | `NOT NULL` | title, company |
| offers | default | is_hidden = `false`, skills = `[]` |

## Trade-off
- ➕ Modèle simple et lisible
- ➕ Persistance garantie via volume Docker
- ➖ Pas de migrations versionnées (chaque changement de schéma demande `down -v` en dev)
- ➖ Si plusieurs instances backend démarrent en parallèle, `create_all` est appelé plusieurs fois (idempotent donc OK)

## Alternative rejetée
**MongoDB** — écartée pour les raisons suivantes :
1. Le modèle métier présente des relations claires (user ↔ offer pour les favoris futurs) plus naturelles en SQL
2. Les filtres typiques (`salary_min >= X`, `contract_type = Y`) sont plus efficaces sur un index B-tree que sur un document
3. L'écosystème SQLAlchemy fournit déjà un ORM async mature qui couvre l'ensemble du besoin