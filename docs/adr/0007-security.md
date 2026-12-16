# ADR-0007 — Mesures de sécurité applicatives

## Contexte
Les spécifications imposent au minimum : gestion des secrets, protection contre les injections, mitigation du brute-force, sécurité des tokens et sessions, flow d'authentification sécurisé, et traitement sécurisé des données en transit et au repos.

## Décision
Approche **defense-in-depth** : plusieurs couches de protection à différents niveaux (réseau, transport, application, données).

## Menaces principales considérées

| Menace | Surface | Contrôle |
|---|---|---|
| Vol de credentials | API externes | Secrets en `.env` (gitignored) |
| Injection SQL | Endpoint search/admin | SQLAlchemy ORM (paramétrisation) |
| Brute-force login | Endpoint Clerk | Géré par Clerk + rate limit `/offers/*` |
| Token forgery | JWT Clerk | Vérification JWKS RS256 server-side |
| Privilege escalation | `/admin/*` | `require_admin` dependency BDD |
| Cross-site requests | Frontend → backend | CORS whitelist explicite |
| MITM réseau interne | Container-to-container | Réseau Docker isolé, secrets via env |

## Implémentation (How)

### 1. Secret management
- Tous les secrets dans `.env` à la racine, **jamais commité** (voir [.gitignore](../../.gitignore))
- Variables passées aux containers via `docker-compose.yml` (interpolation `${VAR}`)
- Aucune valeur hardcodée dans le code applicatif
- Template fourni : [.env.example](../../.env.example)

### 2. Injection protection
- **SQL** : SQLAlchemy ORM paramétrise toutes les requêtes — impossible d'injecter du SQL via les inputs utilisateur. Démontré par [backend/tests/test_security.py](../../backend/tests/test_security.py).
- **Validation inputs** : Pydantic valide chaque payload (`AskBody`, `ModelRequete`) et rejette toute valeur hors schéma avec un 422.

### 3. Brute-force mitigation
- Rate limit `slowapi` sur `/offers/search` : 20 req/min/IP — voir [backend/app/routes/offers.py:16](../../backend/app/routes/offers.py)
- Auth Clerk gère la brute-force sur le login (lockout après tentatives)

### 4. Sécurité des tokens
- JWT Clerk signés en **RS256** (asymétrique → la clé privée reste chez Clerk)
- Vérification via JWKS publique : [backend/app/deps.py:13-19](../../backend/app/deps.py)
- Token transmis en `Authorization: Bearer ...` (pas de token en URL)

### 5. Access control server-side
- Endpoint `GET /users/me` exposant le rôle de l'utilisateur authentifié au frontend
- Dependency `require_admin` non contournable depuis le client
- Le check email "admin" côté frontend est purement cosmétique (UI conditionnelle) ; l'autorisation effective est portée par la BDD

### 6. CORS
- Whitelist via env `CORS_ORIGINS` (par défaut `http://localhost:3000`) : [backend/app/main.py:33-40](../../backend/app/main.py)

### 7. Isolation réseau Docker
- Le microservice IA et le chatbot ne sont **pas exposés** (`expose:` au lieu de `ports:`)
- Seuls le frontend et le backend ont des ports publics

### 8. Custom error middleware
- Handler global qui log l'exception complète et renvoie un message générique : [backend/app/main.py:43-46](../../backend/app/main.py)
- Évite la fuite de stack traces vers le client

## Trade-off
- ➕ Surface d'attaque réduite (peu d'endpoints publics, ORM partout)
- ➕ Délégation des aspects critiques (auth) à Clerk
- ➖ Pas de TLS at-rest sur Postgres (acceptable car le volume Docker repose sur le chiffrement disque côté hôte)
- ➖ Pas de WAF ni d'audit log structuré (hors périmètre)

## Pistes d'amélioration (post-projet)
- TLS interne entre services (mTLS)
- Audit logs structurés JSON pour SIEM
- Encryption at-rest du volume Postgres (`pgcrypto` ou chiffrement disque)
- HSM/Vault pour la gestion des secrets en production