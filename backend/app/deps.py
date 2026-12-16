import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.models import User

bearer = HTTPBearer()
_jwks_cache: dict | None = None


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        async with httpx.AsyncClient() as client:
            resp = await client.get(settings.clerk_jwks_url)
            resp.raise_for_status()
            _jwks_cache = resp.json()
    return _jwks_cache


async def _fetch_clerk_email(clerk_id: str) -> str:
    """Fetch user's primary email from Clerk API (used on first sync)."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(
            f"https://api.clerk.com/v1/users/{clerk_id}",
            headers={"Authorization": f"Bearer {settings.clerk_secret_key}"},
        )
        resp.raise_for_status()
        data = resp.json()
        primary_id = data.get("primary_email_address_id")
        for addr in data.get("email_addresses", []):
            if addr.get("id") == primary_id:
                return addr.get("email_address", "")
        return ""


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    try:
        jwks = await _get_jwks()
        payload = jwt.decode(credentials.credentials, jwks, algorithms=["RS256"])
        clerk_id = payload.get("sub")
        if not clerk_id:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing subject")
    except JWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")

    user = await db.scalar(select(User).where(User.clerk_id == clerk_id))
    if user is None:
        email = await _fetch_clerk_email(clerk_id)
        admin_emails = {e.strip().lower() for e in settings.admin_emails.split(",") if e.strip()}
        role = "admin" if email.lower() in admin_emails else "user"
        user = User(clerk_id=clerk_id, email=email, role=role)
        db.add(user)
        await db.commit()
        await db.refresh(user)
    return user


async def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin role required")
    return user
