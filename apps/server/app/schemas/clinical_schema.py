import base64
import binascii
import math
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator


class SignOffRequest(BaseModel):
    password: str
    initial_suggested_text: str
    final_clinical_note: str
    initial_mask_base64: str | None = None
    final_mask_base64: str | None = None
    mask_baseline_id: UUID | None = None
    mask_source_id: UUID | None = None
    mask_encoding: Literal["raw", "gzip"] = "raw"
    mask_dimensions: tuple[int, int, int] | None = None
    mask_voxel_spacing_mm: tuple[float, float, float] | None = None
    replace_dictation_used: bool = False
    attest: bool = True

    @field_validator("initial_mask_base64", "final_mask_base64")
    @classmethod
    def validate_mask_base64(cls, value: str | None) -> str | None:
        if value is not None:
            try:
                decoded = base64.b64decode(value, validate=True)
            except (binascii.Error, ValueError) as error:
                raise ValueError("Mask data must be valid base64.") from error
            if len(decoded) > 50_000_000:
                raise ValueError("Mask data exceeds the supported volume.")
        return value

    @model_validator(mode="after")
    def validate_mask_snapshot(self):
        has_initial = self.initial_mask_base64 is not None
        has_final = self.final_mask_base64 is not None
        if has_initial != has_final:
            raise ValueError("Initial and final mask data must be provided together.")
        if (self.mask_baseline_id is not None or self.mask_source_id is not None) and (
            not has_initial or self.mask_baseline_id is None or self.mask_source_id is None
        ):
            raise ValueError("Provide both mask IDs with the mask snapshot.")

        has_geometry = self.mask_dimensions is not None and self.mask_voxel_spacing_mm is not None
        if has_initial != has_geometry:
            raise ValueError("Mask dimensions and voxel spacing are required with mask data.")
        if has_initial:
            assert self.mask_dimensions is not None
            assert self.mask_voxel_spacing_mm is not None
            if any(dimension < 1 for dimension in self.mask_dimensions):
                raise ValueError("Mask dimensions must be positive.")
            if math.prod(self.mask_dimensions) > 50_000_000:
                raise ValueError("Mask dimensions exceed the supported volume.")
            if any(not math.isfinite(spacing) or spacing <= 0 for spacing in self.mask_voxel_spacing_mm):
                raise ValueError("Voxel spacing must contain three positive finite values.")
        return self


class TreatmentPlanRequest(BaseModel):
    treatment: str
    note: str = ""


class ClinicalFeedbackRequest(BaseModel):
    note: str
    treatment: str | None = None
    clinical_utility: int | None = Field(default=None, ge=1, le=5)
