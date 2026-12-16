# Architecture Decision Records

Chaque ADR documente une décision technique majeure du projet avec son **contexte**, sa **justification (Why)**, son **implémentation (How)** et ses **arbitrages (Trade-off)**. Les ADRs sont volontairement courtes (~1 page) pour rester lisibles.

| # | Décision | Domaine |
|---|---|---|
| [0001](0001-stack-next-fastapi.md) | Next.js + FastAPI séparés | Architecture |
| [0002](0002-postgres-sqlalchemy.md) | PostgreSQL + SQLAlchemy async | Data |
| [0003](0003-ai-minilm-local.md) | MiniLM local pour le scoring | AI |
| [0004](0004-clerk-auth.md) | Clerk pour l'authentification | Sécurité |
| [0005](0005-wlv-rate-limit.md) | Stratégie d'ingestion WLV | Data |
| [0006](0006-ci-self-hosted.md) | CI GitHub Actions self-hosted | DevOps |
| [0007](0007-security.md) | Mesures de sécurité applicatives | Sécurité |