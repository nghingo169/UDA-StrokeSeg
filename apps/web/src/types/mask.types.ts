export type MaskType = "DATASET_REFERENCE" | "AI_DRAFT" | "HUMAN_REVISION";
export type MaskApproval = "REFERENCE" | "DRAFT" | "APPROVED";

export type MaskSource = {
  maskId: string;
  versionNo: number;
  type: MaskType;
  approvalStatus: MaskApproval;
  parentType?: MaskType | null;
};

export const MASK_SOURCE_LABEL: Record<MaskType, string> = {
  DATASET_REFERENCE: "ISLES-2022 dataset reference",
  AI_DRAFT: "AI draft",
  HUMAN_REVISION: "Human revision",
};

