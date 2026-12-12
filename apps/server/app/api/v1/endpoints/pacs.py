from fastapi import APIRouter, Depends
from sqlalchemy import text

from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal

router = APIRouter(prefix="/pacs", tags=["pacs"])


@router.get("/nodes")
def nodes(_user: CurrentUser = Depends(require_roles("it"))):
    with SessionLocal() as db:
        return db.execute(text("SELECT state->'nodes' FROM app_state WHERE state_key = 'pacs_directory'")).scalar_one_or_none() or []
