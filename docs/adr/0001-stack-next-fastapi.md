# ADR-0001 — Stack : Next.js (frontend) + FastAPI (backend)

## Contexte
La plateforme présente deux profils de charge distincts : un frontend qui doit être réactif et SEO-friendly, et un backend qui doit paralléliser des appels HTTP externes (API WeLoveDevs, microservice IA) tout en assurant un calcul léger côté serveur.

## Décision
Séparation du frontend (Next.js 16 App Router + React 19) et du backend (FastAPI + Python 3.12) en deux services indépendants communiquant via HTTP REST.

## Why
- **Next.js** : SSR / RSC pour les pages publiques, intégration native avec React Query pour l'état serveur, écosystème mature (Tailwind, Clerk)
- **FastAPI** : async natif (httpx + asyncpg), validation Pydantic, documentation Swagger générée automatiquement, écosystème Python adapté à l'intégration du microservice IA

## How
- Frontend : [frontend/src/app/](../../frontend/src/app/) (App Router)
- Backend : [backend/app/main.py](../../backend/app/main.py)
- Communication via la variable `NEXT_PUBLIC_API_URL` — voir [frontend/src/lib/api.js](../../frontend/src/lib/api.js)
- Authentification partagée via JWT Clerk transmis en `Authorization: Bearer`

## Trade-off
- ➕ Découplage clair, scalabilité indépendante des deux couches
- ➕ Spécialisation des contributions par périmètre technique
- ➖ Latence réseau additionnelle entre les deux services
- ➖ Configuration CORS nécessaire ([backend/app/main.py:33-40](../../backend/app/main.py))

## Alternative rejetée
**Monolithe Node.js (Express + SSR React)** — écartée pour les raisons suivantes :
1. L'event loop unique se bloquerait pendant les appels au modèle IA (latence de 1 à 5 s)
2. L'écosystème Python est plus mature pour le NLP
3. Perte de la génération automatique de documentation OpenAPI