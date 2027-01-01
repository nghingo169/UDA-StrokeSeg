from fastapi import APIRouter, Depends, HTTPException

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.schemas.user_schema import DirectoryUserOut
from app.services import user_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get(
    "",
    summary="List directory users",
    description="IT and department heads can browse directory profiles.",
    response_model=list[DirectoryUserOut],
    responses=out.errors(401, 403, 503),
)
def list_users(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    return user_service.list_users()


@router.get(
    "/{user_id}",
    summary="Get a directory profile",
    description="IT and department heads can look up one directory user.",
    response_model=DirectoryUserOut,
    responses=out.errors(401, 403, 404, 503),
)
def get_user(user_id: str, _user: CurrentUser = Depends(require_roles("it", "hod"))):
    user = user_service.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
