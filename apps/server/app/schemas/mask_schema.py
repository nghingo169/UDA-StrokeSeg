from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class MaskType(StrEnum):
    DATASET_REFERENCE = "DATASET_REFERENCE"
    AI_DRAFT = "AI_DRAFT"
    HUMAN_REVISION = "HUMAN_REVISION"


class MaskApproval(StrEnum):
    REFERENCE = "REFERENCE"
    DRAFT = "DRAFT"
    APPROVED = "APPROVED"


class MaskRevisionRequest(BaseModel):
    expected_parent_mask_id: UUID
    create_working_copy: bool = False
    tool: Literal["Brush", "Eraser", "Thresh"]
    revision_reason: str = Field(min_length=1, max_length=500)
    gzip_base64: str = Field(min_length=1, max_length=45_000_000)
    dimensions: tuple[int, int, int]
    voxel_spacing_mm: tuple[float, float, float]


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
    revision_reason: str
    tool: str
    dimensions: tuple[int, int, int]
    voxel_spacing_mm: tuple[float, float, float]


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
