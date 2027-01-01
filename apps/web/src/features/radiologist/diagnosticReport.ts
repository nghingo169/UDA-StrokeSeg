import type { LiveStudy } from "@/hooks/useStudies";
import type { MaskFindingsReview } from "@/services/workspaceApi";

export const NOTE_SECTIONS = ["Technique", "Findings", "Impression", "Recommendation"] as const;
export type NoteSection = typeof NOTE_SECTIONS[number];
export type DiagnosticSections = Record<NoteSection, string>;
export type Signal = "unknown" | "high" | "normal" | "low";
export type HemorrhageReview = "unknown" | "none" | "unclassified" | "primary_ich" | "transformation_ungraded" | "HI1" | "HI2" | "PH1" | "PH2";
export type DiagnosticAssessment = {
  lesion: "unconfirmed" | "confirmed" | "absent";
  dwi: Signal;
  adc: Signal;
  flair: Signal;
  dwiFlairMismatch?: boolean;
  hemorrhage: HemorrhageReview;
  massEffect: "unknown" | "none" | "present";
  midlineShiftMm: string;
  vessels: "unknown" | "no_lvo" | "lvo";
  occludedVessel: string;
  aspectsReviewed: boolean;
  aspectsRegions: string[];
  additionalFindings: string;
  additionalFindingsVi: string;
};

export const ASPECTS_REGIONS = ["C", "L", "IC", "I", "M1", "M2", "M3", "M4", "M5", "M6"] as const;

export function initialAssessment(study: LiveStudy): DiagnosticAssessment {
  const lesion = study.findings?.ischemic_lesion;
  const signal = lesion?.signal_characteristics;
  const hemorrhage = study.findings?.hemorrhage;
  const vessel = study.findings?.vascular_status;
  const shift = study.findings?.mass_effect?.midline_shift_mm;
  const regions = lesion?.aspects_affected_regions?.filter((region) => ASPECTS_REGIONS.includes(region as typeof ASPECTS_REGIONS[number])) ?? [];
  return {
    lesion: lesion?.present === true ? "confirmed" : lesion?.present === false ? "absent" : "unconfirmed",
    dwi: signal?.dwi === "hyperintense" ? "high" : signal?.dwi === "hypointense" ? "low" : signal?.dwi === "isointense" ? "normal" : "unknown",
    adc: signal?.adc === "hyperintense" ? "high" : signal?.adc === "hypointense" ? "low" : signal?.adc === "isointense" ? "normal" : "unknown",
    flair: signal?.flair === "hyperintense" ? "high" : signal?.flair === "hypointense" ? "low" : signal?.flair === "isointense" ? "normal" : "unknown",
    dwiFlairMismatch: lesion?.dwi_flair_mismatch ?? undefined,
    hemorrhage: hemorrhage?.present === false ? "none"
      : hemorrhage?.present !== true ? "unknown"
      : hemorrhage.type === "primary_ich" ? "primary_ich"
      : hemorrhage.ecass_grade && hemorrhage.ecass_grade !== "none" ? hemorrhage.ecass_grade
      : hemorrhage.type === "hemorrhagic_transformation" ? "transformation_ungraded" : "unclassified",
    massEffect: study.findings?.mass_effect?.present === true ? "present" : study.findings?.mass_effect?.present === false ? "none" : shift != null ? "present" : "unknown",
    midlineShiftMm: shift == null ? "" : String(shift),
    vessels: vessel?.lvo_detected === true ? "lvo" : vessel?.lvo_detected === false ? "no_lvo" : "unknown",
    occludedVessel: typeof vessel?.occluded_vessel === "string" ? vessel.occluded_vessel : vessel?.occluded_vessel?.en ?? "",
    aspectsReviewed: regions.length > 0,
    aspectsRegions: regions,
    additionalFindings: study.findings?.incidental_or_chronic_findings?.en?.join("; ") ?? "",
    additionalFindingsVi: study.findings?.incidental_or_chronic_findings?.vi?.join("; ") ?? "",
  };
}

const CRITICAL_ASSESSMENT_GROUPS = [
  ["lesion", "dwi", "adc", "flair", "dwiFlairMismatch"],
  ["hemorrhage"],
  ["massEffect", "midlineShiftMm"],
  ["vessels", "occludedVessel"],
] as const;

const ASSESSMENT_GROUPS = [
  ...CRITICAL_ASSESSMENT_GROUPS,
  ["aspectsReviewed", "aspectsRegions"],
  ["additionalFindings", "additionalFindingsVi"],
] as const;

function groupChanged(
  group: readonly (keyof DiagnosticAssessment)[],
  current: DiagnosticAssessment,
  previous: DiagnosticAssessment,
) {
  return group.some((field) => JSON.stringify(current[field]) !== JSON.stringify(previous[field]));
}

export function mergeRecalculatedAssessment(
  current: DiagnosticAssessment,
  previous: DiagnosticAssessment,
  recalculated: DiagnosticAssessment,
  submitted?: DiagnosticAssessment,
): DiagnosticAssessment {
  const merged = { ...recalculated };
  for (const [index, group] of ASSESSMENT_GROUPS.entries()) {
    const reference = submitted && index < CRITICAL_ASSESSMENT_GROUPS.length ? submitted : previous;
    if (groupChanged(group, current, reference)) {
      for (const field of group) Object.assign(merged, { [field]: current[field] });
    }
  }
  return merged;
}

export function maskFindingsReview(
  current: DiagnosticAssessment,
  source: DiagnosticAssessment,
): MaskFindingsReview {
  const review: MaskFindingsReview = {};
  const [lesion, hemorrhage, massEffect, vessels] = CRITICAL_ASSESSMENT_GROUPS;
  const signal = { high: "hyperintense", normal: "isointense", low: "hypointense", unknown: null };
  if (groupChanged(lesion, current, source)) {
    review.ischemic_lesion = {
      present: current.lesion === "unconfirmed" ? null : current.lesion === "confirmed",
      dwi_flair_mismatch: current.dwiFlairMismatch ?? null,
      signal_characteristics: {
        dwi: signal[current.dwi], adc: signal[current.adc], flair: signal[current.flair],
      },
    };
  }
  if (groupChanged(hemorrhage, current, source)) {
    const grade = ["HI1", "HI2", "PH1", "PH2"].find((value) => value === current.hemorrhage);
    review.hemorrhage = {
      present: current.hemorrhage === "unknown" ? null : current.hemorrhage !== "none",
      type: grade || current.hemorrhage === "transformation_ungraded" ? "hemorrhagic_transformation"
        : current.hemorrhage === "primary_ich" || current.hemorrhage === "none" ? current.hemorrhage : null,
      ecass_grade: grade ?? null,
    };
  }
  if (groupChanged(massEffect, current, source)) {
    const shift = current.midlineShiftMm.trim();
    review.mass_effect = {
      present: current.massEffect === "unknown" ? null : current.massEffect === "present",
      midline_shift_mm: shift && Number.isFinite(Number(shift)) && Number(shift) >= 0 ? Number(shift) : null,
    };
  }
  if (groupChanged(vessels, current, source)) {
    review.vascular_status = {
      lvo_detected: current.vessels === "unknown" ? null : current.vessels === "lvo",
      occluded_vessel: current.vessels === "lvo" ? current.occludedVessel.trim() || null : null,
    };
  }
  return review;
}

export function parseDiagnosticNote(value: string, _study: LiveStudy): DiagnosticSections {
  const base: DiagnosticSections = { Technique: "", Findings: "", Impression: "", Recommendation: "" };
  // A partial report must never acquire findings or recommendations it didn't contain.
  value = value.replace(/\r\n?/g, "\n");
  if (!/^(Technique|Findings|Impression|Recommendation):/.test(value.trimStart())) return { ...base, Findings: value };
  for (const label of NOTE_SECTIONS) {
    const start = value.search(new RegExp("^" + label + ":", "m"));
    if (start < 0) continue;
    const next = NOTE_SECTIONS.map((item) => value.search(new RegExp("^" + item + ":", "m"))).filter((at) => at > start).sort((a, b) => a - b)[0] ?? value.length;
    base[label] = value.slice(start + label.length + 1, next).trim();
  }
  const aliases: Record<string, string> = {
    "Size and score": "Core & score", "Size, score": "Core & score", Bleeding: "Hemorrhage",
    "FLAIR correlation": "FLAIR", "Intracranial vessels": "Vessels",
  };
  base.Findings = base.Findings.replace(/^([ \t]*•?[ \t]*)(Size and score|Size, score|Bleeding|FLAIR correlation|Intracranial vessels)(?=\s*(?:\/|:))/gm,
    (_, prefix: string, label: string) => prefix + aliases[label]);
  base.Impression = base.Impression.replace(/^(\s*•?\s*)(Bleeding not excluded|No bleeding seen|Intracranial bleeding)\.(?=\s|$)/gm,
    (_, prefix: string, summary: string) => `${prefix}${summary.replace(/bleeding/i, (word) => word === "Bleeding" ? "Hemorrhage" : "hemorrhage")}.`);
  return base;
}

export function serializeDiagnosticNote(note: DiagnosticSections) {
  return NOTE_SECTIONS.map((label) => `${label}:\n${note[label]}`).join("\n\n");
}

export function initialDiagnosticNote(study: LiveStudy) {
  return serializeDiagnosticNote(buildDiagnosticNote(study, initialAssessment(study), study.volume, study.clusters, study.measurementAvailable));
}

export function workingAssessment(study: LiveStudy) {
  const source = initialAssessment(study);
  const saved = study.assessmentDraft;
  const value = saved ? mergeRecalculatedAssessment(saved.value, saved.source, source) : source;
  return { source, value };
}

/** Shared review must never fill gaps in a recorded report with generated findings. */
export function consultationDiagnosticNote(study: LiveStudy, metrics?: { volume: number; clusters: number }) {
  if (study.signed || study.workflow === "Signed off" || study.reportVersion != null) {
    return { source: "Signed report", text: study.clinicalNote?.trim() || "" };
  }
  if (study.clinicalNoteDraft?.trim()) {
    const generated = buildDiagnosticNote(study, workingAssessment(study).value, study.volume, study.clusters, study.measurementAvailable);
    return { source: "Saved draft", text: refreshLegacySuggestedNote(study.clinicalNoteDraft.trim(), generated, study) };
  }
  if (study.clinicalNote?.trim()) return { source: "Study note", text: study.clinicalNote.trim() };
  if (study.inferenceNote && (!metrics || (Math.abs(metrics.volume - study.volume) < 0.005 && metrics.clusters === study.clusters))) {
    return { source: "System suggestion", text: study.inferenceNote };
  }
  if (metrics && Number.isFinite(metrics.volume) && metrics.volume >= 0) {
    const draft = buildDiagnosticNote(study, workingAssessment(study).value, metrics.volume, metrics.clusters, true);
    return { source: "System suggestion", text: serializeDiagnosticNote(draft) };
  }
  const available = study.measurementAvailable || study.seriesAvailable ||
    (study.findings && Object.keys(study.findings).length > 0);
  return { source: "System suggestion", text: available ? serializeDiagnosticNote(
    buildDiagnosticNote(study, workingAssessment(study).value, study.volume, study.clusters, study.measurementAvailable)
  ) : "" };
}

export function refreshLegacySuggestedNote(value: string, generated: DiagnosticSections, study: LiveStudy) {
  // Earlier templates have different clinical wording. Retain the English observations,
  // including edits, instead of replacing the entire draft with today's assessment.
  if (/^• Chuỗi xung: .+Chất lượng ảnh:/m.test(value) && /^• Diffusion \/ Khuếch tán:/m.test(value)) {
    value = value.replace(/^• Chuỗi xung: [^\n]*\n/m, "")
      .replace(/^(• [^:\n]+?) \/ (Khuếch tán|Thể tích và điểm|Xuất huyết|Hiệu ứng khối|Mạch máu|Ghi nhận khác):/gm, "$1:")
      .replace(/^(• .+?) \/ ((?:Ổ phân vùng tại|Chưa xác định|[\d.]+ mL; DWI-ASPECTS không|Chưa có SWI|Chưa đánh giá|Chưa có TOF|Không ghi nhận|Nghi tổn thương|Đối chiếu NIHSS|Bổ sung SWI|Bổ sung ảnh mạch)[^\n]*?\.)(?=\r?$)/gm, "$1")
      .replace(/^• Other findings: None recorded$/gm, "• Other findings: None recorded.");
  }
  if (/^Technique:/m.test(value) && /^• (FLAIR correlation|Intracranial vessels|Size and score):/m.test(value) && !value.includes(" / ")) {
    value = serializeDiagnosticNote(parseDiagnosticNote(value, study));
  }
  if (!/^• Chuỗi xung:/m.test(value) || !value.includes(" / ")) return value;
  const sections = parseDiagnosticNote(value, study);
  const english = Object.fromEntries(NOTE_SECTIONS.map((section) => {
    const lines = sections[section].split("\n").filter((line) => !line.startsWith("• Chuỗi xung:"));
    return [section, lines.map((line) => {
      const labeled = line.replace(/^(• )(Diffusion|Core & score|Hemorrhage|Mass effect|Vessels|Other findings) \/ [^:]+: /, "$1$2: ");
      const divider = labeled.indexOf(" / ");
      let result = divider < 0 ? labeled : labeled.slice(0, divider);
      if (result.startsWith("• Mass effect: Mass effect present.")) {
        result += line.match(/ Midline shift [\d.]+ mm\./)?.[0] ?? "";
      }
      if (result.startsWith("• Other findings:") && !result.endsWith(".")) result += ".";
      return result;
    }).join("\n")];
  })) as DiagnosticSections;
  return NOTE_SECTIONS.every((section) => english[section] === generated[section])
    ? serializeDiagnosticNote(generated)
    : value;
}

export function reconcileDiagnosticNote(value: string, previous: DiagnosticSections, next: DiagnosticSections, study: LiveStudy) {
  const sections = parseDiagnosticNote(value, study);
  const stale: NoteSection[] = [];
  for (const section of NOTE_SECTIONS) {
    if (previous[section] === next[section]) continue;
    if (sections[section] === previous[section]) sections[section] = next[section];
    else if (section === "Findings") {
      // Update untouched rows independently, preserving the clinician's free text.
      const label = (row: string) => row.split(":")[0];
      const oldRows = previous.Findings.split("\n");
      const newRows = next.Findings.split("\n");
      const rows = sections.Findings.split("\n");
      for (const key of new Set([...oldRows, ...newRows].map(label))) {
        const before = oldRows.find((row) => label(row) === key);
        const after = newRows.find((row) => label(row) === key);
        if (before === after) continue;
        const at = before === undefined ? -1 : rows.indexOf(before);
        if (at >= 0) rows.splice(at, 1, ...(after === undefined ? [] : [after]));
        else if (before === undefined && after !== undefined && !rows.some((row) => label(row) === key)) {
          const earlier = newRows.slice(0, newRows.indexOf(after)).map(label);
          const anchor = rows.reduce((last, row, index) => earlier.includes(label(row)) ? index : last, -1);
          rows.splice(anchor + 1, 0, after);
        } else if (!stale.includes(section)) stale.push(section);
      }
      sections.Findings = rows.join("\n");
    } else stale.push(section);
  }
  return { value: serializeDiagnosticNote(sections), stale };
}

export function diagnosticStage(a: DiagnosticAssessment, hasAdc: boolean, hasFlair: boolean, hasDwi = true) {
  if (a.lesion !== "confirmed" || !hasDwi || !hasAdc || a.dwi === "unknown" || a.adc === "unknown") return "undetermined";
  if (a.dwi === "high" && a.adc === "low") {
    if (!hasFlair || a.flair === "unknown") return "restricted";
    return a.flair === "normal" && a.dwiFlairMismatch !== false ? "early_hyperacute" : a.flair === "high" ? "acute" : "restricted";
  }
  if (!hasFlair) return "indeterminate_signal";
  if ((a.dwi === "high" || a.dwi === "normal") && (a.adc === "normal" || a.adc === "high") && a.flair === "high") return "subacute";
  if ((a.dwi === "low" || a.dwi === "normal") && a.adc === "high" && a.flair === "low") return "chronic";
  return "indeterminate_signal";
}

export function isMcaTerritory(study: LiveStudy) {
  return /\bMCA\b|middle cerebral|terminal ICA/i.test(study.territory);
}

function hasTerritory(study: LiveStudy) {
  return !/^(?:|-|undetermined|unknown|unavailable|not assessed)$/i.test(study.territory?.trim() ?? "");
}

function lesionLocation(study: LiveStudy) {
  if (!hasTerritory(study)) {
    if (/^left/i.test(study.side)) return { en: "left hemisphere", vi: "bán cầu trái" };
    if (/^right/i.test(study.side)) return { en: "right hemisphere", vi: "bán cầu phải" };
    if (/^bilateral/i.test(study.side)) return { en: "both hemispheres", vi: "cả hai bán cầu" };
    return { en: "an unlocalized region", vi: "vùng chưa xác định" };
  }
  const side = study.side && study.side !== "Undetermined" ? study.side.replace(/ hemisphere/i, "") : "undetermined side";
  const territory = study.territory && study.territory !== "-" ? study.territory : "undetermined territory";
  const en = territory.toLowerCase().includes(side.toLowerCase()) ? territory : `${side} ${territory}`;
  const vessel = /\bMCA\b/i.test(territory) ? "động mạch não giữa" : /\bACA\b/i.test(territory) ? "động mạch não trước" : /\bPCA\b/i.test(territory) ? "động mạch não sau" : /\bBA\b|basilar/i.test(territory) ? "động mạch thân nền" : /\bVA\b|vertebral/i.test(territory) ? "động mạch đốt sống" : territory;
  const sideVi = /left/i.test(side) ? "trái" : /right/i.test(side) ? "phải" : /bilateral/i.test(side) ? "hai bên" : "chưa rõ bên";
  return { en, vi: `vùng cấp máu ${vessel} ${sideVi}` };
}

export function studyDiagnosticStage(study: LiveStudy, a: DiagnosticAssessment) {
  const missing = study.missingModalities;
  return diagnosticStage(a, !missing.includes("adc"), !missing.includes("flair"), !missing.includes("dwi"));
}

export const ESTIMATED_STAGE_LABELS: Record<ReturnType<typeof diagnosticStage>, string> = {
  early_hyperacute: "Early hyperacute",
  acute: "Late hyperacute / acute",
  subacute: "Subacute",
  chronic: "Chronic",
  restricted: "Undetermined",
  undetermined: "Undetermined",
  indeterminate_signal: "Undetermined",
};

export function diagnosticAlerts(study: LiveStudy, a: DiagnosticAssessment) {
  const alerts: string[] = [];
  const reportedMismatch = a.dwiFlairMismatch === true && study.missingModalities.length === 0 &&
    a.lesion !== "absent" && (a.dwi === "high" || a.dwi === "unknown") &&
    (a.adc === "low" || a.adc === "unknown") && (a.flair === "normal" || a.flair === "unknown");
  if (studyDiagnosticStage(study, a) === "early_hyperacute" || reportedMismatch) alerts.push("DWI–FLAIR mismatch");
  if (a.vessels === "lvo") alerts.push("Large vessel occlusion");
  if (a.hemorrhage !== "unknown" && a.hemorrhage !== "none") alerts.push("Hemorrhage");
  const shift = Number(a.midlineShiftMm);
  if (Number.isFinite(shift) && shift >= 5) alerts.push(`Midline shift ${a.midlineShiftMm} mm`);
  return alerts;
}

export function assessmentGaps(study: LiveStudy, a: DiagnosticAssessment) {
  return [
    (a.lesion === "unconfirmed" || (a.lesion === "confirmed" && (
      (!study.missingModalities.includes("dwi") && a.dwi === "unknown") ||
      (!study.missingModalities.includes("adc") && a.adc === "unknown")
    ))) && "diffusion",
    (!study.missingModalities.includes("flair") && a.flair === "unknown") && "FLAIR signal",
    a.hemorrhage === "unknown" && "hemorrhage",
    a.massEffect === "unknown" && "mass effect",
    a.vessels === "unknown" && "vessels",
    isMcaTerritory(study) && a.lesion === "confirmed" && !a.aspectsReviewed && "DWI-ASPECTS",
  ].filter((item): item is string => typeof item === "string");
}

// The rail counts highlighted Findings rows. Sign-off also lists unconfirmed assessments.
export function findingNeedsReview(line: string) {
  return /not assessed|not performed|not read yet|unavailable|cannot be excluded|was not included|pending region|pending territory|\breview (?:DWI|susceptibility|source images|vessel patency|areas outside)|verify (?:alignment|ASPECTS)|signal correlation incomplete/i.test(line);
}

export function buildDiagnosticNote(study: LiveStudy, a: DiagnosticAssessment, volume: number, clusters: number, hasVolume: boolean): DiagnosticSections {
  const missing = study.missingModalities;
  const hasDwi = !missing.includes("dwi");
  const hasAdc = !missing.includes("adc");
  const hasFlair = !missing.includes("flair");
  const stage = diagnosticStage(a, hasAdc, hasFlair, hasDwi);
  const mca = isMcaTerritory(study);
  const { en: place } = lesionLocation(study);
  const location = place.replace(/^(Left|Right|Bilateral)\b/, side => side.toLowerCase());
  const area = /^(left |right |bilateral )?(MCA|ACA|PCA)$/i.test(location) ? `${location} territory` : location;
  const measured = hasVolume && Number.isFinite(volume);
  const volumeText = measured ? `${volume.toFixed(2)} mL` : "unavailable";
  const score = a.aspectsReviewed && mca && a.lesion === "confirmed" && stage !== "undetermined" && stage !== "indeterminate_signal" && stage !== "subacute" && stage !== "chronic" ? 10 - a.aspectsRegions.length : null;
  const scoreText = score == null ? "" : ` DWI-ASPECTS ${score}/10 (affected: ${a.aspectsRegions.join(", ") || "none"}).`;
  const available = ["DWI", "ADC", "FLAIR"].filter((sequence) => !missing.includes(sequence.toLowerCase() as "dwi" | "adc" | "flair"));
  const extraSequences = study.studyMetadata?.sequences_available?.filter((sequence) => !["DWI", "ADC", "FLAIR"].includes(sequence.toUpperCase()) && !available.includes(sequence)) ?? [];
  const sequences = [...available, ...extraSequences];
  const swiAvailable = sequences.some((sequence) => /SWI|GRE/i.test(sequence));
  const mraAvailable = sequences.some((sequence) => /MRA|CTA/i.test(sequence));
  const notPerformed = [...missing.map((sequence) => sequence.toUpperCase()), ...(!swiAvailable ? ["SWI/GRE"] : []), ...(!mraAvailable ? ["TOF-MRA/CTA"] : [])];
  const signals = `DWI ${a.dwi}, ADC ${a.adc}`;
  const stageText: Record<string, string> = {
    early_hyperacute: "Early hyperacute signal pattern with DWI–FLAIR mismatch; exact onset time requires clinical confirmation",
    acute: "Acute signal pattern with FLAIR hyperintensity",
    restricted: "True restricted diffusion",
    subacute: "Subacute pattern with ADC pseudonormalization/T2 shine-through; not a new hyperacute event",
    chronic: "Chronic pattern compatible with encephalomalacia/gliosis",
    undetermined: "Stage cannot be determined from unconfirmed or missing DWI/ADC findings",
    indeterminate_signal: "Signal pattern is indeterminate; review images and clinical history",
  };
  const auto = study.findings?.automated_measurements;
  const matched = auto && hasVolume && volume > 0 && Math.abs(auto.volume_ml - volume) < 0.005 &&
    auto.clusters === clusters && a.lesion !== "absent" && !study.signed;
  const ratio = (key: "dwi" | "adc" | "flair") => {
    const value = matched ? auto.signals?.[key]?.ratio : undefined;
    return value != null && Number.isFinite(value) && value > 0 ? value.toFixed(2) : null;
  };
  const paired = hasDwi && hasAdc && ratio("dwi") && ratio("adc");
  const dwiRatioNum = Number(ratio("dwi"));
  const adcRatioNum = Number(ratio("adc"));
  const flairRatioNum = ratio("flair") ? Number(ratio("flair")) : null;
  const inferredStage = matched && paired
    ? dwiRatioNum > 1 && adcRatioNum < 1
      ? flairRatioNum != null && flairRatioNum <= 1 ? "early_hyperacute" : "acute"
      : "restricted"
    : null;
  const diffusionDetail = paired && (a.dwi === "unknown" || a.adc === "unknown")
    ? ` Median signal vs mirrored control: DWI ${ratio("dwi")}×, ADC ${ratio("adc")}×.` : "";
  const flairDetail = hasFlair && ratio("flair") && a.flair === "unknown"
    ? `Median signal ${ratio("flair")}× mirrored control (${flairRatioNum != null && flairRatioNum > 1 ? "FLAIR hyperintense" : "no clear hyperintensity; possible DWI–FLAIR mismatch"}).` : "";
  const diffusion = a.lesion === "absent" ? hasDwi && hasAdc ? "No focal restricted diffusion identified by clinician review." : "No lesion recorded, but missing DWI/ADC prevents exclusion of acute restricted diffusion." :
    !measured || volume === 0 ? "No segmented core is available; a negative mask alone does not exclude ischemia." :
    !hasAdc ? "ADC map unavailable to exclude T2 shine-through; acute ischemia cannot be confirmed." :
    a.lesion !== "confirmed"
      ? (matched && paired ? `${clusters} ${clusters === 1 ? "focus" : "foci"} in ${place};` : `Focus in ${area}. Restriction not yet confirmed.`) :
    stage === "undetermined" || stage === "indeterminate_signal" ? `Lesion in ${area}. Signal correlation incomplete.` :
    `${clusters} ${clusters === 1 ? "focus" : "foci"} in ${place}; ${signals}.`;
  const flair = !hasFlair ? "" : a.flair === "unknown" ? flairDetail : stage === "early_hyperacute" ? "DWI–FLAIR mismatch present; correlate with exact onset." : stage === "acute" ? "FLAIR signal high. No DWI–FLAIR mismatch." : `FLAIR signal ${a.flair}.`;
  const hemorrhage = a.hemorrhage === "unknown" ? swiAvailable ? "Hemorrhage not assessed on available susceptibility images." : "SWI/GRE not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded." : a.hemorrhage === "none" ? swiAvailable ? "No hemorrhage identified on susceptibility imaging." : "No hemorrhage recorded, but SWI/GRE is unavailable; exclusion is limited." : a.hemorrhage === "unclassified" ? "Hemorrhage present; type not recorded." : a.hemorrhage === "primary_ich" ? "Primary intracranial hemorrhage present." : a.hemorrhage === "transformation_ungraded" ? "Hemorrhagic transformation present; ECASS grade not recorded." : `Hemorrhagic transformation, ECASS ${a.hemorrhage}.`;
  const shiftValue = a.midlineShiftMm.trim();
  const shift = !shiftValue || !Number.isFinite(Number(shiftValue)) ? "" : ` Midline shift ${shiftValue} mm.`;
  // An unreviewed item is omitted. Never state a negative that nobody observed.
  const mass = a.massEffect === "unknown" ? "" : a.massEffect === "none" ? "No mass effect identified." : `Mass effect present.${shift}`;
  const vessels = a.vessels === "unknown" ? mraAvailable ? "Vessels not assessed on available angiography." : "Intracranial MR angiography was not included in this examination." : a.vessels === "no_lvo" ? mraAvailable ? "No large vessel occlusion identified." : "No large vessel occlusion recorded, but angiography is unavailable." : `Large vessel occlusion${!mraAvailable ? " (reported finding, angiography unavailable)" : ""}${a.occludedVessel.trim() ? `: ${a.occludedVessel.trim()}` : " (vessel not specified)"}.`;
  const diagnosis = measured && volume === 0 && a.lesion === "unconfirmed" ? "No segmented core. Ischemia cannot be excluded on this basis alone." :
    a.lesion === "absent" ? hasDwi && hasAdc ? "No acute restricted diffusion identified on clinician review." : "Acute restricted diffusion cannot be excluded without DWI/ADC." :
    a.lesion === "unconfirmed" && hasDwi && hasAdc && measured && volume > 0
      ? (inferredStage === "early_hyperacute"
        ? `Early hyperacute ischemic infarct in ${place}, ${volumeText}${score == null ? "" : `, DWI-ASPECTS ${score}/10`}.`
        : inferredStage === "acute"
          ? `Acute ischemic infarct in ${place}, ${volumeText}${score == null ? "" : `, DWI-ASPECTS ${score}/10`}.`
          : inferredStage === "restricted"
            ? `Ischemic lesion in ${place}, ${volumeText}${score == null ? "" : `, DWI-ASPECTS ${score}/10`}.`
            : `Suspected ischemic lesion, ${area}.`) :
    a.lesion !== "confirmed" || !hasAdc || stage === "undetermined" || stage === "indeterminate_signal" ? `Suspected ischemic lesion in ${place}; acute infarction remains unconfirmed.` :
    stage === "subacute" ? `Subacute ischemic lesion in ${place}.` :
    stage === "chronic" ? `Chronic infarct in ${place}.` :
    stage === "restricted" ? `Ischemic lesion with restricted diffusion in ${place}, ${volumeText}.` :
    `${stage === "early_hyperacute" ? "Early hyperacute" : "Acute"} ischemic infarct in ${place}, ${volumeText}${score == null ? "" : `, DWI-ASPECTS ${score}/10`}.`;
  const showHemorrhage = swiAvailable || a.hemorrhage !== "unknown";
  const showVessels = mraAvailable || a.vessels !== "unknown";
  const hemorrhageSummary = a.hemorrhage === "unknown" || (a.hemorrhage === "none" && !swiAvailable)
    ? "Hemorrhage not excluded." : a.hemorrhage === "none" ? "No hemorrhage seen."
    : a.hemorrhage === "primary_ich" ? "Intracranial hemorrhage."
    : a.hemorrhage === "unclassified" ? "Hemorrhage present." : "Hemorrhagic transformation.";
  const vesselSummary = a.vessels === "lvo"
    ? `Reported large vessel occlusion, ${a.occludedVessel.trim() || "vessel not specified"}.`
    : a.vessels === "unknown" || !mraAvailable ? "Vessel status unknown." : "No large vessel occlusion seen.";
  const recommendations = [
    "Correlate with NIHSS and exact symptom onset before acute stroke treatment decisions.",
    !hasDwi ? "Obtain DWI to assess acute restricted diffusion." : "",
    !hasAdc ? "Obtain ADC or clinical correlation to exclude T2 shine-through." : "",
    score != null && (score < 6 || volume > 70) ? "Large core profile; seek specialist multidisciplinary assessment." : "",
    stage === "early_hyperacute" || a.vessels === "lvo" ? "Urgent stroke team review for reperfusion eligibility; imaging alone does not establish treatment eligibility." : "",
  ].filter(Boolean);
  const quality = study.qcStatus || study.studyMetadata?.image_quality;
  return {
    Technique: `• Sequences: ${sequences.join(", ")}.${notPerformed.length ? ` Not performed: ${notPerformed.join(", ")}.` : ""}${quality ? ` Image quality: ${quality}.` : ""}`,
    Findings: [
      ...(measured && volume > 0 && a.lesion !== "absent" ? [`• Lesion: ${clusters} ${clusters === 1 ? "focus" : "foci"} in ${place}.`] : []),
      `• Diffusion: ${diffusion}${diffusionDetail}`,
      ...(flair ? [`• FLAIR: ${flair}`] : []),
      ...(measured && a.lesion !== "absent" ? [`• Core & score: Volume ${volumeText}.${scoreText}`] : []),
      ...(showHemorrhage ? [`• Hemorrhage: ${hemorrhage}`] : []),
      ...(mass ? [`• Mass effect: ${mass}`] : []),
      ...(showVessels ? [`• Vessels: ${vessels}`] : []),
      ...(a.additionalFindings.trim() ? [`• Other findings: ${a.additionalFindings.trim()}.`] : []),
    ].join("\n"),
    Impression: [
      `• ${diagnosis}`,
      ...(a.lesion === "confirmed" && stage !== "undetermined" && stage !== "indeterminate_signal" ? [`• ${stageText[stage]}.`] : []),
      ...(showHemorrhage ? [`• ${hemorrhageSummary}`] : []),
      ...(showVessels ? [`• ${vesselSummary}`] : []),
    ].join("\n"),
    Recommendation: recommendations.map((line) => `• ${line}`).join("\n"),
  };
}

export function buildPatientSummary(study: LiveStudy, a: DiagnosticAssessment, volume: number, hasVolume: boolean) {
  const hasDwi = !study.missingModalities.includes("dwi");
  const hasAdc = !study.missingModalities.includes("adc");
  const stage = diagnosticStage(a, hasAdc, !study.missingModalities.includes("flair"), hasDwi);
  const { en: place, vi: placeVi } = lesionLocation(study);
  const size = hasVolume && volume > 0 ? `${volume.toFixed(2)} mL` : "not available / chưa có số đo";
  const finding = a.lesion === "absent" ? hasDwi && hasAdc ? "No clear area of acute restricted diffusion was identified on clinician review. Symptoms still require direct medical assessment. / Bác sĩ chưa ghi nhận vùng hạn chế khuếch tán cấp tính rõ rệt. Triệu chứng vẫn cần được thăm khám trực tiếp." : "No lesion was recorded, but missing DWI/ADC prevents a reliable exclusion of acute stroke. / Chưa ghi nhận tổn thương, nhưng thiếu DWI/ADC nên không thể loại trừ đáng tin cậy nhồi máu cấp." : a.lesion !== "confirmed" || stage === "undetermined" || stage === "indeterminate_signal" ? "The images contain a possible lesion, but its nature or stage has not been confirmed. / Hình ảnh có vùng nghi tổn thương, nhưng tính chất hoặc giai đoạn chưa được xác nhận." : stage === "chronic" ? `An old stroke lesion is seen in ${place}. / Ghi nhận tổn thương nhồi máu não cũ tại ${placeVi}.` : stage === "subacute" ? `A subacute stroke lesion is seen in ${place}. / Ghi nhận tổn thương nhồi máu não bán cấp tại ${placeVi}.` : stage === "restricted" ? `A restricted-diffusion lesion is seen in ${place}; its timing is not established. / Ghi nhận tổn thương hạn chế khuếch tán tại ${placeVi}; chưa xác định thời gian.` : `An acute reduced-blood-flow lesion is seen in ${place}. / Ghi nhận vùng mô não thiếu máu cấp tại ${placeVi}.`;
  const bleeding = a.hemorrhage === "unknown" ? "Bleeding has not been fully assessed. / Chưa đánh giá đầy đủ tình trạng xuất huyết." : a.hemorrhage === "none" ? "No bleeding was recorded in this review; available imaging may limit exclusion. / Chưa ghi nhận xuất huyết; khả năng loại trừ phụ thuộc chuỗi xung hiện có." : "Bleeding was identified and needs urgent specialist review. / Ghi nhận xuất huyết; cần bác sĩ chuyên khoa đánh giá khẩn.";
  const angiographyAvailable = study.studyMetadata?.sequences_available?.some((sequence) => /MRA|CTA/i.test(sequence)) ?? false;
  const vessels = a.vessels === "unknown" ? "Brain vessel status has not been assessed. / Chưa đánh giá tình trạng mạch máu não." : a.vessels === "lvo" ? "A large brain vessel blockage was identified. / Ghi nhận tắc mạch máu não lớn." : angiographyAvailable ? "No large vessel blockage was recorded in this review. / Chưa ghi nhận tắc mạch máu não lớn trong lần đánh giá này." : "No large vessel blockage was recorded, but vessel imaging was unavailable. / Chưa ghi nhận tắc mạch máu lớn, nhưng thiếu ảnh mạch nên đánh giá còn hạn chế.";
  return `Patient summary / Tóm tắt cho người bệnh:\n• Main finding / Tình trạng chính: ${finding}\n• Stage and size / Giai đoạn và kích thước: ${stage === "early_hyperacute" ? "Early hyperacute pattern / Hình thái tối cấp sớm" : stage === "acute" ? "Acute pattern / Hình thái cấp" : stage === "subacute" ? "Subacute pattern / Hình thái bán cấp" : stage === "chronic" ? "Chronic pattern / Hình thái mạn tính" : "Stage undetermined / Chưa xác định giai đoạn"}; ${a.lesion === "absent" ? "not applicable / không áp dụng" : size}.\n• Bleeding / Xuất huyết: ${bleeding}\n• Vessels / Mạch máu: ${vessels}\n• Next step / Bước tiếp theo: Review these results promptly with a Neurologist or Stroke Specialist and provide the exact time symptoms began. / Trao đổi sớm kết quả với bác sĩ Thần kinh hoặc chuyên gia Đột quỵ và cung cấp chính xác thời điểm khởi phát triệu chứng.`;
}