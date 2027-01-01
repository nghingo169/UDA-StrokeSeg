import { request } from "../../services/workspaceApi";
import { roles } from "../../config/workspace";
import type { Role } from "../../types/workspace";

export type Account = {
  id?: string;
  self?: boolean;
  unprovisioned?: boolean;
  roleCode?: string;
  login?: string;
  name: string;
  email: string;
  department: string;
  role: string;
  status: string;
  last: string;
  title?: string;
  activity?: string[][];
};
export type Entry = {
  isStudy: boolean;
  id?: string;
  time: string;
  user: string;
  event: string;
  target: string;
  details: string[][];
};
export type Version = {
  id?: string;
  ready?: boolean;
  approved?: boolean;
  checksum?: string;
  inputs?: string[];
  method?: string;
  baseline?: number;
  adapted?: number;
  name: string;
  status: string;
  architecture: string;
  date?: string;
  dice?: string;
  source?: string;
};
export type Job = {
  key?: string;
  status?: string;
  version?: string;
  id: string;
  reason: string;
  time: string;
};
export type Task = {
  id: string;
  start: string;
  status: string;
  length: number;
  name: string;
};
export type Data = {
  stats?: Stats;
  hrm?: Sync;
  configured?: boolean;
  backups?: Backup[];
  accounts: Account[];
  events: Entry[];
  versions: Version[];
  held: Job[];
  jobs: Job[];
  tasks: Task[];
  failed?: number;
  queued?: number;
  health?: Record<string, string>;
  storage?: string;
  studies?: number;

  errors: string[];
};
export const empty: Data = {
  accounts: [],
  events: [],
  versions: [],
  held: [],
  jobs: [],
  tasks: [],
  errors: [],
};

type Stats = {
  load?: import("../shared/ClinicalCharts").Sample[];
  outcomeTotal?:number;
  outcomes?: import("../shared/ClinicalCharts").Segment[];
  queued: number;
  failed: number;
  studies: number;
  bytes: number;
  duration: number | null;
  wait: number | null;
  edited: number | null;
  gpu: number | null;
  service: string;
  pacs: string;
  running: number;
};
type Sync = { at?: string; created?: number; updated?: number };
type Backup = {
  id: string;
  time: string;
  verified: string | null;
  bytes: number;
  simulated: boolean;
};
export function backupStatus(backup?: Backup) {
  if (!backup) return "No backups";
  if (backup.simulated) return backup.verified ? "Simulated · Verified" : "Simulated · Failed";
  return backup.verified ? "Verified" : "Completed";
}
type User = {
  id: string;
  username: string;
  email: string;
  name: string;
  department: string;
  title: string;
  login: string;
  self: boolean;
  unprovisioned: boolean;
  role: Role | null;
  active: boolean;
  activity: { action: string; created_at: string }[] | null;
};
type Snapshot = {
  stats: Stats;
  accounts: User[];
  jobs: Job[];
  held: Job[];
  backups: Backup[];
  hrm: Sync;
  configured: boolean;
  tasks: Task[];
  versions: Version[];
};
type Log = {
  is_study: boolean;
  id: string;
  actor: string;
  time: string;
  event: string;
  target: string;
  result: string;
  reason?: string;
  recovery?: string;
  role?: string;
};
export const clock = (t: string) =>
  new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const stamp = (t?: string) =>
  t
    ? new Date(t).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const seconds = (n?: number | null) => (n == null ? "—" : Math.round(n) + " s");
export async function readEvents(before = "", target = "") {
  const params = new URLSearchParams();
  if (before) params.set("before", before);
  if (target) params.set("target", target);
  const logs = await request<Log[]>("/admin/events?" + params);
  return logs.map((l) => ({
    id: l.id,
    isStudy: l.is_study,
    user: l.actor,
    time: l.time,
    event: l.event,
    target: l.target,
    details: [
      ["Result", l.result ?? "OK"],
      ...(l.event === "RECOVERY_REQUESTED" ? [["Request ID", l.id]] : []),
      ...(l.role ? [["Role", l.role]] : []),
      ...(l.reason ? [["Reason", l.reason]] : []),
      ...(l.recovery ? [["Recovery database", l.recovery]] : []),
    ],
  }));
}
export async function loadAdmin(): Promise<Data> {
  const d = await request<Snapshot>("/admin/overview");
  return {
    ...d,
    errors: [],
    events: [],
    failed: d.stats.failed,
    queued: d.stats.queued,
    studies: d.stats.studies,
    storage: (d.stats.bytes / 1048576).toFixed(1) + " MB",
    health: { "Running jobs": String(d.stats.running) },
    jobs: d.jobs.map((j) => ({ ...j, time: stamp(j.time) })),
    versions: d.versions.map((v) => ({
      ...v,
      date: v.date ? stamp(v.date) : undefined,
      architecture: v.architecture ?? "—",
    })),
    accounts: d.accounts.map((u) => ({
      id: u.id,
      self: u.self,
      unprovisioned: u.unprovisioned,
      name: u.name,
      email: u.email || u.username || u.id,
      department: u.department || "—",
      title: u.title,
      roleCode: u.role ?? "Unassigned",
      role: u.role ? (roles[u.role]?.label ?? u.role) : "Not assigned",
      status: !u.active ? "Locked" : u.role ? "Active" : "Missing a role",
      last: stamp(u.activity?.[0]?.created_at),
      login: stamp(u.login),
      activity: u.activity?.map((a) => [a.action, stamp(a.created_at)]),
    })),
  };
}
export const enabled = (m: Version) => /^(active|enabled|deployed)$/i.test(m.status);
export const attention = (a: Account) => a.status !== "Active";
export type Page =
  | "Home"
  | "Ops dashboard"
  | "Accounts"
  | "Model versions"
  | "Quarantine & backups"
  | "Audit log"
  | "My schedule";
export type Props = {
  data: Data;
  go: (page: Page, item?: string) => void;
  item?: string;
  name: string;
};
