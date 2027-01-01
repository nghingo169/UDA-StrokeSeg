import { request } from "../../services/workspaceApi";
import type { Leave } from "./department";

export type DraftPolicy = { method: string; minutes: number; routine: boolean; revision: number };
export type Projection = { projection: Record<string, number>; arrivals: number };
type Dates = Pick<Leave, "from" | "to" | "kind">;
const save = <T>(path: string, payload: unknown, method = "POST") =>
  request<T>("/governance/" + path, { method, body: JSON.stringify(payload) });
export const validatePolicy = (body: DraftPolicy) => save<Projection>("policies/validate", body);
export const activatePolicy = (body: DraftPolicy) => save<{ revision: number }>("policies/activate", body);
export const recordLeave = (staffId: string, dates: Dates) => save("leave", { staffId, ...dates });
export const changeLeave = (item: Leave, update: { dates: Dates } | { status: "Approved" | "Rejected" }) =>
  save("leave/" + item.id, { revision: item.revision, ...update }, "PATCH");
export const listEscalations = () => request<string[]>("/governance/escalations");
