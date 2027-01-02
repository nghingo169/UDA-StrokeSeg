import type { AlignedVolumes, VolumeFiles } from "./niftiAlignment";
import type { DwiGrid, MaskApproval, MaskSource, MaskType, SignedMaskMeasurements } from "../types/mask.types";
import { missingMriModalities, type MriModality } from "./mriModalities";
import { voxelVolumeMl } from "./maskMeasurements";
import { readMaskSnapshot } from "./maskSnapshot";
import { API_BASE_URL as API_ORIGIN, getAccessToken, getAuthSessionVersion, getLatestMaskRevision, getSignedMask, retryTransport } from "./workspaceApi";

export type Mat4 = [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
];

type ModalityKind = MriModality | "mask";

export type RawNiftiVolume = {
  cols: number;
  rows: number;
  depth: number;
  spacing: [number, number, number];
  affine: Mat4;
  data: Float32Array;
  min: number;
  max: number;
};

export type AlignedIslesSeries = {
  cols: number;
  rows: number;
  depth: number;
  spacing: [number, number, number];
  dwi: Uint8Array;
  adc: Uint8Array;
  flair: Uint8Array;
  mask: Uint8Array;
  maskAvailable: boolean;
  maskSource: MaskSource | null;
  dwiGrid: DwiGrid | null;
  signedMeasurements: SignedMaskMeasurements | null;
  signedMaskError?: string;
  heatmap: Uint8Array;
  voxelMl: number;
  voiRanges: Array<[number, number]>;
};

export type StudySeriesPaths = {
  dwi: string;
  dwiIdentity: Omit<DwiGrid, "affine"> | null;
  adc: string;
  flair: string;
  mask: string | null;
  maskSource: MaskSource | null;
};

type SeriesApiItem = {
  series_id: string;
  series_number?: number | null;
  modality: string;
  file_url?: string | null;
  file_type?: string | null;
  storage_object_id?: string | null;
  file_hash?: string | null;
  mask_id?: string | null;
  version_no?: number | null;
  mask_type?: MaskType | null;
  approval_status?: MaskApproval | null;
  parent_mask_type?: MaskType | null;
  status?: string;
};

type SeriesApiResponse = {
  study_id: string;
  series: SeriesApiItem[];
};

const pathsCache = new Map<string, Promise<StudySeriesPaths>>();
const seriesCache = new Map<string, Promise<AlignedIslesSeries>>();
let cachedSessionVersion = -1;

function studyCacheKey(studyId: string, consultationId?: string) {
  const sessionVersion = getAuthSessionVersion();
  if (cachedSessionVersion !== sessionVersion) {
    pathsCache.clear();
    seriesCache.clear();
    cachedSessionVersion = sessionVersion;
  }
  if (!getAccessToken()) throw new Error("Sign in to load imaging.");
  return `${JSON.stringify(studyId)}:${consultationId ?? ""}`;
}

/** Chuẩn hóa URL trả về từ DB (hỗ trợ cả URL Supabase Storage tuyệt đối lẫn đường dẫn tương đối) */
function resolveStorageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_ORIGIN}${normalizedPath}`;
}

function fetchNiftiFile(url: string, consultationId?: string): Promise<Response> {
  const api = new URL(API_ORIGIN || "/", window.location.origin);
  const target = new URL(url, window.location.origin);
  const artifactPath = `${api.pathname.replace(/\/$/, "")}/api/v1/series/inference-artifacts/`;
  const token = getAccessToken();
  const localFilesPath = `${api.pathname.replace(/\/$/, "")}/api/v1/series/local-files/`;
  if (
    token &&
    target.origin === api.origin &&
    (target.pathname.startsWith(artifactPath) || target.pathname.startsWith(localFilesPath))
  ) {
    if (consultationId) target.searchParams.set("consultation_id", consultationId);
    return fetch(target, { headers: { Authorization: `Bearer ${token}` }, redirect: "error", cache: "no-store" });
  }
  return fetch(target);
}

/** Gọi GET /api/v1/series/{study_id} để lấy file_url của DWI, ADC, FLAIR và MASK từ Supabase */
export async function fetchStudySeriesPaths(
  studyId: string, consultationId?: string, fresh = false,
): Promise<StudySeriesPaths> {
  const cacheKey = studyCacheKey(studyId, consultationId);
  const cached = fresh ? undefined : pathsCache.get(cacheKey);
  if (cached) return cached;

  const task = (async (): Promise<StudySeriesPaths> => {
    const query = consultationId ? `?consultation_id=${encodeURIComponent(consultationId)}` : "";
    const endpoint = `${API_ORIGIN}/api/v1/series/${encodeURIComponent(studyId)}${query}`;
    const token = getAccessToken();

    const payload = await retryTransport(async () => {
      const res = await fetch(endpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        cache: "no-store", signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Failed to fetch series metadata for ${studyId} (${res.status})`);
      return await res.json() as SeriesApiResponse;
    });
    let dwiUrl = "";
    let dwiIdentity: StudySeriesPaths["dwiIdentity"] = null;
    let adcUrl = "";
    let flairUrl = "";
    let maskUrl: string | null = null;
    let maskSource: MaskSource | null = null;

    for (const item of payload.series ?? []) {
      const mod = item.modality.trim().toUpperCase();
      if (mod === "MASK" && item.mask_id && item.mask_type && item.approval_status && item.version_no != null) {
        maskSource = {
          maskId: item.mask_id,
          versionNo: item.version_no,
          type: item.mask_type,
          approvalStatus: item.approval_status,
          parentType: item.parent_mask_type,
        };
      }
      if (!item.file_url) continue;
      const resolved = resolveStorageUrl(item.file_url);

      if (mod === "DWI" && !dwiUrl) {
        dwiUrl = resolved;
        const fileHash = item.file_hash?.toLowerCase();
        if (item.storage_object_id && fileHash && /^[a-f0-9]{64}$/.test(fileHash)) {
          dwiIdentity = { series_id: item.series_id, storage_object_id: item.storage_object_id, file_hash: fileHash };
        }
      }
      else if (mod === "ADC" && !adcUrl) adcUrl = resolved;
      else if (mod === "FLAIR" && !flairUrl) flairUrl = resolved;
      else if ((mod === "MASK" || mod === "MSK" || mod === "SEG") && !maskUrl) maskUrl = resolved;
    }

    const missing = missingMriModalities({ dwi: dwiUrl, adc: adcUrl, flair: flairUrl });
    if (missing.length) {
      throw new Error(`Missing MRI series for ${studyId}: ${missing.join(", ").toUpperCase()}.`);
    }

    return {
      dwi: dwiUrl,
      dwiIdentity,
      adc: adcUrl,
      flair: flairUrl,
      mask: maskUrl,
      maskSource,
    };
  })().catch((error) => {
    if (pathsCache.get(cacheKey) === task) pathsCache.delete(cacheKey);
    throw error;
  });

  if (!fresh) pathsCache.set(cacheKey, task);
  return task;
}

async function fetchRawNifti(url: string, modality: ModalityKind, consultationId?: string): Promise<ArrayBuffer> {
  return retryTransport(async () => {
    const res = await fetchNiftiFile(url, consultationId);
    if (!res.ok) throw new Error(`Could not load ${modality.toUpperCase()} imaging data (HTTP ${res.status}).`);
    return res.arrayBuffer();
  });
}

// Transfer buffers without copying. The worker has no session token or network access to the API.
async function align(files: VolumeFiles): Promise<AlignedVolumes> {
  let worker: Worker;
  try {
    worker = new Worker(new URL("./nifti.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return (await import("./niftiAlignment")).alignVolumes(files);
  }
  try {
    return await new Promise<AlignedVolumes>((resolve, reject) => {
      worker.onmessage = ({ data }) => data.result ? resolve(data.result) : reject(new Error(data.error));
      worker.onerror = worker.onmessageerror = () => reject(new Error("Imaging worker failed. Reload the study."));
      worker.postMessage(files, files.filter((file): file is ArrayBuffer => file !== null));
    });
  } finally {
    worker.terminate();
  }
}

/** Mark the starting mask and its immediate in-plane neighbors. */
function buildMaskExtent(mask: Uint8Array, cols: number, rows: number, depth: number): Uint8Array {
  const heat = new Uint8Array(mask.length);
  const sliceLen = cols * rows;
  for (let z = 0; z < depth; z++) {
    const base = z * sliceLen;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const idx = base + y * cols + x;
        if (mask[idx] > 0) {
          heat[idx] = 1;
          continue;
        }
        const n1 =
          mask[idx - 1] || mask[idx + 1] || mask[idx - cols] || mask[idx + cols];
        if (n1) {
          heat[idx] = 2;
        }
      }
    }
  }
  return heat;
}

/** Lấy các URL NIfTI từ Supabase qua GET /api/v1/series/{studyId}, tải và căn chỉnh không gian */
export async function loadAlignedIslesSeries(
  studyId: string, signed = false, consultationId?: string, reportVersion?: number, originalsOnly = false,
): Promise<AlignedIslesSeries> {
  const cacheKey = studyCacheKey(studyId, consultationId);
  const version = cachedSessionVersion;
  const cached = signed ? undefined : seriesCache.get(cacheKey);
  if (cached) return cached;

  const task = (async (): Promise<AlignedIslesSeries> => {
    const paths = await fetchStudySeriesPaths(studyId, consultationId, signed);
    const [volumes, signedResult, latest] = await Promise.all([
      Promise.all([
        fetchRawNifti(paths.dwi, "dwi", consultationId),
        fetchRawNifti(paths.adc, "adc", consultationId),
        fetchRawNifti(paths.flair, "flair", consultationId),
        !signed && paths.mask && paths.maskSource?.type !== "HUMAN_REVISION"
          ? fetchRawNifti(paths.mask, "mask", consultationId) : null,
      ]).then(align),
      signed && !originalsOnly
        ? getSignedMask(studyId, reportVersion).catch((cause: unknown) => ({ cause })) : null,
      !signed && paths.maskSource?.type === "HUMAN_REVISION"
        ? getLatestMaskRevision(studyId, consultationId) : null,
    ]);
    if (cacheKey !== studyCacheKey(studyId, consultationId) || version !== cachedSessionVersion)
      throw new Error("Session changed.");
    const { cols, rows, depth, dwi, adc, flair, affine, spacing } = volumes;
    const dwiGrid = paths.dwiIdentity ? { ...paths.dwiIdentity, affine } : null;
    const referenceGrid = {
      dimensions: [cols, rows, depth] as [number, number, number],
      spacing, grid: dwiGrid,
    };
    let maskData = volumes.mask;
    let signedMaskError: string | undefined;
    let signedMeasurements: SignedMaskMeasurements | null = null;
    let maskSource = !signed && volumes.mask ? paths.maskSource : null;
    if (signed && !originalsOnly) {
      try {
        if (!signedResult) throw new Error("Signed mask unavailable.");
        if ("cause" in signedResult) throw signedResult.cause;
        const snapshot = signedResult.mask;
        if (snapshot) {
          if (reportVersion !== undefined && snapshot.report_version !== reportVersion) {
            throw new Error("The overlay belongs to a different signed report version.");
          }
          maskData = await readMaskSnapshot(snapshot, referenceGrid);
          signedMeasurements = snapshot.measurements;
        }
      } catch (cause) {
        signedMaskError = cause instanceof Error ? cause.message : "Could not load the signed mask.";
      }
    } else if (!signed && paths.maskSource?.type === "HUMAN_REVISION") {
      const revision = latest?.revision;
      if (revision && revision.mask_id === paths.maskSource.maskId && revision.version_no === paths.maskSource.versionNo) {
        maskData = await readMaskSnapshot(revision, referenceGrid);
        maskSource = {
          maskId: revision.mask_id,
          versionNo: revision.version_no,
          type: revision.mask_type,
          approvalStatus: revision.approval_status,
          parentType: revision.parent_mask_type,
        };
      } else {
        invalidateStudySeriesCache(studyId);
        throw new Error("The mask revision changed. Reload the study.");
      }
    }
    const mask = maskData ?? new Uint8Array(cols * rows * depth);
    const heatmap = buildMaskExtent(mask, cols, rows, depth);

    return {
      cols,
      rows,
      depth,
      spacing,
      dwi,
      adc,
      flair,
      mask,
      maskAvailable: maskData !== null,
      maskSource,
      dwiGrid,
      signedMeasurements,
      signedMaskError,
      heatmap,
      voxelMl: voxelVolumeMl(affine),
      voiRanges: [
        [25, 235], // DWI
        [15, 220], // ADC
        [20, 230], // FLAIR
      ],
    };
  })();

  if (signed) return task;
  const retryable = task.catch((error) => {
    if (seriesCache.get(cacheKey) === retryable) seriesCache.delete(cacheKey);
    throw error;
  });
  // Bound retained decoded volumes on long reading shifts.
  if (seriesCache.size >= 3) {
    const oldest = seriesCache.keys().next().value;
    if (oldest !== undefined) {
      seriesCache.delete(oldest);
      pathsCache.delete(oldest);
    }
  }
  seriesCache.set(cacheKey, retryable);
  return retryable;
}

export function invalidateStudySeriesCache(studyId: string) {
  const prefix = `${JSON.stringify(studyId)}:`;
  for (const cache of [pathsCache, seriesCache]) {
    for (const key of cache.keys()) if (key.startsWith(prefix)) cache.delete(key);
  }
}
