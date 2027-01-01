import type { DwiGrid, MaskSnapshot } from "../types/mask.types";

type ReferenceGrid = {
  dimensions: [number, number, number];
  spacing: [number, number, number];
  grid: DwiGrid | null;
};

export async function readMaskSnapshot(snapshot: MaskSnapshot, reference: ReferenceGrid): Promise<Uint8Array> {
  const { dimensions, spacing, grid } = reference;
  const savedGrid = snapshot.dwi_grid;
  const identityMismatch = savedGrid && (!grid ||
    savedGrid.series_id !== grid.series_id ||
    savedGrid.storage_object_id !== grid.storage_object_id ||
    savedGrid.file_hash !== grid.file_hash ||
    savedGrid.affine.length !== grid.affine.length ||
    savedGrid.affine.some((value, index) => !Number.isFinite(value) || Math.abs(value - grid.affine[index]) > 1e-4));
  if (snapshot.dimensions.length !== dimensions.length ||
      snapshot.dimensions.some((value, axis) => value !== dimensions[axis]) ||
      snapshot.voxel_spacing_mm.length !== spacing.length ||
      snapshot.voxel_spacing_mm.some((value, axis) => !Number.isFinite(value) || Math.abs(value - spacing[axis]) > 1e-3) ||
      identityMismatch) {
    throw new Error("The saved mask does not match the current DWI grid.");
  }
  const compressed = Uint8Array.from(atob(snapshot.gzip_base64), (byte) => byte.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  const voxels = new Uint8Array(await new Response(stream).arrayBuffer());
  if (voxels.length !== dimensions[0] * dimensions[1] * dimensions[2] ||
      voxels.some((value) => value !== 0 && value !== 1)) {
    throw new Error("The saved mask data is invalid or incomplete.");
  }
  // Imported files use the same native row order as the DWI before resampling.
  // Interactive revisions already contain display rows.
  if (snapshot.row_order === "nifti") {
    const [cols, rows, depth] = dimensions;
    const display = new Uint8Array(voxels.length);
    for (let z = 0; z < depth; z++) {
      for (let y = 0; y < rows; y++) {
        const start = (z * rows + y) * cols;
        display.set(voxels.subarray(start, start + cols), (z * rows + rows - 1 - y) * cols);
      }
    }
    return display;
  }
  return voxels;
}
