from pydantic import BaseModel, Field


class StudyOut(BaseModel):
    id: str
    patient: str
    age: int | None = None
    sex: str | None = None
    onset: str | None = None
    received: str | None = None
    sla: int | None = None
    status: str
    case_state: str
    volume: float | None = None
    side: str | None = None
    territory: str | None = None
    nihss: int | None = None
    clusters: int | None = None
    missing_inputs: list[str] = Field(default_factory=list)
    assignee: str | None = None
    progress: str | None = None
    suggestion_draft: str | None = None
    mask_version: str | None = None
    model_version: str | None = None
    report_version: int | None = None
    signed_mask_measurements: dict | None = None
    signed_mask_status: str | None = None
    has_signed_mask: bool = False
    measurement_available: bool = False


class NoteDraftRequest(BaseModel):
    note: str
    assessment: dict[str, dict] | None = None
    source: str = Field(default="manual", examples=["auto", "manual", "voice"])
