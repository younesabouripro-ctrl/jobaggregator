# ADR-0004 — Authentification : Clerk (JWKS RS256) + rôles serveur

## Contexte
La plateforme nécessite la gestion de l'inscription, de l'authentification et d'un contrôle d'accès basé sur les rôles (user / admin), avec une vérification d'autorisation **côté serveur**. Le développement d'une solution d'auth maison sécurisée (hashing, refresh tokens, recovery, 2FA) représente un coût et un risque sécurité importants pour le périmètre du projet.

## Décision
L'authentification est déléguée à **Clerk** côté frontend. Les JWT émis par Clerk sont vérifiés côté backend via la JWKS publique (RS256). Les rôles utilisateurs sont stockés en base et appliqués via une dependency FastAPI.

## Why
- **Clerk** : registration / login / recovery prêts à l'emploi, gestion des sessions par cookie HttpOnly
- **JWT + JWKS** : standard OIDC, signatures asymétriques (RS256) rendant impossible la forge d'un token sans la clé privée de Clerk
- **Rôles en BDD** : promotion / rétrogradation gérée en interne sans dépendre de l'API Clerk

## How
- Frontend wrappé dans `<ClerkProvider>` : [frontend/src/app/layout.js](../../frontend/src/app/layout.js)
- Page registration : [frontend/src/app/register/page.js](../../frontend/src/app/register/page.js)
- Récupération du JWT côté frontend pour chaque appel API : [frontend/src/lib/api.js](../../frontend/src/lib/api.js)
- Vérification backend (JWKS cachée en mémoire) : [backend/app/deps.py:13-27](../../backend/app/deps.py)
- Synchronisation user en BDD au premier appel (récupération de l'email via API Clerk + assignation du rôle si email ∈ `ADMIN_EMAILS`) : [backend/app/deps.py:30-66](../../backend/app/deps.py)
- Dependency `require_admin` qui protège les endpoints `/admin/*` : [backend/app/deps.py:69-72](../../backend/app/deps.py)

## Flow complet
```
1. L'utilisateur s'inscrit via Clerk (frontend)
2. Clerk signe un JWT RS256 contenant user.sub
3. Le frontend joint ce JWT à chaque appel → Authorization: Bearer <jwt>
4. Le backend vérifie la signature via la JWKS publique
5. Si l'utilisateur est inconnu en BDD → upsert + assignation du rôle (lookup email Clerk API)
6. Sur /admin/* → require_admin vérifie role == "admin"
```

## Trade-off
- ➕ Sécurité robuste sans maintenance d'une auth maison
- ➕ Le rôle est géré en BDD, indépendamment de Clerk
- ➖ Dépendance externe : une panne Clerk désactive le login
- ➖ Le premier appel d'un utilisateur déclenche un appel synchrone à api.clerk.com (récupération de l'email)
- ➖ Le tier gratuit de Clerk est limité à 10k MAU (suffisant pour le périmètre du projet)

## Alternative rejetée
**Auth maison (bcrypt + JWT + sessions PostgreSQL)** — écartée pour les raisons suivantes :
1. Effort de développement estimé à 3-4 jours pour couvrir correctement registration / recovery / 2FA
2. Risque sécurité élevé sans expertise dédiée
3. Clerk couvre tout le périmètre nécessaire dans son tier gratuit