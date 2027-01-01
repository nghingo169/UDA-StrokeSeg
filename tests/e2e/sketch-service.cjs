// @ts-check
/** @typedef {import("../../apps/web/src/types/consultation.types").Consultationession} Session */
/** @typedef {import("../../apps/web/src/types/consultation.types").ConsultationMember} Member */
/** @typedef {import("../../apps/web/src/hooks/useStudies").ApiStudyRecord} Study */
/** @typedef {{read:(path:string)=>unknown}} SketchService */
/** @param {string} initials @param {string} display_name @param {Member["role_in_session"]} role_in_session @returns {Member} */
function person(initials, display_name, role_in_session) {
  return {
    user_id: initials,
    username: initials,
    display_name,
    initials,
    role_in_session,
    presence: "IN_ROOM",
    joined_at: null,
    agreement_with_ai: "",
    agreement_note: "",
    individual_mask_id: null,
    comments: "",
  };
}
const requester = person("TMK", "Dr. Tran Minh Khoa", "Requester");
const chair = person("NTH", "Dr. Nguyen Thanh Ha", "Chair");
const physician = person("LHA", "Dr. Le Hoang Anh", "Member");
const member = person("NVH", "Dr. Nguyen Van Hai", "Member");
const invitee = person("NW", "Dr. Noah Williams", "Member");
const actors = {
  radiologist: requester,
  physician,
  hod: chair,
  it: { user_id: "KT", display_name: "Kim Tran", initials: "KT", username: "KT" },
};
const { fixtures, depth, size } = require("./ui-series.cjs");
const caseData = [
  { id: "STU-2026-0042", patient: "Nguyễn Văn An", age: 58, sex: "M", nihss: 17, territory: "MCA", volume: 6.68, side: "Left hemisphere", clusters: 2, status: "Critical" },
  { id: "STU-2026-0041", patient: "Lê Hoàng Huy", age: 64, sex: "M", nihss: 11, territory: "PCA", volume: 4.12, side: "Right hemisphere", clusters: 1, status: "SignedOff" },
  { id: "STU-2026-0039", patient: "Võ Minh Tâm", age: 71, sex: "F", nihss: 8, territory: "ACA", volume: 2.84, side: "Left hemisphere", clusters: 3, status: "SignedOff" },
  { id: "STU-2026-0038", patient: "Đỗ Hoài Nam", age: 53, sex: "M", nihss: 14, territory: "MCA", volume: 9.36, side: "Right hemisphere", clusters: 2, status: "SignedOff" },
  { id: "STU-2026-0036", patient: "Trần Gia Bảo", age: 62, sex: "F", nihss: 6, territory: "ACA", volume: 1.92, side: "Left hemisphere", clusters: 1, status: "SignedOff" },
];
/** @type {Record<string, Study>} */
const studiesById = Object.fromEntries(
  caseData.map((item, index) => {
    const series = fixtures[item.id];
    return [
      item.id,
      {
        ...item,
        series_urls: series.urls,
        series_depth: depth,
        signed: `2026-12-26T${String(8 + index).padStart(2, "0")}:14`,
        signer: requester.display_name,
        report_version: index + 1,
      },
    ];
  }),
);
const study = studiesById["STU-2026-0042"];
/** @type {Study} */
const pending = {
  id: "AIS-2022-0126",
  patient: "BN-0126",
  age: 82,
  sex: "F",
  nihss: 20,
  territory: "MCA",
  status: "Critical",
  received: "2026-12-26T07:52",
};
/** @param {Session["status"]} status @param {Study} [caseStudy] @param {string} [id] @returns {Session} */
function consultation(status, caseStudy = study, id = "CON-1226-001") {
  const waiting = status === "PENDING_ASSIGNMENT",
    started = ["LIVE", "AWAITING_CONCLUSION", "FINALIZED"].includes(status);
  const active = status === "LIVE";
  const finished = status === "FINALIZED";
  const memberPresence = started ? "IN_ROOM" : "INVITED";
  const members =
    waiting
      ? [{ ...requester, presence: "INVITED", joined_at: null }]
      : [
          { ...requester, role_in_session: started ? "Member" : "Requester", presence: memberPresence, joined_at: started ? "2026-12-26T14:30:00Z" : null, agreement_with_ai: started ? "Agree" : "", agreement_note: started ? "Imaging and clinical findings are concordant." : "" },
          { ...chair, presence: memberPresence, joined_at: started ? "2026-12-26T14:31:00Z" : null, agreement_with_ai: started ? "Partial" : "", agreement_note: started ? "Review the posterior margin on DWI before sign-off." : "" },
          { ...physician, presence: memberPresence, joined_at: started ? "2026-12-26T14:32:00Z" : null, agreement_with_ai: started ? "Agree" : "", agreement_note: started ? "Clinical presentation supports the proposed territory." : "" },
          { ...member, presence: active ? "IN_LOBBY" : memberPresence, joined_at: active ? null : started ? "2026-12-26T14:33:00Z" : null, agreement_with_ai: "" },
        ];
  const mask_overrides = {};
  if (active) {
    for (let z = 11; z <= 13; z++)
      for (let y = 44; y <= 47; y++)
        for (let x = 45; x <= 49; x++) {
          if (Math.hypot(x - 47, y - 45.5, (z - 12) * 1.4) <= 2.7)
            mask_overrides[String((z * size + y) * size + x)] = 1;
        }
  }
  const startedAt = "2026-12-26T14:30:00Z";
  const endedAt = "2026-12-26T15:20:00Z";
  const conclusion = finished
    ? "Findings:\nSmall left MCA territory lesion on the synthetic DWI series. No hemorrhagic transformation is represented in this demo case.\n\nImpression:\nPanel review supports the radiologist's adjusted draft mask.\n\nAction items:\nContinue the documented stroke pathway. Repeat imaging timing remains a treating-team decision."
    : undefined;
  const finalConclusion = conclusion || "";
  return {
    id,
    study_id: caseStudy.id,
    status,
    case_summary: {
      patient: caseStudy.patient || "",
      age: caseStudy.age ?? null,
      sex: caseStudy.sex || "",
      department: "Neurology",
      room: status === "PENDING_ASSIGNMENT" ? "—" : "304",
      bed: status === "PENDING_ASSIGNMENT" ? "—" : "12",
      nihss: caseStudy.nihss ?? null,
      territory: caseStudy.territory || "",
      volume: caseStudy.volume ?? null,
      side: caseStudy.side || "",
      clusters: caseStudy.clusters ?? null,
    },
    created_at: "2026-12-26T09:12:00Z",
    scheduled_at: status === "ASSIGNED" ? "2026-12-26T14:30:00Z" : null,
    scheduled_end_at: status === "ASSIGNED" ? "2026-12-26T15:30:00Z" : null,
    started_at: started ? startedAt : null,
    ended_at: started && !active ? endedAt : null,
    requested_by_id: requester.user_id,
    lead_chair_id: waiting ? "" : chair.user_id,
    members,
    secretary_id: waiting ? undefined : physician.user_id,
    trigger_reason:
      status === "PENDING_ASSIGNMENT"
        ? "Clinical-imaging mismatch requires an urgent multidisciplinary review."
        : status === "FINALIZED"
          ? "Review of the adjusted mask boundary and treatment timing."
          : "Clinical-imaging mismatch with a borderline treatment window.",
    consultation_form: "Inter-department",
    meeting_method: "Remote",
    venue: "UDA Stroke Service",
    issues: "Review lesion extent, imaging confidence, and the next clinical step.",
    consensus_notes: finalConclusion,
    consensus_mask_id: null,
    agreements: Object.fromEntries(
      members.filter((person) => person.agreement_with_ai).map((person) => [
        person.user_id,
        { agreement: person.agreement_with_ai, note: person.agreement_note },
      ]),
    ),
    attendance: started
      ? members
          .filter((person) => person.presence === "IN_ROOM")
          .map((person, index) => ({
            username: person.username,
            employee_id: person.user_id,
            display_name: person.display_name,
            media_role: index === 0 ? "host" : "participant",
            joined_at: `2026-12-26T14:${String(30 + index).padStart(2, "0")}:00Z`,
          }))
      : [],
    discussion: started
      ? [
          { id: `${id}-msg-1`, author: chair.display_name, username: chair.username, role_in_session: "Chair", text: "Please compare the DWI edge with the ADC series before we close.", sent_at: "2026-12-26T14:32:00Z" },
          { id: `${id}-msg-2`, author: requester.display_name, username: requester.username, role_in_session: "Requester", text: "The central boundary is consistent across the reviewed slices.", sent_at: "2026-12-26T14:34:00Z" },
          { id: `${id}-msg-3`, author: physician.display_name, username: physician.username, role_in_session: "Member", text: "Clinical findings support the proposed territory; I have submitted my assessment.", sent_at: "2026-12-26T14:36:00Z" },
        ]
      : [],
    opinions: started
      ? [
          { id: `${id}-op-1`, author: requester.display_name, role: "Requester", sent_at: "2026-12-26T14:33:00Z", text: "The DWI boundary is consistent across the reviewed slices." },
          { id: `${id}-op-2`, author: physician.display_name, role: "Member", unit: "Stroke Medicine", sent_at: "2026-12-26T14:35:00Z", text: "The clinical presentation supports the proposed territory." },
          { id: `${id}-op-3`, author: "Dr. Mai Tran", role: "External participant", unit: "UDA Referral Center", recorded_by: `${chair.display_name} · Chair`, sent_at: "2026-12-26T14:36:00Z", text: "Please document the posterior boundary for follow-up review." },
        ]
      : [],
    external: active || finished
      ? [{ id: `${id}-ext-1`, name: "Dr. Mai Tran", unit: "UDA Referral Center" }]
      : [],
    invited: active
      ? [{ user_id: invitee.user_id, display_name: invitee.display_name }]
      : [],
    viewport: { layout: "triple", sequence: 0, slice: 12, zoom: 1, pan_x: 0, pan_y: 0 },
    mask_revision: active ? 1 : 0,
    mask_overrides,
    conclusion,
    signed_by: finished ? chair.display_name : undefined,
    signed_at: finished ? "2026-12-26T15:28:00Z" : undefined,
    digital_signature: finished ? "fixture-signature" : null,
  };
}
// Convert the two polylines on the exported 15…135 percentage scale.
const load = [84, 89, 87, 72, 53, 34, 36, 51, 63, 72, 79, 84, 87].map((y, i) => ({
  label: i % 2 ? "" : String(i * 2).padStart(2, "0") + ":00",
  first: Math.round((135 - y) / 1.2),
  second: Math.round((135 - [99, 103, 93, 48, 29, 33, 51, 63, 72, 87, 94, 99, 101][i]) / 1.2),
}));
function demoSessions() {
  return [
    consultation("LIVE", studiesById["STU-2026-0042"], "CON-1226-001"),
    consultation("PENDING_ASSIGNMENT", studiesById["STU-2026-0041"], "CON-1226-002"),
    consultation("ASSIGNED", studiesById["STU-2026-0039"], "CON-1226-003"),
    consultation("AWAITING_CONCLUSION", studiesById["STU-2026-0038"], "CON-1226-004"),
    consultation("FINALIZED", studiesById["STU-2026-0036"], "CON-1226-005"),
  ];
}

function invitation(status, id) {
  const common = {
    id,
    study_id: "",
    status: "LIVE",
    members: [],
    trigger_reason: "",
    lead_chair_id: "",
    created_at: "2026-12-26T13:00:00Z",
    scheduled_at: "2026-12-26T16:00:00Z",
    consultation_form: "Inter-department",
    meeting_method: "Remote",
    inviter: chair.display_name,
    department: "Neurology",
  };
  if (status === "accepted")
    return {
      ...consultation("LIVE", study, id),
      accepted_invitation: true,
      inviter: chair.display_name,
      department: "Neurology",
    };
  return { ...common, invitation_status: status };
}

/** @param {boolean} empty @param {Session["status"]} [status] @param {string} [role] @returns {SketchService} */
function mockWorkspace(empty, status = "LIVE", role = "radiologist") {
  const session = consultation(status);
  const coreSessions = empty ? [] : status === "LIVE" ? demoSessions() : [session];
  const invitationRows =
    empty || !["radiologist", "physician"].includes(role)
      ? []
      : [
          invitation("pending", "CON-1226-006"),
          invitation("accepted", "CON-1226-007"),
          invitation("declined", "CON-1226-008"),
          invitation("expired", "CON-1226-009"),
          invitation("withdrawn", "CON-1226-010"),
        ];
  const directory = [requester, chair, physician, member, invitee].map((person) => ({
    ...person,
    id: person.user_id,
    role:
      person === physician
        ? "physician"
        : person === chair
          ? "hod"
          : "radiologist",
  }));
  const listSessions =
    role === "hod"
      ? coreSessions.map((item) =>
          item.id === "CON-1226-001" ? { ...item, declines: ["Dr. Priya Shah"] } : item,
        )
      : coreSessions;
  /** @type {Record<string,unknown>} */
  const routes = {
    studies: empty ? [] : [pending],
    "studies/signed": empty ? [] : Object.values(studiesById),
    consultation: [...listSessions, ...invitationRows],
    users: directory,
    "governance/overview": {
      cases: empty
        ? []
        : [{ ...pending, progress: "overdue", assignee: "Dr. Ravi Menon", waitingMinutes: 102 }],
      roster: empty
        ? []
        : [
            {
              staffId: "LM",
              name: "Dr. Lena Morgan",
              status: "On shift",
              role: "Radiologist",
              openCases: 31,
            },
          ],
      criticalLimit: 0,
      metrics: { active_cases: empty ? 0 : 1, overdue: empty ? 0 : 1 },
      leave: [],
    },
    "governance/escalations": [],
    "admin/overview": {
      stats: {
        queued: empty ? 0 : 219,
        failed: empty ? 0 : 6,
        running: 12,
        bytes: 0,
        wait: 540,
        edited: 22,
        service: "Running",
        pacs: "Not connected",
        load: empty ? [] : load,
        outcomeTotal: 246,
        outcomes: empty
          ? []
          : [
              { label: "Succeeded", value: 94 },
              { label: "Manual reading", value: 4 },
              { label: "Failed", value: 2 },
            ],
      },
      accounts: empty
        ? []
        : [{ id: "PR", name: "Dr. Priya Rao", department: "Neurology", active: true }],
      jobs: empty
        ? []
        : [{ id: "AIS-2022-0141", reason: "Timed out after 180 s", time: "2026-12-26T07:12" }],
      held: [],
      versions: empty ? [] : [{ id:"v2.2", name: "v2.2", ready:true,status: "Inactive", architecture: "—" }],
      tasks: [],
      backups: empty?[]:[{id:"backup",time:"2026-12-26T02:00",verified:"2026-12-26T02:00",simulated:false,bytes:0}],
    },
    "admin/events": [],
  };
  for (const [studyId, item] of Object.entries(studiesById)) {
    routes["studies/" + studyId] = item;
    routes["series/" + studyId] = fixtures[studyId].metadata;
  }
  for (const item of coreSessions) {
    routes["consultation/" + item.id] = item;
    routes["consultation/" + item.id + "/join"] = { session: item, livekit: null };
    routes["consultation/" + item.id + "/candidates"] = {
      signed: true,
      clinicians: directory,
    };
    routes["consultation/" + item.id + "/invitation-response"] = {
      ...item,
      accepted_invitation: true,
    };
  }
  for (const item of invitationRows) {
    if (!item.invitation_status) continue;
    routes["consultation/" + item.id + "/invitation-response"] = {
      ...consultation("LIVE", study, item.id),
      accepted_invitation: true,
    };
  }
  return { read: (path) => routes[path] ?? [] };
}
module.exports = { mockWorkspace, actors, consultation };
