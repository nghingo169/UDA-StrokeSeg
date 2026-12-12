/** Thin client for the UDA-StrokeSeg API. */

import type { Role } from "../types/workspace";
import type { MaskApproval, MaskType } from "../types/mask.types";

let accessToken: string | null = null;
let authSessionVersion = 0;
const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export function getAccessToken() {
  return accessToken;
}

export function getAuthSessionVersion() {
  return authSessionVersion;
}

export function logoutApi() {
  accessToken = null;
  authSessionVersion++;
}

export async function loginApi(username: string, password: string, role?: Role) {
  const data = await request<{ access_token: string; role: Role }>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ username, password, role }),
    },
    false,
  );
  accessToken = data.access_token;
  authSessionVersion++;
  return data;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  auth = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (auth && accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}/api/v1${normalizedPath}`, { ...init, headers });
  if (!response.ok) {
    const detail = await response.text();
    let message = detail || `API ${response.status}`;
    try {
      const parsed = JSON.parse(detail) as { detail?: unknown };
      if (typeof parsed.detail === "string") message = parsed.detail;
    } catch {
      /* keep raw body */
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

export async function pingApi(): Promise<boolean> {
  try {
    const health = await request<{ status: string }>("/operations/health", {}, false);
    return health?.status === "ok";
  } catch {
    return false;
  }
}

export type WorkspaceNotification = { id: string; title: string; body: string; read: boolean };

export function listNotifications() {
  return request<WorkspaceNotification[]>("/notifications");
}

export async function saveClinicalNote(studyId: string, note: string, source: string) {
  if (!accessToken) throw new Error("Sign in to save the note.");
  return request(`/studies/${encodeURIComponent(studyId)}/notes`, {
    method: "PUT",
    body: JSON.stringify({ note, source }),
  });
}

export async function getSignedMask(studyId: string) {
  return request<{
    mask: {
      gzip_base64: string;
      dimensions: [number, number, number];
      voxel_spacing_mm: [number, number, number];
    } | null;
  }>(`/series/${encodeURIComponent(studyId)}/signed-mask`);
}

export async function getLatestMaskRevision(studyId: string, consultationId?: string) {
  if (!accessToken) throw new Error("Sign in to load the current mask revision.");
  return request<{
    revision: {
      mask_id: string;
      mask_type: "HUMAN_REVISION";
      approval_status: MaskApproval;
      parent_mask_type: MaskType | null;
      version_no: number;
      revision_reason: string;
      tool: "Brush" | "Eraser" | "Thresh";
      gzip_base64: string;
      dimensions: [number, number, number];
      voxel_spacing_mm: [number, number, number];
    } | null;
  }>(`/masks/${encodeURIComponent(studyId)}/revisions/latest${consultationId ? `?consultation_id=${encodeURIComponent(consultationId)}` : ""}`, { cache: "no-store" });
}

async function encodeMask(mask: Uint8Array) {
  const stream = new Blob([new Uint8Array(mask)]).stream().pipeThrough(new CompressionStream("gzip"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < compressed.length; offset += 0x8000) {
    binary += String.fromCharCode(...compressed.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

export async function saveMaskRevision(payload: {
  studyId: string;
  expectedParentMaskId: string;
  createWorkingCopy: boolean;
  tool: "Brush" | "Eraser" | "Thresh";
  revisionReason: string;
  mask: Uint8Array;
  dimensions: [number, number, number];
  voxelSpacingMm: [number, number, number];
}) {
  if (!accessToken) throw new Error("Sign in to save the mask revision.");
  return request<{
    study_id: string;
    mask_id: string;
    parent_mask_id: string;
    parent_mask_type: MaskType;
    mask_type: "HUMAN_REVISION";
    approval_status: "DRAFT";
    version: string;
    version_no: number;
    volume_ml: number;
    revision_reason: string;
    tool: "Brush" | "Eraser" | "Thresh";
    dimensions: [number, number, number];
    voxel_spacing_mm: [number, number, number];
  }>(`/masks/${encodeURIComponent(payload.studyId)}/revisions`, {
    method: "POST",
    body: JSON.stringify({
      expected_parent_mask_id: payload.expectedParentMaskId,
      create_working_copy: payload.createWorkingCopy,
      tool: payload.tool,
      revision_reason: payload.revisionReason,
      gzip_base64: await encodeMask(payload.mask),
      dimensions: payload.dimensions,
      voxel_spacing_mm: payload.voxelSpacingMm,
    }),
  });
}

export async function signOffStudy(payload: {
  studyId: string;
  initialSuggestedText: string;
  finalClinicalNote: string;
  masks?: {
    initialMask: Uint8Array;
    finalMask: Uint8Array;
    baselineMaskId: string;
    sourceMaskId: string;
    dimensions: [number, number, number];
    voxelSpacingMm: [number, number, number];
  };
  replaceDictationUsed: boolean;
  password: string;
}) {
  if (!accessToken) throw new Error("Sign in to release the report.");
  const { masks } = payload;
  const encoded = masks && await Promise.all([encodeMask(masks.initialMask), encodeMask(masks.finalMask)]);
  return request<{
    signer?: string;
    report_version?: string;
    implicit_evaluation?: {
      mask_comparison_baseline: MaskType | "REVIEW_START" | null;
      mask_dice_score: number | null;
      mask_volume_delta_ml: number | null;
    };
  }>(`/sign-offs/${encodeURIComponent(payload.studyId)}`, {
    method: "POST",
    body: JSON.stringify({
      password: payload.password,
      initial_suggested_text: payload.initialSuggestedText,
      final_clinical_note: payload.finalClinicalNote,
      initial_mask_base64: encoded?.[0],
      final_mask_base64: encoded?.[1],
      mask_baseline_id: masks?.baselineMaskId,
      mask_source_id: masks?.sourceMaskId,
      mask_encoding: encoded ? "gzip" : undefined,
      mask_dimensions: masks?.dimensions,
      mask_voxel_spacing_mm: masks?.voxelSpacingMm,
      replace_dictation_used: payload.replaceDictationUsed,
      attest: true,
    }),
  });
}

export async function savePhysicianFeedback(
  studyId: string,
  note: string,
  treatment?: string,
  clinicalUtility?: number,
) {
  if (!accessToken) throw new Error("Sign in to save clinical feedback.");
  return request(`/feedback/${studyId}/clinical`, {
    method: "POST",
    body: JSON.stringify({ note, treatment, clinical_utility: clinicalUtility }),
  });
}

export async function suspendInference(reason: string, resume = false) {
  if (!accessToken) throw new Error("Sign in to access operations controls.");
  return request("/operations/suspension", {
    method: "POST",
    body: JSON.stringify({ reason, resume }),
  });
}

export async function reassignFallback(studyId: string, assignee: string) {
  if (!accessToken) throw new Error("Sign in to reassign studies.");
  return request("/governance/reassign", {
    method: "POST",
    body: JSON.stringify({ study_id: studyId, assignee }),
  });
}

export async function fetchOversight<T = unknown>(params?: {
  time_range?: string;
  progress?: string;
  doctor?: string;
}): Promise<T> {
  if (!accessToken) throw new Error("Sign in to access the governance dashboard.");
  const query = new URLSearchParams(params as Record<string, string>).toString();
  return request<T>(`/governance/overview${query ? `?${query}` : ""}`);
}

export async function fetchOperationsDashboard<T = unknown>(): Promise<T> {
  if (!accessToken) throw new Error("Sign in to access the operations dashboard.");
  return request<T>("/operations/dashboard");
}

export async function listStudies<T = unknown>() {
  return request<T[]>("/studies", { method: "GET" });
}

export async function listSignedStudies<T = unknown>() {
  return request<T[]>("/studies/signed", { method: "GET" });
}

export async function listConsultation<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load consultation sessions.");
  return request<T[]>("consultation");
}

export async function getConsultation<T = unknown>(consultationId: string) {
  if (!accessToken) throw new Error("Sign in to load the consultation.");
  return request<T>(`consultation/${consultationId}`);
}

export async function createConsultation(payload: {
  study_id: string;
  trigger_reason: string;
}) {
  if (!accessToken) throw new Error("Sign in to create a consultation.");
  return request("consultation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listDirectoryUsers<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load the hospital directory.");
  return request<T[]>("/users");
}

export async function listAuditRecords<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load audit records.");
  return request<T[]>("/audit");
}

export async function listQuarantineRecords<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load quarantine records.");
  return request<T[]>("/quarantine");
}

export async function listModels<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load the model registry.");
  return request<T[]>("/model-registry");
}

export async function fetchCurrentUser<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load the current user.");
  return request<T>("/auth/me");
}

export async function assignConsultation(
  consultationId: string,
  payload: { chairman_user_id: string; participant_user_ids: string[] },
) {
  if (!accessToken) throw new Error("Sign in to assign consultation clinicians.");
  return request(`consultation/${consultationId}/assign`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function inviteConsultationMember(consultationId: string, userId: string) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/invite`, {
    method: "POST",
    body: JSON.stringify({ user_id: userId }),
  });
}

export async function postConsultationNote(consultationId: string, text: string) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/discussion`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function enterConsultationLobby(consultationId: string) {
  if (!accessToken) throw new Error("Sign in to enter the consultation lobby.");
  return request(`consultation/${consultationId}/lobby`, { method: "POST" });
}

export async function startConsultation(consultationId: string) {
  if (!accessToken) return null;
  return request<{ session: unknown; zoom: unknown }>(
    `consultation/${consultationId}/start`,
    { method: "POST" },
  );
}

export async function joinConsultation(consultationId: string) {
  if (!accessToken) return null;
  return request<{ session: unknown; zoom: unknown; waiting?: boolean }>(
    `consultation/${consultationId}/join`,
    { method: "POST" },
  );
}

export async function leaveConsultation(consultationId: string) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/leave`, { method: "POST" });
}

export async function endConsultation(consultationId: string) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/end`, { method: "POST" });
}

export async function saveConsultationAgreement(
  consultationId: string,
  agreement: string,
  note = "",
) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/agreement`, {
    method: "POST",
    body: JSON.stringify({ agreement, note }),
  });
}

export async function submitConsultationConclusion(
  consultationId: string,
  payload: {
    conclusion: string;
    agreement?: string;
    agreement_note?: string;
    step_up_password: string;
  },
) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/conclusion`, {
    method: "POST",
    body: JSON.stringify({
      conclusion: payload.conclusion,
      agreement: payload.agreement || "Agree",
      agreement_note: payload.agreement_note || "",
      step_up_password: payload.step_up_password,
    }),
  });
}

export async function finalizeConsultationConsensus(
  consultationId: string,
  payload: {
    notes: string;
    agreement: string;
    agreement_note?: string;
    step_up_password: string;
  },
) {
  if (!accessToken) return null;
  return request(`consultation/${consultationId}/consensus`, {
    method: "POST",
    body: JSON.stringify({
      notes: payload.notes,
      agreement: payload.agreement,
      agreement_note: payload.agreement_note || "",
      step_up_password: payload.step_up_password,
    }),
  });
}
