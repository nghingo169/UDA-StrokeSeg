import type { IconName, Role, RoleProfile, SubPage } from "../types/workspace";

export const roles: Record<Role, RoleProfile> = {
  radiologist: {
    label: "Radiologist",
    short: "Radiology",
    title: "Reading workspace",
    initials: "RA",
  },
  physician: {
    label: "Stroke physician",
    short: "Stroke physician",
    title: "Clinical results",
    initials: "SP",
  },
  hod: { label: "Head of department", short: "HoD", title: "Clinical oversight", initials: "HD" },
  it: { label: "IT administrator", short: "IT admin", title: "System operations", initials: "IT" },
};

// ASSUMPTION: the standing Chairman who may open an emergency room for a Critical study
// without HoD assignment is a Stroke physician. Confirm with the spec and change here.
export const STANDING_CHAIR_ROLE: Role = "physician";

export const navByRole: Record<Role, { icon: IconName; label: string }[]> = {
  radiologist: [
    { icon: "grid", label: "Worklist" },
    { icon: "file", label: "Report" },
    { icon: "people", label: "Consultation" },
  ],
  physician: [
    { icon: "activity", label: "Dashboard" },
    { icon: "file", label: "Cases" },
    { icon: "people", label: "Consultation" },
  ],
  hod: [
    { icon: "activity", label: "Clinical overview" },
    { icon: "sliders", label: "Assignment & escalation" },
    { icon: "people", label: "Reviewer roster" },
    { icon: "monitor", label: "Consultation rooms" },
    { icon: "shield", label: "Model approval" },
  ],
  it: [
    { icon: "activity", label: "Ops dashboard" },
    { icon: "alert", label: "Quarantine" },
    { icon: "file", label: "Audit log" },
    { icon: "monitor", label: "PACS & sites" },
    { icon: "shield", label: "Hospital directory" },
    { icon: "layers", label: "Model registry" },
    { icon: "database", label: "Backups" },
  ],
};

export const subPages: Record<Role, SubPage[]> = {
  radiologist: [
    {
      eyebrow: "Radiologist",
      title: "Report",
      description: "Released reports are locked.",
      action: "Export PDF",
      actionIcon: "download",
      columns: ["Report", "Study", "Status", "Signed"],
      rows: [],
    },
    {
      eyebrow: "Consultation",
      title: "Consultation",
      description: "Rooms you requested or were invited to.",
      action: "Request a room",
      columns: ["Session", "Study", "Participants", "Status", "Last activity"],
      rows: [],
    },
  ],
  physician: [
    {
      eyebrow: "Stroke physician",
      title: "Cases",
      description: "Signed-off studies and the treatment decisions you logged against them.",
      action: "Export summary",
      actionIcon: "download",
      columns: ["Study", "Treatment", "System usefulness", "Feedback", "Updated"],
      rows: [],
    },
    {
      eyebrow: "Consultation",
      title: "Consultation",
      description: "Rooms you are invited to. Only radiologists can request a room.",
      action: "Join live room",
      columns: ["Session", "Study", "Chairman", "Status", "Last activity"],
      rows: [],
    },
  ],
  hod: [
    {
      eyebrow: "Governance",
      title: "Assignment & escalation",
      description:
        "Who reads which study, and who is alerted when a read runs late. Analysis SLA is fixed at 180 s.",
      action: "Save policy",
      actionIcon: "check",
      columns: ["Rule", "Current setting", "Applies to", "Escalate after", "Notify"],
      rows: [],
    },
    {
      eyebrow: "Governance",
      title: "Reviewer roster",
      description: "",
      action: "Add from HRM directory",
      columns: [],
      rows: [],
    },
    {
      eyebrow: "Consultation",
      title: "Consultation rooms",
      description: "",
      action: "Assign room",
      columns: [],
      rows: [],
    },
    {
      eyebrow: "Governance",
      title: "Model approval",
      description:
        "Clinical gate for candidate models. Import, technical gate, activation and rollback stay with IT.",
      action: "Review evidence",
      actionIcon: "file",
      columns: ["Version", "Technical gate (IT)", "Clinical gate (HoD)", "Deployment"],
      rows: [],
    },
  ],
  it: [
    {
      eyebrow: "Operations",
      title: "Quarantine",
      description: "Validation and processing failures held out of the worklist.",
      action: "Export incidents",
      actionIcon: "download",
      columns: ["Incident", "Technical reason", "Task", "Received", "Fallback"],
      rows: [],
    },
    {
      eyebrow: "Operations",
      title: "Audit log",
      description: "Database audit events. This view is read-only.",
      action: "Export log",
      actionIcon: "download",
      columns: ["Time", "Event", "Actor", "Object", "Result"],
      rows: [],
    },
    {
      eyebrow: "Operations",
      title: "PACS & sites",
      description: "PACS node status is not exposed by the connected database API.",
      action: "Test connection",
      actionIcon: "refresh",
      columns: ["Node", "AE title", "Endpoint", "Last C-ECHO", "Status"],
      rows: [],
    },
    {
      eyebrow: "Identity",
      title: "Hospital directory",
      description:
        "Active users and role assignments from the connected hospital directory. SSO synchronization status is not exposed.",
      action: "Sync now",
      actionIcon: "refresh",
      columns: ["HRM group", "Maps to role", "Accounts", "Last sync", "Status"],
      rows: [],
    },
    {
      eyebrow: "Models",
      title: "Model registry",
      description: "Model versions recorded in the database. Package import and approval controls are not exposed by the API.",
      action: "Import package",
      columns: ["Version", "Architecture", "SHA-256", "Technical gate", "Clinical gate", "Deployment"],
      rows: [],
    },
    {
      eyebrow: "Operations",
      title: "Backups",
      description: "Backup status and retention are not exposed by the connected database API.",
      action: "Back up now",
      columns: ["Resource", "Usage", "Last backup", "Integrity", "Retention"],
      rows: [],
    },
  ],
};
