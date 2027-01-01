export type MaskType = "DATASET_REFERENCE" | "AI_DRAFT" | "HUMAN_REVISION";
export type MaskApproval = "REFERENCE" | "DRAFT" | "APPROVED";

export type DwiGrid = {
  series_id: string;
  storage_object_id: string;
  file_hash: string;
  affine: number[];
};

export type SignedMaskMeasurements = {
  volume_ml: number;
  clusters: number;
  foreground_voxels: number;
};

export type MaskSnapshot = {
  row_order?: "nifti" | "display";
  gzip_base64: string;
  dimensions: [number, number, number];
  voxel_spacing_mm: [number, number, number];
  dwi_grid: DwiGrid | null;
};

export type MaskSource = {
  maskId: string;
  versionNo: number;
  type: MaskType;
  approvalStatus: MaskApproval;
  parentType?: MaskType | null;
};

export const MASK_SOURCE_LABEL: Record<MaskType, string> = {
  DATASET_REFERENCE: "Reference outline",
  AI_DRAFT: "Suggested outline",
  HUMAN_REVISION: "Adjusted outline",
};

export const MASK_BRUSH_RADIUS_MM = { min: 2, max: 18, initial: 8 } as const;

