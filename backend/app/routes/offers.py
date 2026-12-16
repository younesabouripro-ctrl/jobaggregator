import json
import re
from html import unescape

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from app.config import settings
from app.deps import get_current_user
from app.limiter import limiter

router = APIRouter(prefix="/offers", tags=["offers"])


@router.get("/search")
@limiter.limit("20/minute")
async def search_offers(
    request: Request,
    skills: str = Query(..., description="Compétences séparées par des virgules, ex: React,Python"),
    title: str = Query(..., description="Intitulé du poste, ex: fullstack"),
    page: int = Query(0, ge=0),
    size: int = Query(100, ge=1, le=200),
    _: dict = Depends(get_current_user),
):
    payload = {
        "competence": [s.strip() for s in skills.split(",")],
        "intitule": title,
        "page": page,
        "size": size,
        "apiKey": settings.wlv_api_key,
    }
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{settings.ia_url}/offres",
                json=payload,
                headers={"Authorization": f"Bearer {settings.ia_secret}"},
                timeout=120.0,
            )
            resp.raise_for_status()
            return resp.json()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Service IA indisponible")


@router.get("/detail")
async def get_offer_detail(
    job_id: str = Query(..., description="seoAlias de l'offre WeLoveDevs"),
    _: dict = Depends(get_current_user),
):
    try:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            resp = await client.get(
                f"https://welovedevs.com/app/job/{job_id}",
                headers={"User-Agent": "Mozilla/5.0 (compatible; JobAggregator/1.0)"},
                timeout=10.0,
            )
            resp.raise_for_status()

        match = re.search(
            r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>',
            resp.text,
            re.DOTALL,
        )
        if match:
            data = json.loads(match.group(1))
            raw_desc = data.get("description", "")
            clean = re.sub(r"<[^>]+>", " ", raw_desc)
            clean = re.sub(r"\s{2,}", "\n", unescape(clean)).strip()
            return {"description": clean or None}

        return {"description": None}
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=404, detail="Offre introuvable")
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Service WeLoveDevs indisponible")
