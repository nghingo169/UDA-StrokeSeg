import * as nifti from "nifti-reader-js";
import type { Mat4, RawNiftiVolume } from "./niftiDataset";
import type { MriModality } from "./mriModalities";

type ModalityKind = MriModality | "mask";

/** Trích xuất ma trận affine 4x4 (row-major) từ NIfTI header (ưu tiên sform, fallback qform) */
function extractAffine(header: nifti.NIFTI1 | nifti.NIFTI2): Mat4 {
  const h = header as any;
  if (h.sform_code > 0 && Array.isArray(h.affine)) {
    const a = h.affine;
    return [
      a[0][0], a[0][1], a[0][2], a[0][3],
      a[1][0], a[1][1], a[1][2], a[1][3],
      a[2][0], a[2][1], a[2][2], a[2][3],
      0, 0, 0, 1,
    ];
  }

  if (h.qform_code > 0) {
    const b = h.quatern_b ?? 0;
    const c = h.quatern_c ?? 0;
    const d = h.quatern_d ?? 0;
    const a = Math.sqrt(Math.max(0, 1 - (b * b + c * c + d * d)));
    const qfac = h.pixDims[0] < 0 ? -1 : 1;
    const dx = h.pixDims[1] || 1;
    const dy = h.pixDims[2] || 1;
    const dz = (h.pixDims[3] || 1) * qfac;

    const r11 = a * a + b * b - c * c - d * d;
    const r12 = 2 * (b * c - a * d);
    const r13 = 2 * (b * d + a * c);
    const r21 = 2 * (b * c + a * d);
    const r22 = a * a + c * c - b * b - d * d;
    const r23 = 2 * (c * d - a * b);
    const r31 = 2 * (b * d - a * c);
    const r32 = 2 * (c * d + a * b);
    const r33 = a * a + d * d - b * b - c * c;

    return [
      r11 * dx, r12 * dy, r13 * dz, h.qoffset_x ?? 0,
      r21 * dx, r22 * dy, r23 * dz, h.qoffset_y ?? 0,
      r31 * dx, r32 * dy, r33 * dz, h.qoffset_z ?? 0,
      0, 0, 0, 1,
    ];
  }

  const dx = header.pixDims[1] || 1;
  const dy = header.pixDims[2] || 1;
  const dz = header.pixDims[3] || 1;
  return [
    dx, 0, 0, 0,
    0, dy, 0, 0,
    0, 0, dz, 0,
    0, 0, 0, 1,
  ];
}

function invertMat4(m: Mat4): Mat4 {
  const out = new Float64Array(16);
  const b00 = m[0] * m[5] - m[1] * m[4];
  const b01 = m[0] * m[6] - m[2] * m[4];
  const b02 = m[0] * m[7] - m[3] * m[4];
  const b03 = m[1] * m[6] - m[2] * m[5];
  const b04 = m[1] * m[7] - m[3] * m[5];
  const b05 = m[2] * m[7] - m[3] * m[6];
  const b06 = m[8] * m[13] - m[9] * m[12];
  const b07 = m[8] * m[14] - m[10] * m[12];
  const b08 = m[8] * m[15] - m[11] * m[12];
  const b09 = m[9] * m[14] - m[10] * m[13];
  const b10 = m[9] * m[15] - m[11] * m[13];
  const b11 = m[10] * m[15] - m[11] * m[14];

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  det = 1.0 / det;

  out[0] = (m[5] * b11 - m[6] * b10 + m[7] * b09) * det;
  out[1] = (m[2] * b10 - m[1] * b11 - m[3] * b09) * det;
  out[2] = (m[13] * b05 - m[14] * b04 + m[15] * b03) * det;
  out[3] = (m[10] * b04 - m[9] * b05 - m[11] * b03) * det;
  out[4] = (m[6] * b08 - m[4] * b11 - m[7] * b07) * det;
  out[5] = (m[0] * b11 - m[2] * b08 + m[3] * b07) * det;
  out[6] = (m[14] * b02 - m[12] * b05 - m[15] * b01) * det;
  out[7] = (m[8] * b05 - m[10] * b02 + m[11] * b01) * det;
  out[8] = (m[4] * b10 - m[5] * b08 + m[7] * b06) * det;
  out[9] = (m[1] * b08 - m[0] * b10 - m[3] * b06) * det;
  out[10] = (m[12] * b04 - m[13] * b02 + m[15] * b00) * det;
  out[11] = (m[9] * b02 - m[8] * b04 - m[11] * b00) * det;
  out[12] = (m[5] * b07 - m[4] * b09 - m[6] * b06) * det;
  out[13] = (m[0] * b09 - m[1] * b07 + m[2] * b06) * det;
  out[14] = (m[13] * b01 - m[12] * b03 - m[14] * b00) * det;
  out[15] = (m[8] * b03 - m[9] * b01 + m[10] * b00) * det;

  return Array.from(out) as Mat4;
}

function multiplyMat4(a: Mat4, b: Mat4): Mat4 {
  const out = new Array<number>(16).fill(0);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      out[r * 4 + c] =
        a[r * 4 + 0] * b[0 * 4 + c] +
        a[r * 4 + 1] * b[1 * 4 + c] +
        a[r * 4 + 2] * b[2 * 4 + c] +
        a[r * 4 + 3] * b[3 * 4 + c];
    }
  }
  return out as Mat4;
}

function areAffinesEqual(a: Mat4, b: Mat4, eps = 1e-3): boolean {
  for (let i = 0; i < 16; i++) {
    if (Math.abs(a[i] - b[i]) > eps) return false;
  }
  return true;
}

/** Tìm ngưỡng Otsu 1D trên histogram 256 bin để tách vùng nhu mô/hộp sọ khỏi nền */
function computeOtsuThreshold(data: Float32Array, minVal: number, maxVal: number): number {
  const bins = 256;
  const hist = new Uint32Array(bins);
  const span = Math.max(1e-5, maxVal - minVal);
  let total = 0;

  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (!Number.isFinite(v) || v <= minVal) continue;
    const b = Math.min(bins - 1, Math.floor(((v - minVal) / span) * (bins - 1)));
    hist[b]++;
    total++;
  }
  if (total === 0) return minVal;

  let sumAll = 0;
  for (let i = 0; i < bins; i++) sumAll += i * hist[i];

  let sumBg = 0;
  let weightBg = 0;
  let maxVar = -1;
  let bestBin = 0;

  for (let t = 0; t < bins; t++) {
    weightBg += hist[t];
    if (weightBg === 0) continue;
    const weightFg = total - weightBg;
    if (weightFg === 0) break;

    sumBg += t * hist[t];
    const meanBg = sumBg / weightBg;
    const meanFg = (sumAll - sumBg) / weightFg;
    const betweenVar = weightBg * weightFg * (meanBg - meanFg) * (meanBg - meanFg);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      bestBin = t;
    }
  }

  return minVal + (bestBin / (bins - 1)) * span;
}

/** Tính phân vị pLow - pHigh bằng histogram 4096 bin O(N) */
function computeBrainWindowRange(
  data: Float32Array,
  modality: ModalityKind,
): [number, number] {
  let rawMin = Infinity;
  let rawMax = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (Number.isFinite(v)) {
      if (v < rawMin) rawMin = v;
      if (v > rawMax) rawMax = v;
    }
  }
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) return [0, 1];
  if (modality === "mask") return [0, Math.max(1, rawMax)];

  const floor = Math.max(0, rawMin);
  const otsuThresh = computeOtsuThreshold(data, floor, rawMax);
  const brainCutoff = modality === "adc" ? otsuThresh * 0.4 : otsuThresh * 0.7;
  const span = Math.max(1e-5, rawMax - brainCutoff);

  const bins = 4096;
  const hist = new Uint32Array(bins);
  let count = 0;

  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (Number.isFinite(v) && v >= brainCutoff) {
      const b = Math.min(bins - 1, Math.floor(((v - brainCutoff) / span) * (bins - 1)));
      hist[b]++;
      count++;
    }
  }
  if (count === 0) return [floor, Math.max(floor + 1e-5, rawMax)];

  const lowTarget = Math.floor(count * 0.01);
  const highTarget = Math.floor(count * (modality === "dwi" ? 0.9995 : 0.995));

  let acc = 0;
  let lowBin = 0;
  let highBin = bins - 1;
  let foundLow = false;

  for (let b = 0; b < bins; b++) {
    acc += hist[b];
    if (!foundLow && acc >= lowTarget) {
      lowBin = b;
      foundLow = true;
    }
    if (acc >= highTarget) {
      highBin = b;
      break;
    }
  }

  const pLow = brainCutoff + (lowBin / (bins - 1)) * span;
  const pHigh = Math.max(pLow + 1e-5, brainCutoff + (highBin / (bins - 1)) * span);
  return [pLow, pHigh];
}

/** Đưa ArrayBufferLike (ArrayBuffer hoặc SharedArrayBuffer) về ArrayBuffer chuẩn an toàn kiểu */
function ensureArrayBuffer(buf: ArrayBufferLike): ArrayBuffer {
  if (buf instanceof ArrayBuffer) {
    return buf;
  }
  const copy = new ArrayBuffer(buf.byteLength);
  new Uint8Array(copy).set(new Uint8Array(buf));
  return copy;
}

function readVoxelAt(
  view: DataView,
  datatypeCode: number,
  index: number,
  le: boolean,
): number {
  switch (datatypeCode) {
    case nifti.NIFTI1.TYPE_UINT8:
      return view.getUint8(index);
    case nifti.NIFTI1.TYPE_INT8:
      return view.getInt8(index);
    case nifti.NIFTI1.TYPE_INT16:
      return view.getInt16(index * 2, le);
    case nifti.NIFTI1.TYPE_UINT16: // datatypeCode === 512 (*_msk.nii.gz)
      return view.getUint16(index * 2, le);
    case nifti.NIFTI1.TYPE_INT32:
      return view.getInt32(index * 4, le);
    case nifti.NIFTI1.TYPE_UINT32:
      return view.getUint32(index * 4, le);
    case nifti.NIFTI1.TYPE_FLOAT32:
      return view.getFloat32(index * 4, le);
    case nifti.NIFTI1.TYPE_FLOAT64:
      return view.getFloat64(index * 8, le);
    default:
      return view.getInt16(index * 2, le);
  }
}

function decode(buffer: ArrayBuffer, modality: ModalityKind): RawNiftiVolume {
  if (nifti.isCompressed(buffer)) {
    buffer = ensureArrayBuffer(nifti.decompress(buffer));
  }
  if (!nifti.isNIFTI(buffer)) {
    throw new Error(`Invalid NIfTI format: ${modality}`);
  }

  const header = nifti.readHeader(buffer);
  if (!header) {
    throw new Error(`Failed to parse NIfTI header: ${modality}`);
  }
  const raw = ensureArrayBuffer(nifti.readImage(header, buffer));
  const view = new DataView(raw);
  const le = Boolean(header.littleEndian);

  const cols = header.dims[1];
  const rows = header.dims[2];
  const depth = header.dims[3];
  const voxelCount = cols * rows * depth;
  const data = new Float32Array(voxelCount);

  const slope = header.scl_slope && header.scl_slope !== 0 ? header.scl_slope : 1;
  const inter = header.scl_inter || 0;

  for (let i = 0; i < voxelCount; i++) {
    data[i] = readVoxelAt(view, header.datatypeCode, i, le) * slope + inter;
  }

  const [min, max] = computeBrainWindowRange(data, modality);

  return {
    cols,
    rows,
    depth,
    spacing: [header.pixDims[1] || 1, header.pixDims[2] || 1, header.pixDims[3] || 1],
    affine: extractAffine(header),
    data,
    min,
    max,
  };
}

function sampleTrilinear(vol: RawNiftiVolume, sx: number, sy: number, sz: number): number {
  if (
    sx < 0 || sx > vol.cols - 1 ||
    sy < 0 || sy > vol.rows - 1 ||
    sz < 0 || sz > vol.depth - 1
  ) {
    return 0;
  }

  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const z0 = Math.floor(sz);
  const x1 = Math.min(vol.cols - 1, x0 + 1);
  const y1 = Math.min(vol.rows - 1, y0 + 1);
  const z1 = Math.min(vol.depth - 1, z0 + 1);

  const xd = sx - x0;
  const yd = sy - y0;
  const zd = sz - z0;

  const sliceStride = vol.cols * vol.rows;
  const at = (x: number, y: number, z: number) =>
    vol.data[z * sliceStride + y * vol.cols + x] ?? 0;

  const c00 = at(x0, y0, z0) * (1 - xd) + at(x1, y0, z0) * xd;
  const c01 = at(x0, y0, z1) * (1 - xd) + at(x1, y0, z1) * xd;
  const c10 = at(x0, y1, z0) * (1 - xd) + at(x1, y1, z0) * xd;
  const c11 = at(x0, y1, z1) * (1 - xd) + at(x1, y1, z1) * xd;

  const c0 = c00 * (1 - yd) + c10 * yd;
  const c1 = c01 * (1 - yd) + c11 * yd;

  return c0 * (1 - zd) + c1 * zd;
}

/**
 * Resample volume nguồn sang lưới voxel tham chiếu của DWI bằng inv(src.affine) * ref.affine,
 * sau đó chuẩn hóa về Uint8Array [0..255] và lật trục Y (Anterior lên trên viewport).
 */
function resampleToReferenceGrid(
  vol: RawNiftiVolume,
  ref: RawNiftiVolume,
  isBinaryMask = false,
): Uint8Array {
  const targetCols = ref.cols;
  const targetRows = ref.rows;
  const targetDepth = ref.depth;
  const out = new Uint8Array(targetCols * targetRows * targetDepth);
  const range = Math.max(1e-5, vol.max - vol.min);

  const sameGrid =
    vol.cols === ref.cols &&
    vol.rows === ref.rows &&
    vol.depth === ref.depth &&
    areAffinesEqual(vol.affine, ref.affine);

  const refToSrc = sameGrid ? null : multiplyMat4(invertMat4(vol.affine), ref.affine);

  for (let z = 0; z < targetDepth; z++) {
    for (let y = 0; y < targetRows; y++) {
      const displayY = targetRows - 1 - y;

      for (let x = 0; x < targetCols; x++) {
        let val = 0;

        if (sameGrid || !refToSrc) {
          const srcIdx = z * vol.cols * vol.rows + y * vol.cols + x;
          val = vol.data[srcIdx] ?? 0;
        } else {
          const sx = refToSrc[0] * x + refToSrc[1] * y + refToSrc[2] * z + refToSrc[3];
          const sy = refToSrc[4] * x + refToSrc[5] * y + refToSrc[6] * z + refToSrc[7];
          const sz = refToSrc[8] * x + refToSrc[9] * y + refToSrc[10] * z + refToSrc[11];

          if (isBinaryMask) {
            const nx = Math.round(sx);
            const ny = Math.round(sy);
            const nz = Math.round(sz);
            if (
              nx >= 0 && nx < vol.cols &&
              ny >= 0 && ny < vol.rows &&
              nz >= 0 && nz < vol.depth
            ) {
              val = vol.data[nz * vol.cols * vol.rows + ny * vol.cols + nx] ?? 0;
            }
          } else {
            val = sampleTrilinear(vol, sx, sy, sz);
          }
        }

        const dstIdx = z * targetCols * targetRows + displayY * targetCols + x;
        if (isBinaryMask) {
          out[dstIdx] = val > 0 ? 1 : 0;
        } else {
          const norm = Math.round(((val - vol.min) / range) * 255);
          out[dstIdx] = Math.min(255, Math.max(0, norm));
        }
      }
    }
  }
  return out;
}


export type VolumeFiles = [ArrayBuffer, ArrayBuffer, ArrayBuffer, ArrayBuffer | null];

export function alignVolumes([dwiFile, adcFile, flairFile, maskFile]: VolumeFiles) {
  const ref = decode(dwiFile, "dwi");
  const { cols, rows, depth, spacing, affine } = ref;
  return {
    cols, rows, depth, spacing, affine,
    dwi: resampleToReferenceGrid(ref, ref),
    adc: resampleToReferenceGrid(decode(adcFile, "adc"), ref),
    flair: resampleToReferenceGrid(decode(flairFile, "flair"), ref),
    mask: maskFile ? resampleToReferenceGrid(decode(maskFile, "mask"), ref, true) : null,
  };
}

export type AlignedVolumes = ReturnType<typeof alignVolumes>;
