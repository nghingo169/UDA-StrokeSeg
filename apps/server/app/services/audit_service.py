from app.db import domain


def list_audit(limit: int = 50) -> list[dict]:
    return domain.list_audit(limit)
