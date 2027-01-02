import type { LiveKitJoinPayload } from "../types/consultation.types";
/** Thin client for the UDA-StrokeSeg API. */

import type { Role } from "../types/workspace";
import type { DirectoryUser, SessionProfile } from "../types/account.types";
import type { ApiStudyRecord } from "../hooks/useStudies";
import type { Consultationession, OutlineOpinion } from "../types/consultation.types";
import type { DwiGrid, MaskApproval, MaskSnapshot, MaskType, SignedMaskMeasurements } from "../types/mask.types";

let accessToken: string | null = null;
let currentRole: Role | null = null;
let authSessionVersion = 0;
let resumedPage: string | null = null;
const sessionKey = "uda-workspace-session";
const activityKey = "uda-last-activity";
export function noteActivity() {
  try { sessionStorage.setItem(activityKey, String(Date.now())); } catch { /* private mode */ }
}
export function initialPage<T extends string>(pages: readonly T[]): T {
  return pages.find(page => page === resumedPage) ?? pages[0];
}
let navigation = Promise.resolve();
let navigationVersion = 0;
export function savePage(page: string) {
  const version = authSessionVersion;
  const sequence = ++navigationVersion;
  navigation = navigation.then(async () => {
    if (sequence !== navigationVersion) return;
    if (version !== authSessionVersion || !accessToken) return;
    await request("/auth/location", {method:"PUT", body: JSON.stringify({page}), keepalive:true});
  }).catch(() => console.warn("Could not save workspace location"));
}
export async function resumeWorkspace() {
  const version = authSessionVersion;
  try {
    const sid = sessionStorage.getItem(sessionKey);
    const last = Number(sessionStorage.getItem(activityKey));
    if (!sid || !last || Date.now() - last >= 15 * 60_000) return null;
    const data = await request<{access_token:string; role:Role; page:string|null; user?:SessionProfile}>("/auth/resume", {
      method:"POST", credentials:"include", headers:{"X-Workspace-Session":sid},
    },false);
    if (version !== authSessionVersion) return null;
    accessToken = data.access_token;
    currentRole = data.role;
    resumedPage = data.page;
    initialReads.clear();
    authSessionVersion++;
    if (data.user?.role === data.role) stageRead("/auth/me", Promise.resolve(data.user));
    return data.role;
  } catch {
    return null;
  }
}
const sessionRejectionListeners = new Set<() => void>();
const configuredApi = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
// Keep the browser session on the same site when Vite proxies the local API.
export const API_BASE_URL = typeof window !== "undefined" &&
  ["127.0.0.1", "localhost"].includes(window.location.hostname) &&
  /^http:\/\/(127\.0\.0\.1|localhost):8000$/.test(configuredApi) ? "" : configuredApi;

export function getAccessToken() {
  return accessToken;
}

export function getAuthSessionVersion() {
  return authSessionVersion;
}

export function subscribeToSessionRejection(listener: () => void) {
  sessionRejectionListeners.add(listener);
  return () => {
    sessionRejectionListeners.delete(listener);
  };
}

export function logoutApi() {
  if (accessToken) {
    void request<void>("/auth/logout", { method: "POST", keepalive: true, credentials:"include" })
      .catch(() => console.warn("Could not revoke the session on the server."));
  }
  clearSession();
}

function clearSession() {
  try { sessionStorage.removeItem(sessionKey); sessionStorage.removeItem(activityKey); } catch { /* private mode */ }
  resumedPage = null;
  accessToken = null;
  currentRole = null;
  initialReads.clear();
  opening = undefined;
  authSessionVersion++;
}

export async function loginApi(username: string, password: string, role?: Role) {
  const data = await request<{ access_token: string; role: Role; user?: SessionProfile }>(
    "/auth/login",
    {
      method: "POST",
      credentials: "include",
      headers: { "X-Workspace-Client": "browser" },
      body: JSON.stringify({ username, password, role }),
    },
    false,
  );
  accessToken = data.access_token;
  currentRole = data.role;
  resumedPage = null;
  noteActivity();
  initialReads.clear();
  opening = undefined;
  authSessionVersion++;
  return data;
}

export async function fetchSignedReport(id:string,version?:number|string|null){
 const path="/reports/"+encodeURIComponent(id)+"/pdf"+(version!=null?"?report_version="+encodeURIComponent(version):"");
 const pdf=await request<Blob>(path,{cache:"no-store"},true,"pdf");
 if(!pdf?.size) throw new Error("Signed PDF unavailable");
 if (await pdf.slice(0,5).text() !== "%PDF-") throw new Error("Invalid signed PDF");
 return pdf;
}

export async function downloadSignedReport(id:string,version?:number|string|null){
 const pdf=await fetchSignedReport(id,version);
 const href=URL.createObjectURL(pdf);
 const link=document.createElement("a");
 link.href=href;link.download=id+".pdf";link.click();
 setTimeout(()=>URL.revokeObjectURL(href),30000);
}

export class WorkspaceApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "WorkspaceApiError";
  }
}

// Only coalesce identical, concurrent reads. Never retain clinical responses
// after settlement, or share an abort signal across callers.
const reads = new Map<string, Promise<unknown>>();
const sharedReads = new Set([
  "/notifications", "/auth/me", "/operations/health", "/studies", "/studies/signed",
  "/consultation?summary=true", "/admin/overview", "/admin/events?", "/users", "/governance/overview?time_range=all",
]);

// Start first-screen reads while the role's JS chunk downloads. A prefetched
// response can be consumed once, within one second, in this session only.
const initialReads = new Map<string, Promise<unknown>>();
function stageRead(path: string, pending: Promise<unknown>) {
  initialReads.set(path, pending);
  const expire = () => {
    if (initialReads.get(path) === pending) initialReads.delete(path);
  };
  pending.then(() => window.setTimeout(expire, 1000), expire);
}

export function preloadWorkspace(role: Role, profileAvailable = false) {
  if (!accessToken || role !== currentRole) return;
  const page = resumedPage ?? "Home";
  const paths: string[] = [];
  if (!profileAvailable && !initialReads.has("/auth/me")) paths.push("/auth/me");
  if (role === "it") {
    paths.push("/admin/overview");
  } else if (role === "hod") {
    paths.push("/governance/overview?time_range=all", "/consultation?summary=true");
    if (page === "Department cases" || page === "Consultation") paths.push("/studies", "/studies/signed");
  } else {
    const queue = role === "radiologist" || ["Home", "Patient worklist", "Consultation"].includes(page);
    if (page === "Home" || page === "Consultation" || (role === "physician" && page === "My schedule")) {
      paths.push("/consultation?summary=true");
    }
    if (queue) paths.push("/studies");
    if (queue || page === "Cases") paths.push("/studies/signed");
  }
  for (const path of paths) {
    if (!initialReads.has(path)) stageRead(path, request(path));
  }
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  auth = true,
  format: "json" | "pdf" = "json",
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const normalized = path.startsWith("/") ? path : "/" + path;
  // Workspace navigation only updates user_session.last_state. Invalidating
  // in-flight clinical reads here doubled traffic on every page transition.
  if (normalized === "/auth/location" && method === "PUT") {
    return performRequest<T>(path, init, auth, format);
  }
  if (method !== "GET") {
    initialReads.clear();
    reads.clear();
    try {
      return await performRequest<T>(path, init, auth, format);
    } finally {
      reads.clear();
    }
  }
  if (!sharedReads.has(normalized) || format !== "json" ||
      Object.keys(init).some(key => key !== "method" && !(key === "signal" && !init.signal))) {
    return performRequest<T>(path, init, auth, format);
  }
  const prefetched = auth && initialReads.get(normalized);
  if (prefetched) {
    initialReads.delete(normalized);
    return prefetched as Promise<T>;
  }
  const key = JSON.stringify([authSessionVersion, auth, normalized]);
  const existing = reads.get(key);
  if (existing) return existing as Promise<T>;
  const pending = performRequest<T>(path, init, auth, format);
  reads.set(key, pending);
  try {
    return await pending;
  } finally {
    if (reads.get(key) === pending) reads.delete(key);
  }
}

async function performRequest<T>(
  path: string,
  init: RequestInit = {},
  auth = true,
  format:"json"|"pdf"="json",
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = auth ? accessToken : null;
  const sessionVersion = authSessionVersion;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}/api/v1${normalizedPath}`, { ...init, headers });
  if (path === "/auth/login" && response.ok) {
    const sid = response.headers.get("X-Workspace-Session");
    try {
      if (sid) sessionStorage.setItem(sessionKey, sid);
      else sessionStorage.removeItem(sessionKey);
    } catch { /* Session remains memory-only when browser storage is disabled. */ }
  }
  if (response.status === 401 && token && sessionVersion === authSessionVersion) {
    clearSession();
    sessionRejectionListeners.forEach((listener) => listener());
  }
  if (!response.ok) {
    const detail = await response.text();
    let message = detail || `API ${response.status}`;
    try {
      const parsed = JSON.parse(detail) as { detail?: unknown };
      if (typeof parsed.detail === "string") message = parsed.detail;
      else if (Array.isArray(parsed.detail)) message = parsed.detail.slice(0,3).map(issue=>[issue.loc?.slice(1).join(" "),issue.msg].filter(Boolean).join(" – ")).join(". ");
    } catch {
      /* keep raw body */
    }
    throw new WorkspaceApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  if(format==="pdf"){
    if(!response.headers.get("content-type")?.startsWith("application/pdf")||sessionVersion!==authSessionVersion) throw new Error("Signed PDF unavailable");
    return await response.blob() as T;
  }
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

const draftWrites = new Map<string, Promise<void>>();
const draftPath = (key: string) => "/consultation/drafts/private?draft_id=" + encodeURIComponent(key);

export async function readPrivateDraft(key: string) {
  await draftWrites.get(key);
  return request<{ note: string }>(draftPath(key), { cache: "no-store" });
}

export function writePrivateDraft(key: string, note: string) {
  const version = authSessionVersion;
  const save = () => {
    if (version !== authSessionVersion) throw new Error("Session changed");
    return request<void>(draftPath(key), { method: "PUT", body: JSON.stringify({ note }) });
  };
  const pending = (draftWrites.get(key) ?? Promise.resolve()).then(save, save);
  draftWrites.set(key, pending);
  const done = () => { if (draftWrites.get(key) === pending) draftWrites.delete(key); };
  pending.then(done, done);
  return pending;
}

export async function saveClinicalNote(studyId: string, note: string, source: string, assessment?: object) {
  if (!accessToken) throw new Error("Sign in to save the note.");
  return request(`/studies/${encodeURIComponent(studyId)}/notes`, {
    method: "PUT",
    body: JSON.stringify({ note, source, assessment }),
  });
}

export async function getSignedMask(studyId: string, reportVersion?: number) {
  return request<{
    mask: (MaskSnapshot & {
      report_version: number;
      measurements: SignedMaskMeasurements | null;
    }) | null;
  }>(`/series/${encodeURIComponent(studyId)}/signed-mask${reportVersion ? `?report_version=${reportVersion}` : ""}`,
    { cache: "no-store" });
}

export async function getLatestMaskRevision(studyId: string, consultationId?: string) {
  if (!accessToken) throw new Error("Sign in to load the current mask revision.");
  return request<{
    revision: (MaskSnapshot & {
      mask_id: string;
      mask_type: "HUMAN_REVISION";
      approval_status: MaskApproval;
      parent_mask_type: MaskType | null;
      version_no: number;
      revision_reason: string;
      tool: "Brush" | "Eraser" | "Thresh";
    }) | null;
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

export type MaskFindingsReview = Partial<Record<
  "ischemic_lesion" | "hemorrhage" | "mass_effect" | "vascular_status",
  Record<string, unknown>
>>;

export async function saveMaskRevision(payload: {
  studyId: string;
  expectedParentMaskId: string;
  expectedParentVersionNo: number;
  createWorkingCopy: boolean;
  tool: "Brush" | "Eraser" | "Thresh";
  revisionReason: string;
  mask: Uint8Array;
  dimensions: [number, number, number];
  voxelSpacingMm: [number, number, number];
  dwiGrid: DwiGrid;
  reviewedFindings?: MaskFindingsReview;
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
    clusters: number;
    revision_reason: string;
    tool: "Brush" | "Eraser" | "Thresh";
    dimensions: [number, number, number];
    voxel_spacing_mm: [number, number, number];
    findings?: ApiStudyRecord["findings"];
    clinical_alerts?: ApiStudyRecord["clinical_alerts"];
  }>(`/masks/${encodeURIComponent(payload.studyId)}/revisions`, {
    method: "POST",
    body: JSON.stringify({
      expected_parent_mask_id: payload.expectedParentMaskId,
      expected_parent_version_no: payload.expectedParentVersionNo,
      create_working_copy: payload.createWorkingCopy,
      tool: payload.tool,
      revision_reason: payload.revisionReason,
      gzip_base64: await encodeMask(payload.mask),
      dimensions: payload.dimensions,
      voxel_spacing_mm: payload.voxelSpacingMm,
      dwi_grid: payload.dwiGrid,
      reviewed_findings: payload.reviewedFindings,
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
    sourceVersionNo: number;
    dimensions: [number, number, number];
    voxelSpacingMm: [number, number, number];
    dwiGrid: DwiGrid;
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
    signed_mask_measurements?: SignedMaskMeasurements | null;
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
      mask_source_version_no: masks?.sourceVersionNo,
      mask_encoding: encoded ? "gzip" : undefined,
      mask_dimensions: masks?.dimensions,
      mask_voxel_spacing_mm: masks?.voxelSpacingMm,
      dwi_grid: masks?.dwiGrid,
      replace_dictation_used: payload.replaceDictationUsed,
      attest: true,
    }),
  });
}

export function recordTreatment(studyId: string, treatment: string, note: string) {
  return request(`/feedback/${encodeURIComponent(studyId)}/treatment`, {
    method: "POST", body: JSON.stringify({ treatment, note }),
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

export async function reassignFallback(studyId: string, assignee: string, reason?: string) {
  if (!accessToken) throw new Error("Sign in to reassign studies.");
  return request("/governance/reassign", {
    method: "POST",
    body: JSON.stringify({ study_id: studyId, assignee, reason }),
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
  if (currentRole && !["radiologist", "physician", "hod", "it"].includes(currentRole)) {
    return [] as T[];
  }
  return request<T[]>("/studies", { method: "GET" });
}

export function getStudyDetails<T>(studyId: string, consultationId?: string) {
  const query = consultationId ? `?consultation_id=${encodeURIComponent(consultationId)}` : "";
  return request<T>(`/studies/${encodeURIComponent(studyId)}${query}`, { cache: "no-store" });
}

export async function listSignedStudies<T = unknown>() {
  if (currentRole && !["radiologist", "physician", "hod"].includes(currentRole)) {
    return [] as T[];
  }
  return request<T[]>("/studies/signed", { method: "GET" });
}

export async function listConsultation<T = unknown>() {
  if (!accessToken) throw new Error("Sign in to load consultation sessions.");
  return request<T[]>("consultation?summary=true");
}

// Bridge only the navigation that started this read. Never reuse a result
// across auth sessions or for subsequent mask recovery / manual refreshes.
let opening: { id: string; version: number; result: Promise<Consultationession> } | undefined;

export function prepareRoom(id: string, lobby?: Consultationession) {
  if (!accessToken) return;
  const result = lobby?.id === id ? Promise.resolve(lobby)
    : getConsultation<Consultationession>(id, AbortSignal.timeout(20_000));
  const entry = opening = { id, version: authSessionVersion, result };
  const expire = () => { if (opening === entry) opening = undefined; };
  result.then(() => window.setTimeout(expire, 1000), expire);
}

export function openConsultation(id: string, signal: AbortSignal) {
  if (opening?.id === id && opening.version === authSessionVersion && accessToken) {
    const { result } = opening;
    opening = undefined;
    return result;
  }
  return getConsultation<Consultationession>(id, signal);
}

export async function getConsultation<T = unknown>(consultationId: string, signal?: AbortSignal) {
  if (!accessToken) throw new Error("Sign in to load the consultation.");
  return retryTransport(() => request<T>(`consultation/${encodeURIComponent(consultationId)}`, { signal }), signal);
}

export function panelEntry(id:string, body:{action:"external"|"opinion"|"secretary"|"withdraw"; choice?:OutlineOpinion; text?:string; target?:string; organization?:string}){
  return request<Consultationession>("consultation/"+encodeURIComponent(id)+"/panel",{method:"POST",body:JSON.stringify(body)})
}
export function invitationCandidates(id:string){
  return request<{signed:boolean; clinicians:Pick<DirectoryUser,"id"|"display_name"|"role">[]}>("consultation/"+encodeURIComponent(id)+"/candidates")
}
export async function createConsultation(payload: {
  issues:string; consultation_form:string; meeting_method:string; venue:string; scheduled_at:string; take_chair:boolean;
  study_id: string;
  trigger_reason: string;
}) {
  if (!accessToken) throw new Error("Sign in to create a consultation.");
  return request<Consultationession>("consultation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listDirectoryUsers() {
  if (!accessToken) throw new Error("Sign in to load the hospital directory.");
  return request<DirectoryUser[]>("/users");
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

export async function fetchCurrentUser(signal?: AbortSignal) {
  if (!accessToken) throw new Error("Sign in to load the current user.");
  const version = authSessionVersion;
  const profile = await request<SessionProfile>("/auth/me", { signal });
  if (version !== authSessionVersion) throw new Error("Session changed.");
  if (profile?.role === "radiologist" || profile?.role === "physician" || profile?.role === "hod" || profile?.role === "it") {
    currentRole = profile.role;
  }
  return profile;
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

export function respondToInvitation(id: string, decision: "accept" | "decline") {
  return request<Consultationession>("consultation/" + encodeURIComponent(id) + "/invitation-response", {
    method: "POST",
    body: JSON.stringify({ decision }),
  });
}

export function inviteConsultationMember(consultationId: string, userId: string) {
  return request<Consultationession>(`consultation/${encodeURIComponent(consultationId)}/invite`, {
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
  return request<Consultationession>(`consultation/${consultationId}/lobby`, { method: "POST" });
}

export async function startConsultation(consultationId: string, signal?: AbortSignal) {
  if (!accessToken) return null;
  return request<{ session: unknown; livekit: LiveKitJoinPayload | null }>(
    `consultation/${consultationId}/start`,
    { method: "POST", signal },
  );
}

// Only use for reads and the idempotent live-room admission endpoint.
// Never replay permission failures, invalid payloads, or a cancelled session.
export async function retryTransport<T>(send: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  const version = authSessionVersion;
  try {
    return await send();
  } catch (cause) {
    const transient = cause instanceof TypeError ||
      (cause instanceof Error && ["TimeoutError", "NetworkError"].includes(cause.name));
    if (!transient || signal?.aborted || version !== authSessionVersion) throw cause;
    await new Promise(resolve => setTimeout(resolve, 240));
    if (signal?.aborted || version !== authSessionVersion) throw cause;
    return send();
  }
}

export class JoinUnconfirmed extends Error {
  constructor() {
    super("Join not confirmed. Tap Join to reconnect.");
  }
}

export async function joinConsultation(consultationId: string, signal?: AbortSignal, memberId?: string) {
  if (!accessToken) return null;
  const version = authSessionVersion;
  const checkSession = () => {
    signal?.throwIfAborted();
    if (version !== authSessionVersion) throw new Error("Session changed.");
  };
  const admit = () => retryTransport(async () => {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.throwIfAborted();
    signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => controller.abort(new DOMException("Join timed out", "TimeoutError")), 7000);
    try {
      return await request<{ session: Consultationession; livekit: LiveKitJoinPayload | null; waiting?: boolean }>(
        `consultation/${encodeURIComponent(consultationId)}/join`,
        { method: "POST", signal: controller.signal },
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }, signal);
  try {
    const result = await admit();
    checkSession();
    if (result?.session?.id === consultationId) return result;
  } catch (cause) {
    checkSession();
    // A rejection is definitive. A lost response or gateway error is not.
    if (cause instanceof WorkspaceApiError && cause.status < 500 && cause.status !== 408) throw cause;
  }
  // The write may have succeeded even if the response body was lost.
  // Never infer admission from LIVE alone, cached lobby data, or another member.
  checkSession();
  if (memberId) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, 3500);
    try {
      const session = await request<Consultationession>(
        `consultation/${encodeURIComponent(consultationId)}`,
        { cache: "no-store", signal: controller.signal },
      );
      checkSession();
      if (session?.id === consultationId && session.status === "LIVE" && !session.invitation_status &&
          session.members.some(m => m.user_id === memberId && m.presence === "IN_ROOM")) {
        return { session, livekit: null, waiting: false };
      }
    } catch (cause) {
      checkSession();
      if (cause instanceof WorkspaceApiError && [401, 403, 404].includes(cause.status)) throw cause;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }
  throw new JoinUnconfirmed();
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
      agreement: payload.agreement ?? "",
      agreement_note: payload.agreement_note || "",
      step_up_password: payload.step_up_password,
    }),
  });
}


export function flagCriticalFinding(studyId: string, message: string) {
  return request<{ ts: string; payload: { alert_id: string; actor: string; status: string } }>(`/studies/${encodeURIComponent(studyId)}/critical-alerts`, {
    method: "POST", body: JSON.stringify({ message }),
  });
}
