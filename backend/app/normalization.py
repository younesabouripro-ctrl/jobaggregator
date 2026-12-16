from datetime import datetime


def parse_date(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)
    except (ValueError, TypeError, AttributeError):
        return None


def normalize_offer(raw: dict) -> dict:
    """Convert a raw WLV offer payload to our normalized schema."""
    details = raw.get("details") or {}
    salary = details.get("salary") or {}
    profession = (raw.get("profession") or {}).get("langContent", {}).get("en", {})
    skills = [s.get("name") for s in (raw.get("skillsList") or []) if s.get("name")]
    places = raw.get("formattedPlaces") or []
    contracts = raw.get("contractTypes") or []

    return {
        "wlv_id": raw.get("seoAlias") or raw.get("id") or "",
        "title": profession.get("displayName") or raw.get("title") or "",
        "company": (raw.get("smallCompany") or {}).get("name") or raw.get("companyName") or "—",
        "location": places[0] if places else None,
        "contract_type": contracts[0] if contracts else None,
        "remote": (details.get("remotePolicy") or {}).get("frequency"),
        "salary_min": salary.get("min"),
        "salary_max": salary.get("max"),
        "description": raw.get("descriptionPreview"),
        "posted_at": parse_date(raw.get("publishDate")),
        "skills": skills,
    }
