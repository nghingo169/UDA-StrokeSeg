from fastapi import APIRouter, Depends
from sqlalchemy import text

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal

router = APIRouter(prefix="/pacs", tags=["pacs"])


@router.get(
    "/nodes",
    summary="List configured PACS nodes",
    description="IT can inspect the PACS directory without initiating a connection.",
    response_model=list[out.PacsNode],
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 503),
)
def nodes(_user: CurrentUser = Depends(require_roles("it"))):
    with SessionLocal() as db:
        return db.execute(text("SELECT state->'nodes' FROM app_state WHERE state_key = 'pacs_directory'")).scalar_one_or_none() or []
