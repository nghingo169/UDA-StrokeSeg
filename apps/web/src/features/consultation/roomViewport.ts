import type { ConsultationViewport } from "../../types/consultation.types";

// The server orders changes. Keep newer local gestures visible until acknowledged.
export class RoomViewport {
  private revision = -1;
  private confirmed: ConsultationViewport = { slice: 0, zoom: 1, pan_x: 0, pan_y: 0 };
  private pending = new Map<string, Partial<ConsultationViewport>>();

  private queued: Partial<ConsultationViewport> = {};

  get through() {
    return this.pending.keys().next().value;
  }

  needsSync(revision: number, id: unknown) {
    return revision > this.revision || (typeof id === "string" && this.pending.has(id));
  }

  stage(patch: Partial<ConsultationViewport>) {
    Object.assign(this.queued, patch);
  }

  // A drag can produce many events before the first database write completes.
  // Send only the latest unsent value for each field, preserving unrelated changes.
  flush(send: (patch: Partial<ConsultationViewport>, id: string) => boolean) {
    if (this.pending.size || !Object.keys(this.queued).length) return true;
    const patch = this.queued;
    this.queued = {};
    const id = crypto.randomUUID();
    if (!send(patch, id)) return false;
    this.submit(id, patch);
    return true;
  }

  current() {
    return Object.assign({}, this.confirmed, ...this.pending.values(), this.queued) as ConsultationViewport;
  }

  submit(id: string, patch: Partial<ConsultationViewport>) {
    this.pending.set(id, patch);
    return this.current();
  }

  receive(view: ConsultationViewport, revision: number, id?: string) {
    if (id) this.pending.delete(id);
    if (revision >= this.revision) {
      this.confirmed = view;
      this.revision = revision;
    }
    return this.current();
  }

  reject(id: string) {
    this.pending.delete(id);
    return this.current();
  }

  disconnect() {
    this.queued = {};
    this.pending.clear();
    return this.current();
  }
}
