"""Wire formats for v1. Preserve extension fields from versioned JSON records."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.consultation_schema import LiveKitJoinPayload
from app.schemas.mask_schema import MaskRevisionSnapshot
from app.schemas.study_schema import StudyOut


GZIP_RESPONSE = {
    "description": "Compressed NIfTI file",
    "content": {"application/gzip": {"schema": {"type": "string", "format": "binary"}}},
}


class Error(BaseModel):
    detail: str


class ValidationIssue(BaseModel):
    loc: list[str | int]
    msg: str
    type: str


class ValidationErrorResponse(BaseModel):
    detail: str | list[ValidationIssue]


def errors(*codes: int) -> dict:
    """Document only errors reachable from the operation and its dependencies."""
    return {
        code: {"model": ValidationErrorResponse if code == 422 else Error}
        for code in codes
    }


class ServiceInfo(BaseModel):
    service: str
    docs: str
    health: str
    mode: str
    hint: str


class AuditEntry(BaseModel):
    ts: str
    event: str
    actor: str
    resource: str | None
    result: str


class StudyReference(BaseModel, extra="forbid"):
    originals_available: bool | None = None
    id: str
    status: str


class Note(BaseModel):
    note: str
    source: str
    updated_by: str


class Study(StudyOut):
    model_config = ConfigDict(extra="allow")
    accession_no: str | None = None
    series_urls: dict[str, str] | None = None
    mask_id: str | None = None
    mask_type: str | None = None
    clinical_note: str | None = None
    consultation_addenda: list[dict] | None = None


class InferenceTask(BaseModel):
    task_id: UUID
    status: Literal["QUEUED", "RUNNING"]


class Alert(BaseModel):
    alert_id: UUID
    study_id: str
    actor: str
    message: str
    recipients: list[str]
    status: Literal["recorded"]
    external_delivery: Literal["none"]


class AlertEvent(BaseModel):
    topic: Literal["CriticalClinicalAlert"]
    ts: str
    payload: Alert


class ValidatedStudy(BaseModel):
    status: Literal["validated"]
    accession: str
    series: list[str]


class MissingSequence(BaseModel):
    id: str
    reason: str
    received: str
    dicom_status: str


class QuarantinedStudy(BaseModel):
    status: Literal["quarantined"]
    item: MissingSequence


class SeriesItem(BaseModel, extra="allow"):
    series_id: str
    modality: str | None
    status: Literal["ready", "missing"]
    file_url: str | None
    object_key: str | None
    slices: int | None = None
    storage_object_id: str | None = None
    sequence_type: str | None = None
    file_count: int | None = None
    mask_id: str | None = None
    mask_type: str | None = None
    version_no: int | None = None
    editable: bool | None = None


class SeriesList(BaseModel):
    study_id: str | None
    series: list[SeriesItem]


class SignedMask(BaseModel):
    row_order: Literal["nifti", "display"] = "display"
    report_version: int
    gzip_base64: str
    dimensions: list[int] | None
    voxel_spacing_mm: list[float] | None
    dwi_grid: dict | None
    measurements: dict | None


class SignedMaskResult(BaseModel):
    mask: SignedMask | None


class Mask(BaseModel):
    study_id: str
    mask_id: str | None
    mask_type: str | None
    approval_status: str | None
    version: str | None
    revised: bool
    volume_ml: float | None
    revision_reason: str | None


class LatestRevision(BaseModel):
    revision: MaskRevisionSnapshot | None


class DraftReport(BaseModel):
    study_id: str
    watermark: Literal["DRAFT"]
    note: str
    volume_ml: float | None
    mask_version: str | None
    download_url: str


class Receipt(BaseModel, extra="allow"):
    report_version: str
    signed: str | None
    correction_reason: str | None
    clinical_note: str | None = None
    signer: str | None = None
    has_signed_mask: bool
    signed_mask_status: str
    signed_mask_measurements: dict | None
    measurement_available: bool
    volume: float | None


class SignedReport(Receipt):
    study_id: str
    report_version_no: int
    download_url: str


class SignOffResult(Receipt):
    replayed: bool


class Member(BaseModel, extra="allow"):
    user_id: str | None = None
    username: str | None = None
    display_name: str | None = None
    role_in_session: str
    presence: str | None = None


class Consultation(BaseModel, extra="allow"):
    reopened: bool | None = None
    invitation_status: str | None = None
    id: str
    study_id: str
    status: str
    members: list[Member]
    lead_chair_id: str | None = None
    conclusion: str | None = None
    signed_at: str | None = None


class RoomAccess(BaseModel):
    session: Consultation
    livekit: LiveKitJoinPayload | None
    waiting: bool | None = None


class DiscussionEntry(BaseModel, extra="allow"):
    id: str
    author: str
    username: str
    role_in_session: str
    employee_id: str
    text: str
    sent_at: str


class Notification(BaseModel, extra="allow"):
    id: str
    title: str
    body: str
    read: bool
    recipient: str | None = None
    consultation_id: str | None = None


class PacsNode(BaseModel, extra="allow"):
    ae_title: str
    host: str
    port: int
    status: str
    latency_ms: float | None = None


class Health(BaseModel):
    status: str
    components: dict[str, str]


class QuarantineEvent(BaseModel):
    study_id: str | None
    reason: str
    created_at: str


class QuarantineRecord(QuarantineEvent):
    id: str
    details: dict | None
    resolved_at: str | None


class Dashboard(BaseModel):
    health: dict[str, str]
    inference_control_available: bool
    study_count: int
    inference_tasks: dict[str, int]
    storage: dict[str, int]
    quarantine_count: int
    quarantine: list[QuarantineEvent]
    events: list[AuditEntry]


class Reader(BaseModel):
    staffId: str
    name: str
    openCases: int
    status: str


class Assignment(BaseModel):
    study_id: str
    assignee: str


class DepartmentDoctor(Reader):
    role: str
    specialty: str | None = None
    email: str | None = None
    median: int | None = None


class Overview(BaseModel):
    leave: list[dict]
    policy: dict | None
    criticalLimit: int
    turnaround: list[dict] = []
    time_range: str
    metrics: dict[str, int | float | None]
    cases: list[dict]
    fallback_queue: list[dict]
    roster: list[DepartmentDoctor]
    policies: list[dict]
    models: list[dict]


class ModelVersion(BaseModel):
    ready: bool = False
    approved: bool = False
    name: str
    version_id: str
    version: str
    architecture: str | None
    deployment_status: str
    deployed_at: str | None
    hyperparameters: dict | None


class Treatment(BaseModel):
    treatment: str
    treatment_note: str | None
    by: str


class Feedback(BaseModel):
    clinical_note: str | None = None
    treatment: str | None = None
    clinical_utility: int | None = None
    by: str | None = None
    created_at: str | None = None
