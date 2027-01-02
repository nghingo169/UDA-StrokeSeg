"""Request dependencies for the API."""

from __future__ import annotations

from typing import Annotated
from time import perf_counter

from app.core.timing import timing

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.services.auth_service import authenticated_user


bearer = HTTPBearer(auto_error=False, description="Access token returned by POST /auth/login.")
Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]


class CurrentUser(dict):
    @property
    def role(self) -> str:
        return self["role"]

    @property
    def username(self) -> str:
        return self["username"]

    @property
    def display_name(self) -> str:
        return self["display_name"]


def get_current_user(authorization: Credentials) -> CurrentUser:
    if not authorization:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")
    started = perf_counter()
    try:
        return CurrentUser(authenticated_user(authorization.credentials.strip()))
    finally:
        current = timing.get()
        if current is not None:
            current.auth += perf_counter() - started


def get_optional_user(authorization: Credentials) -> CurrentUser | None:
    if not authorization:
        return None
    try:
        return get_current_user(authorization)
    except HTTPException:
        return None


def require_roles(*roles: str):
    def _dep(user: Annotated[CurrentUser, Depends(get_current_user)]) -> CurrentUser:
        if user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return user

    return _dep
