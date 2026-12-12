import { useCallback, useEffect, useState } from "react";
import { listSignedStudies, listStudies } from "../services/workspaceApi";
import type { CaseStatus, CaseWorkflow, StrokeCase } from "../types/strokeCase";

export type ApiStudyRecord = {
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
  report_version?: number | string | null;
  signer?: string | null;
  treatment?: string | null;
  clinical_note_draft?: { note?: string | null } | string | null;
  suggested_note?: string | null;
  scanner?: string | null;
  qc_status?: string | null;
};

export type LiveStudy = StrokeCase & {
  signed: string;
  signer: string;
  treatment?: string;
  measurementAvailable: boolean;
  seriesAvailable: boolean;
  hasSignedMask: boolean;
  slaAvailable: boolean;
  clinicalNoteDraft?: string;
  suggestedNote?: string;
  scanner?: string;
  qcStatus?: string;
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
  const status = caseStatus(record.priority ?? record.status);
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
    nihss: numberValue(record.nihss) ?? 0,
    clusters: numberValue(record.clusters) ?? 0,
    mrs: numberValue(record.mrs) ?? 0,
    strokeType: record.stroke_type || "Not recorded",
    pacsNote: record.pacs_note || "",
    missingInputs: record.missing_inputs || [],
    seriesDepth: numberValue(record.series_depth) ?? undefined,
    maskType: record.mask_type,
    inferredReady: record.measurement_available === true,
    signed: record.signed || "",
    signer: record.signer || "Unknown",
    treatment: record.treatment || undefined,
    clinicalNoteDraft:
      typeof record.clinical_note_draft === "string"
        ? record.clinical_note_draft
        : record.clinical_note_draft?.note || undefined,
    suggestedNote: record.suggested_note?.trim() || undefined,
    scanner: record.scanner || undefined,
    qcStatus: record.qc_status || undefined,
    measurementAvailable: record.measurement_available === true && volume !== null,
    seriesAvailable: Object.values(record.series_urls || {}).some(Boolean),
    hasSignedMask: record.has_signed_mask === true,
    slaAvailable: sla !== null,
  };
}

export function useStudies(signed = false, enabled = true) {
  const [studies, setStudies] = useState<ApiStudyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!enabled) {
      setStudies([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const records = signed
        ? await listSignedStudies<ApiStudyRecord>()
        : await listStudies<ApiStudyRecord>();
      setStudies(records);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load studies from the API.");
    } finally {
      setLoading(false);
    }
  }, [signed, enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { studies, loading, error, reload };
}
