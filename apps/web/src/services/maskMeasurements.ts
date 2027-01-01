export function voxelVolumeMl(affine: readonly number[]): number {
  const [a, b, c, , d, e, f, , g, h, i] = affine;
  return Math.abs(a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)) / 1_000;
}

const volumeMl = (voxels: number, voxelMl: number) => Number((voxels * voxelMl).toFixed(6));

/** Counts every face-connected component, including single voxels, on the display grid. */
export function measureMask(scalars: ArrayLike<number>, cols: number, rows: number, depth: number, voxelMl: number) {
  let foregroundVoxels = 0;
  let clusters = 0;
  const plane = cols * rows;
  const remaining = new Uint8Array(scalars.length);
  for (let index = 0; index < scalars.length; index++) {
    if (scalars[index] === 1) {
      remaining[index] = 1;
      foregroundVoxels++;
    }
  }
  const stack: number[] = [];
  const visit = (index: number) => {
    if (remaining[index] !== 1) return;
    remaining[index] = 0;
    stack.push(index);
  };
  for (let start = remaining.indexOf(1); start !== -1; start = remaining.indexOf(1, start + 1)) {
    clusters++;
    visit(start);
    while (stack.length) {
      const index = stack.pop()!;
      const z = Math.floor(index / plane);
      const y = Math.floor((index % plane) / cols);
      const x = index % cols;
      if (x > 0) visit(index - 1);
      if (x + 1 < cols) visit(index + 1);
      if (y > 0) visit(index - cols);
      if (y + 1 < rows) visit(index + cols);
      if (z > 0) visit(index - plane);
      if (z + 1 < depth) visit(index + plane);
    }
  }
  return { volumeMl: volumeMl(foregroundVoxels, voxelMl), clusters, foregroundVoxels };
}

export function measureMaskSlice(scalars: ArrayLike<number>, slice: number, planeSize: number, voxelMl: number): number {
  const start = slice * planeSize;
  const end = Math.min(scalars.length, start + planeSize);
  let voxels = 0;
  for (let index = start; index < end; index++) {
    if (scalars[index] === 1) voxels++;
  }
  return volumeMl(voxels, voxelMl);
}
