import type { StrokeCase } from "../types/strokeCase";

type StudyMetrics = {
  volume?: number;
  inferredReady?: boolean;
  territory?: string;
  side?: string;
};

export function sexInitial(sex: string) {
  return sex.startsWith("M") ? "M" : sex.startsWith("F") ? "F" : "?";
}

export function patientLine(patient: string, age: number | null, sex: string) {
  return age === null ? `${patient}, age unknown` : `${patient}, ${age}${sexInitial(sex)}`;
}

export function maskIsEmpty(study: Pick<StudyMetrics, "volume" | "inferredReady">) {
  if (study.inferredReady === false) return false;
  return !study.volume;
}

export function territoryKnown(study: Pick<StudyMetrics, "volume" | "territory" | "side">) {
  const territory = study.territory?.trim();
  const sideKnown = Boolean(study.side && study.side !== "Undetermined" && study.side !== "-");
  return Boolean(study.volume && territory && territory !== "-" && sideKnown);
}

export function territoryPhrase(study: Pick<StudyMetrics, "volume" | "territory" | "side">) {
  if (!territoryKnown(study)) return "Not detected";
  const territory = study.territory?.trim();
  const side = study.side?.startsWith("Left") ? "Left" : study.side?.startsWith("Right") ? "Right" : "";
  return side ? `${side} ${territory}` : territory ?? "Not detected";
}

export function impressionSentence(study: Pick<StudyMetrics, "volume" | "territory" | "side">) {
  if (!territoryKnown(study)) {
    return "The signed impression does not name a vascular territory.";
  }
  const side = study.side?.startsWith("Left") ? "left" : study.side?.startsWith("Right") ? "right" : "";
  const territory = study.territory?.trim();
  return side
    ? `Acute ischemic infarct in the ${side} ${territory} territory.`
    : `Acute ischemic infarct in the ${territory} territory.`;
}

export function measurementSentence(study: StrokeCase) {
  if (study.inferredReady === false) {
    return "Lesion measurements are unavailable in the database.";
  }
  const clusters = `${study.clusters} cluster${study.clusters === 1 ? "" : "s"}`;
  if (maskIsEmpty(study) || !territoryKnown(study)) {
    return `Verified lesion measurements: ${study.volume.toFixed(1)} mL, ${clusters}. No confirmed side or territory. An empty or incomplete mask is not a negative study.`;
  }
  return `Verified lesion measurements: ${study.volume.toFixed(1)} mL, ${clusters}, ${study.side.toLowerCase()}, ${study.territory} territory.`;
}
