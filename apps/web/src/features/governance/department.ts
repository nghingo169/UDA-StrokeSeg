import type { ApiStudyRecord } from "../../hooks/useStudies";
import type { Consultationession as Session } from "../../types/consultation.types";
export type Doctor = {
  staffId: string;
  name: string;
  status: string;
  openCases: number;
  specialty?: string;
  role?: string;
  email?: string;
  title?: string;
  median?: number;
  lead?: boolean;
};
export type Leave = {
  revision: number;
  id: string;
  staffId: string;
  from: string;
  to: string;
  kind: string;
  status: string;
};
export type Study = ApiStudyRecord & {
  assignee?: string;
  progress?: string;
  created_at?: string;
  waitingMinutes?: number;
  segmentation?: string;
  report?: string;
  sla_min?: number;
};
export type Overview = {
  cases: Study[];
  roster: Doctor[];
  metrics: { active_cases: number; overdue: number; median?: number; unassigned?: number };
  leave?: Leave[];
  turnaround?: { day: string; minutes: number }[];
  trends?: { values: number[]; change: string }[];
  criticalLimit: number;
  policy?: import("./governanceApi").DraftPolicy | null;
};
export const pages = [
  "Home",
  "Dashboard",
  "Department cases",
  "Doctors",
  "Assignment policy",
  "Consultation",
  "My schedule",
] as const;
export type Page = (typeof pages)[number] | "Settings";
export type Tab = "Manage doctors" | "Organization chart" | "Leave requests";
export type Route = { page: Page; reassign?: boolean; tab?: Tab; id?: string; reader?: string; filter?: string };
export type Navigate = (route: Route) => void;
export const initials = (name: string) =>
  name
    .replace(/^Dr\. /, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("");
export const reader = (s: Study) =>
  !s.assignee || s.assignee === "Unassigned" ? "Not assigned" : s.assignee;
export const signed = (s: Study) =>
  Boolean(s.signed || [s.case_state, s.status].some((x) => /^signed[ _]?off$/i.test(x || "")));
export function status(s: Study) {
  if (signed(s)) return "Signed off";
  if (reader(s) === "Not assigned") return "Unassigned";
  if (s.progress === "overdue") return "Overdue";
  if (s.progress === "waiting") return "Awaiting review";
  return s.case_state?.replace(/([a-z])([A-Z])/g, "$1 $2") || "Processing";
}
export function duration(s: Study) {
  const n = s.waitingMinutes ?? Math.floor((Date.now() - Date.parse(s.created_at || "")) / 60000);
  if (signed(s)) return "—";
  if (!Number.isFinite(n) || n < 0)
    return s.sla_min != null && s.sla_min < 0 ? Math.abs(s.sla_min) + " min over SLA" : "—";
  return n < 60 ? n + " min" : Math.floor(n / 60) + "h " + (n % 60) + "m";
}
export const date = (value: string) =>
  new Date(value.slice(0, 10) + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const start = (s: Session) => new Date(s.scheduled_at || s.started_at || "");
export const clock = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const chair = (s: Session) => s.status==="PENDING_ASSIGNMENT"?undefined:s.members.find((m) => m.role_in_session === "Chair")?.display_name;
export type Department = {
  data: Overview;
  cases: Study[];
  go: Navigate;
  route: Route;
  name: string;
  rooms: Session[];
  join: (s: Session) => void;
  reload: () => void;
  notify: (message: string) => void;
};
