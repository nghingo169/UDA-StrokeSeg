import type { ApiStudyRecord } from "@/hooks/useStudies";
import {
  CLOSED_CONSULTATION_STATUSES,
  sameClinician,
  type Consultationession,
} from "@/types/consultation.types";
import type { SessionProfile } from "@/types/account.types";

export type Session = Consultationession;
export type Plan = { treatment: string; assessment: string; recorded: string; author: string };
export type Study = ApiStudyRecord & {
  released: boolean;
  plan?: Plan;
  reply_at?: string;
  signed_mask_measurements?: { slices_involved?: number };
  mask_revision?: number;
};
export const pages = ["Home", "Patient worklist", "Cases", "Consultation", "My schedule"] as const;
export type Page = (typeof pages)[number];
export const closed = (s: Session) => CLOSED_CONSULTATION_STATUSES.includes(s.status);
export const chair = (s: Session) =>
  s.status==="PENDING_ASSIGNMENT"?"Unassigned":s.members.find((m) => m.role_in_session === "Chair")?.display_name || "Unassigned";
export const member = (s: Session, p: SessionProfile | null) =>
  p && s.members.find((m) => sameClinician({ ...p, employeeId: p.employee_id }, m));
export const invited = (s: Session, p: SessionProfile | null) =>
  !closed(s) && s.invitation_status === "pending";
export const start = (s: Session) => s.scheduled_at || s.started_at || "";
export const patient = (s: Study) =>
  [s.patient, [s.age, s.sex?.[0]?.toUpperCase()].join("")].filter(Boolean).join(" · ") || "—";
export const day = (d: Date) => d.toLocaleDateString("en-CA");
export const clock = (raw?: string | null) =>
  raw && Number.isFinite(Date.parse(raw))
    ? new Date(raw).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : raw || "—";
export function stamp(raw?: string | null) {
  if (!raw || !Number.isFinite(Date.parse(raw))) return raw || "—";
  const date = new Date(raw);
  return day(date) === day(new Date())
    ? clock(raw)
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " + clock(raw);
}
export type Desk = {
  profile: SessionProfile | null;
  signed: Study[];
  waiting: Study[];
  sessions: Session[];
  upcoming: Session[];
  go: (page: Page) => void;
  open: (study: Study) => void;
  consult: (s: Session) => void;
  create: (study?: Study) => void;
  join: (s: Session) => void;
  refresh: () => void;
  notify: (message: string) => void;
};
