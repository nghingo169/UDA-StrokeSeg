type StudyMetrics = {
  volume?: number;
  territory?: string;
  side?: string;
};

export function sexInitial(sex: string) {
  return sex.startsWith("M") ? "M" : sex.startsWith("F") ? "F" : "?";
}

export function patientLine(patient: string, age: number | null, sex: string) {
  return age === null ? `${patient}, age unknown` : `${patient}, ${age}${sexInitial(sex)}`;
}

function territoryKnown(study: Pick<StudyMetrics, "volume" | "territory" | "side">) {
  const territory = study.territory?.trim();
  const sideKnown = Boolean(study.side && study.side !== "Undetermined" && study.side !== "-");
  return Boolean(study.volume && territory && territory !== "-" && sideKnown);
}

export function territoryPhrase(study: Pick<StudyMetrics, "volume" | "territory" | "side">) {
  if (!territoryKnown(study)) return "Not detected";
  const territory = study.territory?.trim();
  if (/^(undetermined|unknown|unavailable)$/i.test(territory ?? "")) {
    return [study.side, "territory pending review"].join(", ");
  }
  const side = study.side?.startsWith("Left") ? "Left" : study.side?.startsWith("Right") ? "Right" : "";
  return side ? `${side} ${territory}` : territory ?? "Not detected";
}
