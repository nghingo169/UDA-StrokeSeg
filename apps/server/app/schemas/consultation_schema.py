from typing import Literal
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.auth_schema import Password


class CreateConsultationRequest(BaseModel):
    issues: str = Field(default="", max_length=3000)
    consultation_form: Literal["Inter-department", "Hospital-wide", "Inter-hospital", "Other"] | None = None
    meeting_method: Literal["Remote", "In person"] | None = None
    venue: str = Field(default="", max_length=500)
    scheduled_at: datetime | None = None
    take_chair: bool = False
    study_id: str
    trigger_reason: str = Field(min_length=3)


class AssignConsultationRequest(BaseModel):
    chairman_user_id: str
    participant_user_ids: list[str] = Field(default_factory=list)


class InvitationResponse(BaseModel):
    decision: Literal["accept", "decline"]


class InviteMemberRequest(BaseModel):
    user_id: str


class DiscussionRequest(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class ConclusionRequest(BaseModel):
    consensus_mask_id: UUID | None = None
    conclusion: str = Field(min_length=1)
    step_up_password: Password = ""
    agreement: str = ""
    agreement_note: str = ""


class AgreementRequest(BaseModel):
    agreement: str
    note: str = ""


class ConsensusRequest(BaseModel):
    consensus_mask_id: UUID | None = None
    notes: str = Field(min_length=1)
    agreement: str
    agreement_note: str = ""
    step_up_password: Password = ""


class LiveKitJoinPayload(BaseModel):
    url: str
    token: str
    room: str
    role: str
