from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field


Password = Annotated[str, Field(
    repr=False, description="Account password for this request only. Send over HTTPS.",
    json_schema_extra={"format": "password", "writeOnly": True},
)]


class LoginRequest(BaseModel):
    username: str
    password: Password
    role: str | None = Field(default=None, examples=["radiologist"])


class SessionProfileOut(BaseModel):
    id: UUID
    username: str
    display_name: str
    employee_id: str
    role: str
    initials: str
    email: str | None
    department: str | None


class LoginUserOut(SessionProfileOut):
    identity_source: str
    account_provisioned_locally: bool


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user: LoginUserOut


class StepUpRequest(BaseModel):
    password: Password


class MessageResponse(BaseModel):
    message: str
    detail: dict | None = None
