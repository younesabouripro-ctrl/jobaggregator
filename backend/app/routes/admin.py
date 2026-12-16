import asyncio

import httpx
from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.deps import get_current_user, require_admin
from app.models import Offer, User
from app.normalization import normalize_offer

router = APIRouter(tags=["admin"])


def _serialize(o: Offer) -> dict:
    return {
        "id": o.id,
        "wlv_id": o.wlv_id,
        "title": o.title,
        "company": o.company,
        "location": o.location,
        "contract_type": o.contract_type,
        "remote": o.remote,
        "salary_min": o.salary_min,
        "salary_max": o.salary_max,
        "description": o.description,
        "posted_at": o.posted_at.isoformat() if o.posted_at else None,
        "skills": o.skills or [],
        "is_hidden": o.is_hidden,
    }


@router.get("/users/me")
async def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "email": user.email, "role": user.role}


@router.get("/admin/offers")
async def list_offers(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    result = await db.scalars(select(Offer).order_by(Offer.created_at.desc()))
    return [_serialize(o) for o in result.all()]


@router.patch("/admin/offers/{offer_id}/hide")
async def toggle_hide_offer(offer_id: int, db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    offer = await db.get(Offer, offer_id)
    if not offer:
        raise HTTPException(404, "Offer not found")
    offer.is_hidden = not offer.is_hidden
    await db.commit()
    return {"id": offer.id, "is_hidden": offer.is_hidden}


@router.post("/admin/offers/ingest")
async def ingest_offers(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    """Fetch all WLV offers, normalize, upsert into DB. Honors 1 req/s rate limit."""
    all_raw = []
    current_page = 0
    async with httpx.AsyncClient(timeout=30.0) as client:
        while True:
            resp = await client.get(
                "https://epi-api.welovedevs.com/v1",
                headers={"X-API-Key": settings.wlv_api_key},
                params={"size": 200, "page": current_page},
            )
            resp.raise_for_status()
            data = resp.json()
            values = data.get("values", [])
            total = data.get("totalCount", 0)
            all_raw.extend(values)
            current_page += 1
            if len(all_raw) >= total or not values:
                break
            await asyncio.sleep(1)

    inserted = 0
    updated = 0
    for raw in all_raw:
        norm = normalize_offer(raw)
        if not norm["wlv_id"]:
            continue
        existing = await db.scalar(select(Offer).where(Offer.wlv_id == norm["wlv_id"]))
        if existing:
            for k, v in norm.items():
                setattr(existing, k, v)
            updated += 1
        else:
            db.add(Offer(**norm))
            inserted += 1
    await db.commit()
    return {"total_fetched": len(all_raw), "inserted": inserted, "updated": updated}


@router.get("/admin/users")
async def list_users(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    result = await db.scalars(select(User).order_by(User.created_at.desc()))
    return [{"id": u.id, "email": u.email, "role": u.role, "clerk_id": u.clerk_id} for u in result.all()]


@router.patch("/admin/users/{user_id}/role")
async def change_role(
    user_id: int,
    payload: dict = Body(...),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_admin),
):
    role = payload.get("role")
    if role not in ("user", "admin"):
        raise HTTPException(400, "Invalid role")
    if user_id == admin.id and role != "admin":
        raise HTTPException(400, "Cannot demote yourself")
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    user.role = role
    await db.commit()
    return {"id": user.id, "role": user.role}
