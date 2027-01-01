from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.schemas.auth_schema import Password
from app.schemas.mask_schema import MAX_ENCODED_MASK_LENGTH, MaskGridReference


class SignOffRequest(BaseModel):
    password: Password
    initial_suggested_text: str
    final_clinical_note: str
    initial_mask_base64: str | None = Field(
        default=None, min_length=1, max_length=MAX_ENCODED_MASK_LENGTH,
        repr=False, description="Base64 mask (see mask_encoding); up to 45,000,000 characters and 32,000,000 voxels.",
    )
    final_mask_base64: str | None = Field(
        default=None, min_length=1, max_length=MAX_ENCODED_MASK_LENGTH,
        repr=False, description="Base64 mask (see mask_encoding); up to 45,000,000 characters and 32,000,000 voxels.",
    )
    mask_baseline_id: UUID | None = None
    mask_source_id: UUID | None = None
    mask_source_version_no: int | None = Field(default=None, ge=1)
    mask_encoding: Literal["raw", "gzip"] = "raw"
    mask_dimensions: tuple[int, int, int] | None = None
    mask_voxel_spacing_mm: tuple[float, float, float] | None = None
    dwi_grid: MaskGridReference | None = None
    replace_dictation_used: bool = False
    attest: bool = True

    @model_validator(mode="after")
    def validate_mask_snapshot(self):
        fields = (
            self.initial_mask_base64, self.final_mask_base64, self.mask_baseline_id,
            self.mask_source_id, self.mask_source_version_no, self.mask_dimensions,
            self.mask_voxel_spacing_mm, self.dwi_grid,
        )
        if any(value is not None for value in fields) and any(value is None for value in fields):
            raise ValueError("Provide both masks, their source and version, and the DWI grid together.")
        return self


class SignOffCorrectionRequest(SignOffRequest):
    attest: bool
    expected_report_version: int = Field(ge=1)
    correction_reason: str = Field(min_length=1, max_length=500)


class TreatmentPlanRequest(BaseModel):
    treatment: str
    note: str = ""


class ClinicalFeedbackRequest(BaseModel):
    note: str
    treatment: str | None = None
    clinical_utility: int | None = Field(default=None, ge=1, le=5)
