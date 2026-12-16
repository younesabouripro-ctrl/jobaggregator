# ADR-0005 — Ingestion WLV : pagination + rate limit + cache

## Contexte
L'API WeLoveDevs impose un rate limit strict de **1 requête / seconde / étudiant** (spécifications, p. 2). Récupérer l'ensemble des offres (200 à 400) nécessite plusieurs pages et plusieurs secondes ; cette latence est inacceptable à chaque requête utilisateur.

## Décision
Deux couches de mitigation sont combinées :

1. **Cache mémoire** (TTL 5 min) côté microservice IA — un seul fetch WLV partagé entre tous les utilisateurs durant la fenêtre du cache
2. **Ingestion manuelle persistée** (réservée aux admins) — fetch, normalisation et stockage en base, paginé avec `sleep(1)` entre chaque page

## Why
- Le respect du rate limit est une exigence non négociable des spécifications
- Le cache 5 min absorbe les pics d'utilisateurs simultanés (notamment en démo)
- L'ingestion persistée fournit un snapshot stable, indépendant du cache IA volatile, et conditionne le travail de modération admin

## How
### Côté IA (volatile)
- Boucle de pagination avec `time.sleep(1)` : [IA(PYTHON)/Similarité.py:33-50](../../IA(PYTHON)/Similarité.py)
- Cache en mémoire avec TTL 5 min : [IA(PYTHON)/Microservice.py:11,56-65](../../IA(PYTHON)/Microservice.py)

### Côté backend (persisté)
- Endpoint admin `POST /admin/offers/ingest` : [backend/app/routes/admin.py:56-94](../../backend/app/routes/admin.py)
- Boucle de pagination avec `asyncio.sleep(1)` (non bloquante) : [backend/app/routes/admin.py:76](../../backend/app/routes/admin.py)
- Normalisation déterministe : [backend/app/normalization.py](../../backend/app/normalization.py)
- Upsert via `wlv_id` unique : [backend/app/routes/admin.py:84-91](../../backend/app/routes/admin.py)

### Normalisation
Le payload WLV brut présente une structure imbriquée (`details.salary.min`, `profession.langContent.en.displayName`, etc.). La fonction `normalize_offer()` produit un schéma plat stocké en BDD :

```python
{
  "wlv_id": "tech-lead-...",
  "title": "...", "company": "...",
  "location": "Paris", "contract_type": "permanent",
  "salary_min": 45, "salary_max": 60,
  "posted_at": datetime(...),
  "skills": ["Python", "React", ...],
}
```

## Trade-off
- ➕ Respect strict du rate limit (aucun risque de bannissement)
- ➕ Données fraîches en moins de 5 minutes côté IA
- ➕ Possibilité pour l'admin de forcer une re-ingestion à la demande
- ➖ Double cache (mémoire IA + BDD backend) introduisant deux sources potentielles
- ➖ Premier appel IA après démarrage : 2 à 4 secondes pour récupérer toutes les pages

## Alternative rejetée
**Ingestion en cron (toutes les 5 min en arrière-plan)** — écartée pour les raisons suivantes :
1. Consommation continue du rate limit même en l'absence d'utilisateurs
2. Les spécifications imposent un déclenchement manuel
3. La complexité d'un scheduler (Celery, APScheduler) n'est pas justifiée par le périmètre