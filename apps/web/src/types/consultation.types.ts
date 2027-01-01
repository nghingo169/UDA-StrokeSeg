export type ConsultationStatus =
  | "DRAFT"
  | "PENDING_ASSIGNMENT"
  | "ASSIGNED"
  | "SCHEDULED"
  | "WAITING"
  | "LIVE"
  | "AWAITING_CONCLUSION"
  | "COMPLETED"
  | "FINALIZED"
  | "CANCELLED"
  | "ENDED_WITHOUT_CONSENSUS";

export type LifecyclePhase = "initialization" | "assignment" | "active" | "closure";
export type RoleInSession = "Chair" | "Member" | "Requester";
export type MemberPresence = "INVITED" | "IN_LOBBY" | "IN_ROOM" | "LEFT";
export type AgreementWithAI =
  | "Agree"
  | "Partial"
  | "Disagree"
  | "Agree with AI mask"
  | "Adjust mask"
  | "Need further review"
  | "Abstain / insufficient context"
  | "Recommend thrombectomy"
  | "Recommend thrombolysis"
  | "Defer / insufficient context"
  | "";
export type ClinicalRole = "radiologist" | "physician" | "hod" | "it";

export function sameClinician(
  actor: { id: string; username: string; employeeId: string },
  person: { user_id?: string; username?: string; employee_id?: string } | null | undefined,
): boolean {
  if (!person) return false;
  const userId = String(person.user_id || "");
  const username = String(person.username || "")
    .trim()
    .toLowerCase();
  const employeeId = String(person.employee_id || "").trim();
  return (
    (userId !== "" && userId === actor.id) ||
    (username !== "" && username === actor.username.trim().toLowerCase()) ||
    (employeeId !== "" && employeeId === actor.employeeId)
  );
}

export interface ConsultationViewport {
  layout?: "single" | "triple";
  sequence?: number;
  slice: number;
  zoom: number;
  pan_x: number;
  pan_y: number;
}

export type OutlineOpinion = "Agree" | "Partially agree" | "Disagree";

export interface ConsultationMember {
  user_id: string;
  username: string;
  display_name: string;
  employee_id?: string;
  initials: string;
  role_in_session: RoleInSession;
  department?: string;
  presence: MemberPresence;
  joined_at: string | null;
  agreement_with_ai: AgreementWithAI;
  agreement_note: string;
  comments: string;
  individual_mask_id: string | null;
}

export interface DiscussionMessage {
  id: string;
  author: string;
  username: string;
  role_in_session: string;
  employee_id?: string;
  text: string;
  sent_at: string;
}

export interface Consultationession {
  viewport_revision?: number;
  mask_revision?: number;
  mask_pending?: boolean;
  mask_overrides?: Record<string, 0 | 1>;
  reopened?: boolean;
  invitation_status?: "pending" | "declined" | "expired" | "withdrawn";
  accepted_invitation?: boolean;
  declines?: string[];
  inviter?: string;
  department?: string;
  consultation_form?: string;
  meeting_method?: string;
  venue?: string;
  issues?: string;
  case_summary?: Record<string, string | number | null>;
  secretary_id?: string;
  invited?: { user_id: string; display_name: string; department?: string | null }[];
  external?: { id: string; name: string; unit: string }[];
  opinions?: {
    choice?: OutlineOpinion;
    author_id?: string;
    id: string;
    author: string;
    role: string;
    unit?: string;
    recorded_by?: string;
    sent_at: string;
    text: string;
  }[];
  id: string;
  study_id: string;
  study_priority?: string;
  status: ConsultationStatus;
  lifecycle_phase?: LifecyclePhase;
  trigger_reason: string;
  requested_by_id?: string | null;
  lead_chair_id: string;
  conclusion?: string;
  digital_signature?: string | null;
  signed_by?: string | null;
  signed_at?: string | null;
  consensus_notes: string;
  consensus_mask_id: string | null;
  members: ConsultationMember[];
  agreements: Record<string, { agreement: string; note: string }>;
  attendance?: Array<{
    username: string;
    employee_id: string;
    display_name: string;
    media_role: string;
    joined_at: string;
  }>;
  discussion?: DiscussionMessage[];
  started_at: string | null;
  ended_at: string | null;
  scheduled_at?: string | null;
  scheduled_end_at?: string | null;
  created_at: string | null;
  viewport: ConsultationViewport;
}

export type MeetingDevices = ReadonlyMap<string, { mic: boolean; camera: boolean }>;

export interface LiveKitJoinPayload {
  url: string;
  token: string;
  room: string;
  role: "chair" | "member";
}

export const CLOSED_CONSULTATION_STATUSES: ConsultationStatus[] = [
  "FINALIZED",
  "COMPLETED",
  "CANCELLED",
  "ENDED_WITHOUT_CONSENSUS",
];

export function displayTriggerReason(reason: string): string {
  const known: Record<string, string> = {
    "Mismatch lâm sàng - hình ảnh không tương thích, nguy cơ xuất huyết cao":
      "Clinical–imaging mismatch, high hemorrhagic transformation risk",
  };
  if (known[reason]) return known[reason];
  if (!reason.trim() || reason.trim().toLowerCase() === "xxss") {
    return "Clinical–imaging mismatch requiring panel review";
  }
  return reason;
}

export function ConsultationStatusLabel(status: ConsultationStatus | string): string {
  switch (status) {
    case "PENDING_ASSIGNMENT":
      return "Waiting for chair";
    case "ASSIGNED":
      return "Assigned";
    case "SCHEDULED":
      return "Scheduled";
    case "WAITING":
      return "In lobby";
    case "LIVE":
      return "Live";
    case "AWAITING_CONCLUSION":
      return "Awaiting conclusion";
    case "COMPLETED":
    case "FINALIZED":
      return "Finalized";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
}
