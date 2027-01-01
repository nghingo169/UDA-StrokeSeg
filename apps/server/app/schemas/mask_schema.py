from enum import StrEnum
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, StrictBool


class MaskType(StrEnum):
    DATASET_REFERENCE = "DATASET_REFERENCE"
    AI_DRAFT = "AI_DRAFT"
    HUMAN_REVISION = "HUMAN_REVISION"


class MaskApproval(StrEnum):
    REFERENCE = "REFERENCE"
    DRAFT = "DRAFT"
    APPROVED = "APPROVED"


MAX_MASK_VOXELS = 32_000_000
MAX_ENCODED_MASK_LENGTH = 45_000_000


class MaskGridReference(BaseModel):
    series_id: UUID
    storage_object_id: UUID
    file_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    affine: Annotated[tuple[FiniteFloat, ...], Field(min_length=16, max_length=16)]


class FindingReview(BaseModel):
    model_config = ConfigDict(extra="forbid")


Signal = Literal["hyperintense", "isointense", "hypointense"]


class SignalReview(FindingReview):
    dwi: Signal | None = None
    adc: Signal | None = None
    flair: Signal | None = None


class IschemicLesionReview(FindingReview):
    present: StrictBool | None = None
    signal_characteristics: SignalReview | None = None
    dwi_flair_mismatch: StrictBool | None = None


class HemorrhageReview(FindingReview):
    present: StrictBool | None = None
    type: Literal["none", "primary_ich", "hemorrhagic_transformation"] | None = None
    ecass_grade: Literal["none", "HI1", "HI2", "PH1", "PH2"] | None = None


class MassEffectReview(FindingReview):
    present: StrictBool | None = None
    midline_shift_mm: Annotated[FiniteFloat, Field(ge=0)] | None = None


class VascularReview(FindingReview):
    lvo_detected: StrictBool | None = None
    occluded_vessel: Annotated[str, Field(max_length=200)] | None = None


class MaskFindingsReview(FindingReview):
    ischemic_lesion: IschemicLesionReview | None = None
    hemorrhage: HemorrhageReview | None = None
    mass_effect: MassEffectReview | None = None
    vascular_status: VascularReview | None = None


class CriticalFinding(BaseModel):
    severity: Literal["CRITICAL"] = "CRITICAL"
    code: Literal["DWI_FLAIR_MISMATCH", "LVO", "HEMORRHAGE", "MIDLINE_SHIFT"]
    message: str


class MaskRevisionRequest(BaseModel):
    expected_parent_mask_id: UUID
    expected_parent_version_no: int = Field(ge=1)
    create_working_copy: bool = False
    tool: Literal["Brush", "Eraser", "Thresh"]
    revision_reason: str = Field(min_length=1, max_length=500)
    gzip_base64: str = Field(
        min_length=1, max_length=MAX_ENCODED_MASK_LENGTH,
        repr=False, description="Base64 mask (gzip); up to 45,000,000 characters and 32,000,000 voxels.",
    )
    dimensions: tuple[int, int, int]
    voxel_spacing_mm: tuple[float, float, float]
    dwi_grid: MaskGridReference
    reviewed_findings: MaskFindingsReview | None = None


class MaskRevisionOut(BaseModel):
    study_id: str
    mask_id: UUID
    parent_mask_id: UUID
    parent_mask_type: MaskType
    mask_type: Literal[MaskType.HUMAN_REVISION]
    approval_status: Literal[MaskApproval.DRAFT]
    version: str
    version_no: int
    volume_ml: float
    clusters: int
    revision_reason: str
    tool: str
    dimensions: tuple[int, int, int]
    voxel_spacing_mm: tuple[float, float, float]
    findings: dict[str, Any]
    clinical_alerts: list[CriticalFinding]


class MaskRevisionSnapshot(BaseModel):
    mask_id: UUID
    parent_mask_id: UUID | None
    parent_mask_type: MaskType | None
    mask_type: Literal[MaskType.HUMAN_REVISION]
    approval_status: MaskApproval
    version_no: int
    revision_reason: str
    tool: Literal["Brush", "Eraser", "Thresh"]
    gzip_base64: str
    dimensions: tuple[int, int, int]
    voxel_spacing_mm: tuple[float, float, float]
    dwi_grid: MaskGridReference | None = None
