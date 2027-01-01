export type MaskDelta = { indices: number[]; value: 0 | 1 };

// Advance the comparison buffer after each batch, including while the pointer stays down.
export function collectMaskChanges(before: Uint8Array, current: ArrayLike<number>, send: (delta: MaskDelta) => void) {
  const added: number[] = [];
  const removed: number[] = [];
  for (let i = 0; i < before.length; i++) {
    const value = current[i] > 0 ? 1 : 0;
    if ((before[i] > 0) === Boolean(value)) continue;
    before[i] = value;
    (value ? added : removed).push(i);
  }
  if (added.length) send({ indices: added, value: 1 });
  if (removed.length) send({ indices: removed, value: 0 });
}

export function applyMaskDelta(
  manager: { getAtIndex(index: number): unknown; setAtIndex(index: number, value: number): unknown },
  { indices, value }: MaskDelta, sliceSize: number, depth: number, before: Uint8Array | null,
) {
  const slices = new Set<number>();
  for (const index of indices) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= sliceSize * depth) continue;
    if (before) before[index] = value;
    if (manager.getAtIndex(index) === value) continue;
    manager.setAtIndex(index, value);
    slices.add(Math.floor(index / sliceSize));
  }
  return [...slices];
}

// A room can receive edits before React mounts the MRI viewer. Retain the
// latest value per voxel and never let a late HTTP snapshot undo a live edit.
export class RoomMask {
  private values = new Map<number, 0 | 1>();
  private revision = 0;
  private waiting = new Map<number, MaskDelta>();

  snapshot(revision: number, overrides: Record<string, 0 | 1>, send: (delta: MaskDelta) => void) {
    if (revision <= this.revision) return;
    this.revision = revision;
    const groups: [number[], number[]] = [[], []];
    for (const [key, value] of Object.entries(overrides)) {
      const index = Number(key);
      if (this.values.get(index) === value) continue;
      this.values.set(index, value);
      groups[value].push(index);
    }
    if (groups[0].length) send({ indices: groups[0], value: 0 });
    if (groups[1].length) send({ indices: groups[1], value: 1 });
    for (const rev of this.waiting.keys()) if (rev <= revision) this.waiting.delete(rev);
    this.drain(send);
  }

  receive(revision: number, delta: MaskDelta, send: (delta: MaskDelta) => void) {
    if (revision <= this.revision) return;
    this.waiting.set(revision, delta);
    this.drain(send);
    return this.waiting.size > 0;
  }

  private drain(send: (delta: MaskDelta) => void) {
    while (this.waiting.has(this.revision + 1)) {
      const delta = this.waiting.get(++this.revision)!;
      this.waiting.delete(this.revision);
      for (const index of delta.indices) this.values.set(index, delta.value);
      send(delta);
    }
  }

  get version() { return this.revision; }

  initial() {
    return Array.from(this.values, ([index, value]) => ({ index, value }));
  }
}
