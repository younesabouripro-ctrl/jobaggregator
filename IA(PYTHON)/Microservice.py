from fastapi import FastAPI, Request, HTTPException, status
from pydantic import BaseModel, ConfigDict
from Similarité import TrouverJobCorrespondant
from contextlib import asynccontextmanager
from dotenv import load_dotenv
import os
import time

load_dotenv()

CACHE_TTL = 300  # secondes avant de re-fetcher WLV


@asynccontextmanager
async def lifespan(app: FastAPI):
    objet = TrouverJobCorrespondant()
    app.state.objet = objet
    app.state.offres_cache = None
    app.state.cache_ts = 0
    yield
    app.state.objet = None

app = FastAPI(lifespan=lifespan, title="MicroService-IA")


class ModelRequete(BaseModel):
    model_config = ConfigDict(strict=True, extra='forbid')
    competence: list
    size: int
    page: int
    apiKey: str
    intitule: str


IP_AUTORISER = {ip.strip() for ip in os.getenv("ALLOWED_IPS", "127.0.0.1").split(",") if ip.strip()}

@app.middleware("http")
async def VerifIp(req: Request, etape_suivante):
    if "*" in IP_AUTORISER:
        return await etape_suivante(req)
    if req.client.host not in IP_AUTORISER:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    return await etape_suivante(req)

@app.middleware("http")
async def VerifToken(req: Request, etape_suivante):
    parts = req.headers.get('authorization', '').split(' ')
    if len(parts) != 2 or parts[0].lower() != 'bearer':
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Token manquant')
    if parts[1] != os.getenv('IA_SECRET', ''):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Token invalide')
    return await etape_suivante(req)


@app.post('/offres')
def root(body: ModelRequete, request: Request):
    objet = request.app.state.objet
    try:
        # Utilise le cache si toujours valide
        now = time.time()
        if request.app.state.offres_cache is None or (now - request.app.state.cache_ts) > CACHE_TTL:
            print("Cache expiré ou absent — fetch WLV...")
            request.app.state.offres_cache = objet.ExtraireOffreParPage(ApiKey=body.apiKey)
            request.app.state.cache_ts = now
            print(f"Cache mis à jour : {len(request.app.state.offres_cache)} offres")
        else:
            print(f"Cache valide ({int(now - request.app.state.cache_ts)}s) — {len(request.app.state.offres_cache)} offres")

        offreBrut = request.app.state.offres_cache

        comparerProfils = objet.ComparerProfils(
            skills=body.competence,
            allOffres=offreBrut,
            intitulé=body.intitule,
        )

        OffrePropre = objet.TrouverPhraseDescriptive(OffreCorrespond=comparerProfils)
        return OffrePropre

    except KeyError:
        raise HTTPException(status_code=status.HTTP_204_NO_CONTENT, detail="Aucune offre correspondante trouvée.")
    except Exception as e:
        print(f"DEBUG SERVEUR - Erreur: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
