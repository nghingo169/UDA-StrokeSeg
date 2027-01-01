import type { Consultationession as Session } from "../../types/consultation.types";

export type Field = { key: string; label: string; hint?: string; options?: string[] };
const f = (key: string, label: string, hint?: string, options?: string[]): Field => ({ key, label, hint, options });

// Đúng thứ tự và tên mục theo mẫu "Multidisciplinary consensus report"
export const SECTIONS: { title: string; sub?: string; fields: Field[] }[] = [
  { title: "1. Case information", fields: [
    f("caseId", "Case ID / MRN"), f("ageSex", "Patient age and sex"), f("conferenceAt", "Date and time of conference"),
    f("lastWell", "Date and time of last known well"), f("mriAt", "Time of MRI acquisition"),
    f("symptoms", "Presenting symptoms and NIHSS at admission"),
    f("history", "Relevant history (AF, prior stroke, anticoagulation, prior thrombolysis)"),
    f("otherImaging", "Other imaging (CT, CTA, CTP, MRA) and times") ] },
  { title: "3. MRI findings", sub: "3.1 Sequences reviewed", fields: [
    f("dwi", "DWI and ADC", "Present / absent; lesion location and size"),
    f("flair", "FLAIR", "Hyperintensity, loss of grey-white differentiation"),
    f("gre", "GRE / SWI", "Haemorrhage, microbleeds, haemorrhagic transformation"),
    f("mra", "MRA / CTA (vessels)", "Occlusion or stenosis, site"),
    f("perfusion", "Perfusion (PWI / CTP), if done", "Core, penumbra, mismatch") ] },
  { title: "", sub: "3.2 Interpretation", fields: [
    f("lesion", "Acute ischaemic lesion present?", "", ["Yes", "No", "Equivocal"]),
    f("territory", "Vascular territory", "Anterior / posterior circulation; vessel"),
    f("haemorrhage", "Haemorrhage excluded?", "", ["Yes", "No"]),
    f("mimic", "Imaging mimic or alternative diagnosis"), f("radiology", "Radiology conclusion") ] },
  { title: "4. Neurology assessment", fields: [
    f("syndrome", "Clinical syndrome and NIHSS"), f("clinicalDx", "Clinical diagnosis (ischaemic stroke / TIA / mimic)"),
    f("ivt", "Eligibility for IV thrombolysis", "Eligible / Not eligible; reason"),
    f("evt", "Eligibility for endovascular thrombectomy", "Eligible / Not eligible; reason"),
    f("neurology", "Neurology conclusion") ] },
  { title: "5. Consensus", fields: [
    f("diagnosis", "Agreed diagnosis"), f("treatment", "Agreed treatment decision"),
    f("nextImaging", "Next imaging or investigation"), f("followUp", "Follow-up plan and responsible clinician") ] },
];

export const PEOPLE_COLUMNS = ["Name", "Specialty", "Role (presenter / discussant / decision-maker)"];
export const ISSUE_COLUMNS = ["Issue", "Radiology view", "Neurology view", "How resolved"];
export type Report = { values: Record<string, string>; people: string[][]; issues: string[][] };

const when = (v?: string | null) =>
  v ? new Date(v).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "";

export function initialReport(s: Session, study?: object): Report {
  const c = { ...study, ...s.case_summary } as Record<string, unknown>;
  const text = (v: unknown) => (v == null ? "" : String(v));
  const attended = new Set((s.attendance || []).map((a) => a.username));
  return {
    values: {
      caseId: [s.id, s.study_id].join(" / "),
      ageSex: [c.age, c.sex].map(text).filter(Boolean).join(", "),
      conferenceAt: when(s.started_at || s.scheduled_at),
      symptoms: text(c.current_condition),
    },
    people: [
      ...s.members
        .filter((m) => attended.has(m.username) || m.joined_at)
        .map((m) => [
          m.display_name,
          m.department || "",
          m.role_in_session === "Chair" ? "Decision-maker" : m.role_in_session === "Requester" ? "Presenter" : "Discussant",
        ]),
      ...(s.external || []).map((p) => [p.name, p.unit, "Discussant"]),
    ],
    issues: [["", "", "", ""], ["", "", "", ""]],
  };
}

// Kết luận được lưu dạng text "Nhãn: giá trị" để màn hình khác vẫn đọc được
const indent = (v: string) => v.trim().replace(/\n/g, "\n  ");

export function serializeReport(r: Report): string {
  const lines: string[] = [];
  const add = (label: string, value = "") => value.trim() && lines.push(`${label}: ${indent(value)}`);
  SECTIONS.forEach((s) => s.fields.forEach((x) => add(x.label, r.values[x.key])));
  r.people.forEach((row, i) => row.forEach((v, j) => add(`Participant ${i + 1} - ${PEOPLE_COLUMNS[j]}`, v)));
  r.issues.forEach((row, i) => row.forEach((v, j) => add(`Disagreement ${i + 1} - ${ISSUE_COLUMNS[j]}`, v)));
  return lines.join("\n");
}

export function parseReport(text: string): Report | null {
  const found = new Map<string, string>();
  let last = "";
  for (const line of text.split("\n")) {
    if (line.startsWith("  ") && last) found.set(last, `${found.get(last)}\n${line.slice(2)}`);
    else if (line.includes(": ")) {
      last = line.slice(0, line.indexOf(": "));
      found.set(last, line.slice(last.length + 2));
    }
  }
  if (!found.has("Agreed diagnosis")) return null;
  const table = (prefix: string, columns: string[]) => {
    const rows: string[][] = [];
    found.forEach((value, key) => {
      columns.forEach((column, j) => {
        const match = key.match(new RegExp(`^${prefix} (\\d+) - `));
        if (match && key === match[0] + column) (rows[+match[1] - 1] ??= columns.map(() => ""))[j] = value;
      });
    });
    return rows.filter(Boolean);
  };
  return {
    values: Object.fromEntries(SECTIONS.flatMap((s) => s.fields).map((x) => [x.key, found.get(x.label) || ""])),
    people: table("Participant", PEOPLE_COLUMNS),
    issues: table("Disagreement", ISSUE_COLUMNS),
  };
}