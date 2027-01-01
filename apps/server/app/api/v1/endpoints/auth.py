from app.db.session import SessionLocal
from app.services.admin import directory
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import text
from uuid import UUID
from app.core.config import settings
from app.core.security import verified_claims
from app.db import domain

from app.schemas import responses as out
from app.api.deps import Credentials, CurrentUser, get_current_user, require_roles
from app.schemas.auth_schema import LoginRequest, LoginResponse, MessageResponse, SessionProfileOut, StepUpRequest
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/login",
    summary="Sign in and issue a bearer token",
    description="Verify directory credentials and audit successful sign-ins. Use the access token for protected requests.",
    response_model=LoginResponse,
    responses=out.errors(401, 503),
)
def login(body: LoginRequest, request: Request, response: Response):
    result = auth_service.login(body.username, body.password, body.role)
    response.headers["Cache-Control"] = "no-store"
    if request.headers.get("x-workspace-client") == "browser":
        token = result["access_token"]
        sid = verified_claims(token)["sid"]
        response.set_cookie("workspace_" + sid, token, max_age=3600, httponly=True,
                            path=request.url.path.rsplit("/", 1)[0] + "/resume",
                            secure=settings.cloud_api or request.url.scheme == "https", samesite="strict")
        response.headers["X-Workspace-Session"] = sid
    return result


class Location(BaseModel):
    page: str = Field(min_length=1, max_length=60)


@router.put("/location", status_code=204, responses=out.errors(401, 503))
def save_location(body: Location, authorization: Credentials, user: CurrentUser = Depends(get_current_user)):
    """Save the current page for this authenticated workspace session."""
    sid = verified_claims(authorization.credentials.strip()).get("sid")
    with SessionLocal.begin() as db:
        result = db.execute(text("""UPDATE user_session
            SET last_state=jsonb_set(last_state,'{page}',to_jsonb(CAST(:page AS text)))
            WHERE session_id=:sid AND user_id=:uid AND status='ACTIVE' AND expires_at>now()
        """), {"page": body.page, "sid": sid, "uid": user["id"]})
        if result.rowcount != 1:
            raise HTTPException(401, "Session unavailable")


@router.post("/resume", responses=out.errors(401, 503))
def resume(request: Request, response: Response) -> dict[str, str | None]:
    """A cookie alone must never authenticate an API call from another tab or site."""
    try:
        sid = str(UUID(request.headers.get("x-workspace-session", "")))
    except ValueError:
        raise HTTPException(401, "Missing session") from None
    token = request.cookies.get("workspace_" + sid)
    if not token or verified_claims(token).get("sid") != sid:
        raise HTTPException(401, "Missing session")
    role, username = auth_service.authenticate_token(token)
    user = domain.find_user(username, role)
    if not user:
        raise HTTPException(401, "Account unavailable")
    with SessionLocal() as db:
        page = db.scalar(text("""SELECT last_state->>'page' FROM user_session
            WHERE session_id=:sid AND user_id=:uid"""), {"sid":sid, "uid":user["id"]})
    response.headers["Cache-Control"] = "no-store"
    return {"access_token": token, "role": role, "page": page}


@router.get("/hrm/status", responses=out.errors(401,403,503))
def hrm_status(user: CurrentUser = Depends(require_roles("it"))) -> dict:
    """Read the most recent successful hospital export sync."""
    with SessionLocal() as db:
        return directory.status(db)


@router.post("/hrm/sync", responses=out.errors(401,403,409,503))
def hrm_sync(body: directory.Sync | None = None, user: CurrentUser = Depends(require_roles("it"))) -> dict:
    """Import an HRM export without granting permissions or replacing credentials."""
    return directory.sync(body, user)


@router.post(
    "/step-up",
    summary="Verify the current password",
    description="Recheck the authenticated account for this request. Signing separately requires the password.",
    response_model=MessageResponse,
    responses=out.errors(401, 503),
)
def step_up(body: StepUpRequest, user: CurrentUser = Depends(get_current_user)):
    auth_service.verify_step_up(user.username, body.password)
    return {"message": "Step-up confirmed", "detail": {"user": user.username}}


@router.get(
    "/me",
    summary="Read the current session profile",
    description="Return the directory profile for the bearer token owner.",
    response_model=SessionProfileOut,
    responses=out.errors(401, 503),
)
def me(user: CurrentUser = Depends(get_current_user)):
    return user



@router.post("/logout", status_code=204, responses=out.errors(401, 503))
def logout(request: Request, response: Response, authorization: Credentials, user: CurrentUser = Depends(get_current_user)):
    """Revoke this bearer token while preserving other sessions."""
    auth_service.logout(authorization.credentials.strip(), user)
    sid = verified_claims(authorization.credentials.strip()).get("sid")
    if sid:
        response.delete_cookie("workspace_" + sid, path=request.url.path.rsplit("/",1)[0] + "/resume")
