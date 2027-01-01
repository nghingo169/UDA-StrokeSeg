export const viewports = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [390, 844],
];
export const states = [
  "default",
  "loading",
  "empty",
  "error",
  "long",
  "one",
  "many",
];
export const limits = {
  space: [4, 8, 12, 16, 24, 32, 48, 64, 96],
  tolerance: 1,
  edge: 8,
  page: 24,
  card: 12,
  dialog: 16,
  font: [13, 14, 16, 18, 24],
  weight: [400, 500, 600],
  control: 40,
  touch: 44,
  radius: 6,
  panel: 8,
  border: 1,
  sidebar: 248,
  rail: 400,
  rect: 4,
  gap: 2,
};
export const portals = {
  physician: "physician/PhysicianView",
  hod: "governance/HodPortal",
  it: "admin/AdminPortal",
  radiologist: "radiologist/RadiologistPortal",
};
export const menus = {
  physician: "home worklist cases consultation schedule",
  hod: "home dashboard cases doctors assignment consultation schedule",
  it: "home ops accounts models quarantine audit schedule",
  radiologist: "home worklist reports consultation schedule",
};
export const scroll =
  ".week-table,.table-scroll,.rad-table-scroll,.consult-rail-scroll,[data-ui-scroll]";
export const regions = {
  sidebar: ".rad-nav,.sb",
  content: "main,.main",
  header: "main > header,.rad-page-head",
  toolbar: "[role=toolbar],.toolbar",
  panel:
    ".desk-panel,.consult-rail,#dc-root .app > div > aside,#dc-root aside.rp",
  dialog:
    "[role=dialog],dialog[open],.modal,.dialog,#dc-root .ov > .dlg,#dc-root .ov > :last-child:not(.dlg)",
  footer: "footer,.desk-footer",
  mri: ".cx-image-area,.mri-viewport",
  topbar: ".topbar",
};
export const extras = {
  status: "worklist|View status",
  result: "cases|Open result",
  "org-chart": "doctors|Organization chart",
  leave: "doctors|Leave requests",
  reassign: "cases|Reassign case",
  enable: "models|Enable",
  restore: "quarantine|Request recovery",
  "reading-station": "worklist|Open",
  "sign-off": "worklist|Open|Sign report",
  "assign-chair": "consultation|Assign chair & participants",
  details: "consultation",
  invitation: "consultation|Invitations|@invite",
  notifications: "consultation|Invitations|Notifications",
  join: "consultation|Join consultation",
  room: "consultation|Join consultation|Join meeting|Chat",
  ...Object.fromEntries(
    [
      "Opinions",
      "Opinions|@review",
      "People",
      "End meeting",
      "People|Invite clinician",
      "People|Add external participant",
      "People|Assign as secretary",
      "Opinions|@finalize",
    ].map((v, i) => [
      [
        "opinions",
        "decision",
        "people",
        "end",
        "invite",
        "external",
        "secretary",
        "finalize",
      ][i],
      "consultation|Join consultation|Join meeting|" + v,
    ]),
  ),
  awaiting: "consultation|Finalize consensus",
  minutes: "consultation|View minutes",
  ...Object.fromEntries(
    ["request", "in-person", "emergency-chair", "sent", "duplicate", "duplicate-nonmember"].map(
      (v) => [v, "consultation|Request consultation|@request"],
    ),
  ),
};
export const status = {
  "assign-chair": "PENDING_ASSIGNMENT",
  details: "ASSIGNED",
  awaiting: "AWAITING_CONCLUSION",
  minutes: "FINALIZED",
};
export const dialogs =
  "reassign enable restore sign-off assign-chair invitation end invite external secretary finalize request in-person emergency-chair duplicate duplicate-nonmember".split(
    " ",
  );

// Each exception must name the exact route|viewport|state and its reason.
export const removedKeys: Record<string,string> = {}
export const warningReasons: Record<string,string> = {}
