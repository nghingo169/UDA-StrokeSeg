import { useCallback, useEffect, useRef } from "react";
import type { DiagnosticAssessment } from "../features/radiologist/diagnosticReport";
type AssessmentDraft = { source: DiagnosticAssessment; value: DiagnosticAssessment };
import { invalidateStudySeriesCache } from "../services/niftiDataset";
import { useDashboardData } from "./useDashboardData";
import { getAccessToken, listSignedStudies, listStudies } from "../services/workspaceApi";
import { missingMriModalities, type MriModality } from "../services/mriModalities";
import type { CaseStatus, CaseWorkflow, StrokeCase } from "../types/strokeCase";

export type ApiStudyRecord = {
  originals_available?: boolean;
  id: string;
  patient?: string;
  age?: number | null;
  sex?: string | null;
  onset?: string | null;
  received?: string | null;
  sla?: number | string | null;
  status?: string | null;
  priority?: string | null;
  case_state?: string | null;
  confidence?: number | null;
  volume?: number | null;
  measurement_available?: boolean;
  side?: string | null;
  territory?: string | null;
  nihss?: number | null;
  clusters?: number | null;
  mrs?: number | null;
  stroke_type?: string | null;
  pacs_note?: string | null;
  missing_inputs?: string[];
  series?: string[];
  series_urls?: Record<string, string | null>;
  series_depth?: number | null;
  mask_type?: import("../types/mask.types").MaskType | null;
  has_signed_mask?: boolean;
  signed?: string | null;
  review_gaps?: Record<string,string>;
  feedback_count?: number | null;
  correction_reason?: string | null;
  report_version?: number | string | null;
  signed_mask_status?: "AVAILABLE" | "NO_MASK" | "LEGACY_MASK" | "LEGACY_NO_SNAPSHOT";
  clinical_note?: string | null;
  signer?: string | null;
  treatment?: string | null;
  clinical_note_draft?: { note?: string | null; assessment?: AssessmentDraft } | string | null;
  critical_alert_at?: string | null;
  critical_alert_message?: string | null;
  suggested_note?: string | null;
  inference_status?: string | null;
  inference_checkpoint?: string | null;
  inference_mode?: "primary" | "comparison" | null;
  inference_version_id?: string | null;
  inference_comparison?: { volume_ml: number; clusters: number } | null;
  scanner?: string | null;
  qc_status?: string | null;
  updated_at?: string | null;
  study_metadata?: { sequences_available?: string[]; image_quality?: string | null };
  findings?: {
    automated_measurements?: {
      mask_id: string;
      volume_ml: number;
      clusters: number;
      side: string;
      territory: string;
      status: string;
      signals?: Partial<Record<"dwi" | "adc" | "flair", { ratio?: number; pairs: number }>>;
      mismatch_review?: string;
    };
    ischemic_lesion?: { present?: boolean | null; signal_characteristics?: { dwi?: string; adc?: string; flair?: string }; dwi_flair_mismatch?: boolean | null; dwi_aspects_score?: number | null; aspects_affected_regions?: string[]; volume_ml?: number | null };
    hemorrhage?: { present?: boolean | null; type?: "none" | "primary_ich" | "hemorrhagic_transformation" | null; ecass_grade?: "none" | "HI1" | "HI2" | "PH1" | "PH2" | null };
    mass_effect?: { present?: boolean | null; midline_shift_mm?: number | null };
    vascular_status?: { lvo_detected?: boolean | null; occluded_vessel?: string | { en?: string; vi?: string } | null };
    incidental_or_chronic_findings?: { en?: string[]; vi?: string[] };
  };
  clinical_alerts?: { severity?: string; code?: string; message?: string }[];
  initial_suggested_text?: string | null;
  implicit_evaluation?: { text_classification?: string | null; mask_dice_score?: number | null; mask_volume_delta_ml?: number | null };
};

export type LiveStudy = StrokeCase & {
  signed: string;
  signer: string;
  treatment?: string;
  measurementAvailable: boolean;
  nihssAvailable: boolean;
  mrsAvailable: boolean;
  seriesAvailable: boolean;
  missingModalities: MriModality[];
  hasSignedMask: boolean;
  reviewGaps?: Record<string,string>;
  feedbackCount?: number | null;
  correctionReason?: string;
  reportVersion?: number;
  signedMaskStatus?: ApiStudyRecord["signed_mask_status"];
  clinicalNote?: string;
  slaAvailable: boolean;
  clinicalNoteDraft?: string;
  assessmentDraft?: AssessmentDraft;
  criticalAlertAt?: string;
  suggestedNote?: string;
  inferenceNote?: string;
  inferenceStatus?: string;
  inferenceMode?: ApiStudyRecord["inference_mode"];
  inferenceCheckpoint?: string;
  inferenceComparison?: ApiStudyRecord["inference_comparison"];
  scanner?: string;
  qcStatus?: string;
  criticalFlags: string[];
  aspectsScore?: number;
  findings?: ApiStudyRecord["findings"];
  studyMetadata?: ApiStudyRecord["study_metadata"];
  updatedAt?: string;
  implicitEvaluation?: ApiStudyRecord["implicit_evaluation"];
};

function numberValue(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function caseStatus(value: string | null | undefined): CaseStatus {
  if (value === "Critical" || value === "Priority" || value === "Routine") return value;
  return "Unknown";
}

function caseWorkflow(value: string | null | undefined): CaseWorkflow {
  switch (value?.toLowerCase().replace(/[\s_-]/g, "")) {
    case "received":
      return "Received";
    case "awaitingreview":
      return "Awaiting review";
    case "draftsaved":
      return "Draft saved";
    case "signedoff":
      return "Signed off";
    case "processing":
    case "inprogress":
    default:
      return "Processing";
  }
}

export function mapLiveStudy(record: ApiStudyRecord): LiveStudy {
  const volume = numberValue(record.volume);
  const age = numberValue(record.age);
  const sla = numberValue(record.sla);
  const nihss = numberValue(record.nihss);
  const mrs = numberValue(record.mrs);
  const status = caseStatus(record.priority ?? record.status);
  const missingModalities = missingMriModalities(record.series_urls);
  const vessel = record.findings?.vascular_status?.occluded_vessel;
  const vesselName = typeof vessel === "string" ? vessel : vessel?.en;
  const flags = [
    record.critical_alert_message,
    record.findings?.ischemic_lesion?.dwi_flair_mismatch === true && "DWI–FLAIR mismatch",
    record.findings?.vascular_status?.lvo_detected === true && `Large vessel occlusion${vesselName ? ` - ${vesselName}` : ""}`,
    record.findings?.hemorrhage?.present === true && "Hemorrhage present",
    (record.findings?.mass_effect?.midline_shift_mm ?? 0) >= 5 && `Midline shift ${record.findings?.mass_effect?.midline_shift_mm} mm`,
  ].filter((value): value is string => typeof value === "string");
  return {
    id: record.id,
    patient: record.patient || "Patient not specified",
    age,
    sex: record.sex === "Male" || record.sex === "Female" ? record.sex : "Unknown",
    onset: record.onset || "Unknown",
    received: record.received || "—",
    sla: sla ?? 0,
    status,
    workflow: caseWorkflow(record.case_state),
    volume: volume ?? 0,
    confidence: numberValue(record.confidence) ?? 0,
    side: record.side || "Undetermined",
    territory: record.territory || "-",
    nihss: nihss ?? 0,
    nihssAvailable: nihss !== null,
    clusters: numberValue(record.clusters) ?? 0,
    mrs: mrs ?? 0,
    mrsAvailable: mrs !== null,
    strokeType: record.stroke_type || "Not recorded",
    pacsNote: record.pacs_note || "",
    missingInputs: record.missing_inputs || [],
    seriesDepth: numberValue(record.series_depth) ?? undefined,
    maskType: record.mask_type,
    inferredReady: record.measurement_available === true,
    signed: record.signed || "",
    signer: record.signer || "Unknown",
    treatment: record.treatment || undefined,
    criticalAlertAt: record.critical_alert_at ?? undefined,
    assessmentDraft: typeof record.clinical_note_draft === "object" ? record.clinical_note_draft?.assessment : undefined,
    clinicalNoteDraft:
      typeof record.clinical_note_draft === "string"
        ? record.clinical_note_draft
        : record.clinical_note_draft?.note || undefined,
    suggestedNote: record.initial_suggested_text?.trim() || record.suggested_note?.trim() || undefined,
    inferenceNote: record.inference_mode === "primary" && record.inference_status === "COMPLETED"
      && (record.mask_type === "AI_DRAFT" || record.mask_type === "HUMAN_REVISION")
      && !record.signed && record.report_version == null
      && !record.clinical_note_draft && !record.clinical_note?.trim()
      ? record.suggested_note?.trim() || undefined : undefined,
    inferenceStatus: record.inference_status ?? undefined,
    inferenceMode: record.inference_mode,
    inferenceCheckpoint: record.inference_checkpoint ?? undefined,
    inferenceComparison: record.inference_comparison,
    scanner: record.scanner || undefined,
    qcStatus: record.qc_status || undefined,
    criticalFlags: flags,
    aspectsScore: record.findings?.ischemic_lesion?.dwi_aspects_score ?? undefined,
    findings: record.findings,
    studyMetadata: { ...record.study_metadata, sequences_available: record.study_metadata?.sequences_available ?? record.series },
    implicitEvaluation: record.implicit_evaluation,
    measurementAvailable: record.measurement_available === true && volume !== null,
    seriesAvailable: missingModalities.length === 0,
    missingModalities,
    hasSignedMask: record.has_signed_mask === true,
    reviewGaps: record.review_gaps,
    feedbackCount: record.feedback_count,
    correctionReason: record.correction_reason || undefined,
    reportVersion: numberValue(record.report_version) ?? undefined,
    signedMaskStatus: record.signed_mask_status,
    clinicalNote: record.clinical_note || undefined,
    updatedAt: record.updated_at ?? undefined,
    slaAvailable: sla !== null,
  };
}

const noStudies: ApiStudyRecord[] = [];

function emptyStudies(studies: ApiStudyRecord[]) {
  return studies.length === 0;
}

export function inferencePending(status?: string | null) {
  return status === "QUEUED" || status === "RUNNING";
}

function hasPendingInference(studies: ApiStudyRecord[]) {
  return studies.some((study) => inferencePending(study.inference_status));
}

export function useStudies(signed = false, enabled = true, watchInference = false) {
  const revisions = useRef(new Map<string, string>());
  const load = useCallback(
    async () => {
      if (signed) return listSignedStudies<ApiStudyRecord>();
      const records = await listStudies<ApiStudyRecord>();
      const changed = records.filter((study) => {
        if (study.inference_status !== "COMPLETED" || study.inference_mode !== "primary") {
          revisions.current.delete(study.id);
          return false;
        }
        const version = JSON.stringify([study.updated_at, study.inference_version_id, study.mask_type, study.volume]);
        if (revisions.current.get(study.id) === version) return false;
        revisions.current.set(study.id, version);
        return true;
      });
      changed.forEach((study) => invalidateStudySeriesCache(study.id));
      return records;
    },
    [signed],
  );
  const { state, reload } = useDashboardData(load, emptyStudies, enabled, watchInference ? hasPendingInference : undefined);
  const studies = enabled && "data" in state ? state.data : noStudies;
  const pending = watchInference && !signed
    ? JSON.stringify(studies.filter(s => inferencePending(s.inference_status)).map(s => s.id).slice(0, 100).sort())
    : "[]";
  const refresh = useRef(reload);
  useEffect(() => { refresh.current = reload; }, [reload]);
  useEffect(() => {
    const token = getAccessToken();
    if (!token || pending === "[]" || typeof WebSocket === "undefined") return;
    let socket: WebSocket;
    try {
      const url = new URL(import.meta.env.VITE_WS_BASE_URL || import.meta.env.VITE_API_BASE_URL || window.location.origin, window.location.origin);
      url.protocol = ["https:", "wss:"].includes(url.protocol) ? "wss:" : "ws:";
      url.pathname = url.pathname.replace(/\/$/, "") + "/api/v1/studies/inference/ws";
      socket = new WebSocket(url);
    } catch {
      return; // Pending lists still poll when the proxy does not support upgrades.
    }
    socket.onopen = () => socket.send(JSON.stringify({ token, pending: JSON.parse(pending) }));
    socket.onmessage = ({ data }) => {
      const event = JSON.parse(data).event;
      if (event === "InferenceCompleted" || event === "InferenceFailed") refresh.current();
    };
    return () => {
      socket.onopen = socket.onmessage = null;
      socket.close();
    };
  }, [pending]);
  return {
    studies,
    loading: enabled && state.status === "loading",
    error: enabled && state.status === "error" ? state.message : "",
    reload,
  };
}
