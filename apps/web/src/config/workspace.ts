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
    { icon: "grid", label: "Home" },
    { icon: "activity", label: "Ops dashboard" },
    { icon: "people", label: "Accounts" },
    { icon: "layers", label: "Model versions" },
    { icon: "database", label: "Quarantine & backups" },
    { icon: "file", label: "Audit log" },
    { icon: "calendar", label: "My schedule" },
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
  it: [],
};
