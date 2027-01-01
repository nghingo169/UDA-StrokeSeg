from fastapi import APIRouter, Depends

from app.schemas import responses as out
from app.api.deps import CurrentUser, get_current_user
from app.db import state as store

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get(
    "",
    summary="List visible notifications",
    description="Authenticated users see broadcasts and messages addressed to their username.",
    response_model=list[out.Notification],
    response_model_exclude_unset=True,
    responses=out.errors(401, 503),
)
def list_notifications(user: CurrentUser = Depends(get_current_user)):
    items = store.notifications()
    return [
        item
        for item in items
        if not item.get("recipient") or item.get("recipient") == user.username
    ]


@router.post(
    "/read-all",
    summary="Mark personal notifications as read",
    description="Updates and returns only messages addressed to the authenticated user.",
    response_model=list[out.Notification],
    response_model_exclude_unset=True,
    responses=out.errors(401, 503),
)
def read_all(user: CurrentUser = Depends(get_current_user)):
    def write(state):
        items = [item for item in state["notifications"] if item.get("recipient") == user.username]
        for item in items:
            item["read"] = True
        return items

    return store.mutate(write)
