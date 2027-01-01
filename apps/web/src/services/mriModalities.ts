export const MRI_MODALITIES = ["dwi", "adc", "flair"] as const;
export type MriModality = (typeof MRI_MODALITIES)[number];
export type MriPaths = Partial<Record<MriModality, string | null>>;

export function missingMriModalities(paths: MriPaths | null | undefined): MriModality[] {
  return MRI_MODALITIES.filter((modality) => !paths?.[modality]?.trim());
}
