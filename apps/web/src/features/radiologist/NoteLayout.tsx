import type { ReactNode } from "react";
import { findingNeedsReview, NOTE_SECTIONS, type NoteSection } from "./diagnosticReport";
import "./note-layout.css";

type Field = [key: string, caption?: string];
type Group = { title?: string; fields: Field[]; add?: [string, string] };
type Block = { title: string; section: NoteSection; groups: Group[] };
const blocks: Block[] = [
  { title: "1. Detection", section: "Findings", groups: [
    { fields: [
      ["Lesion"], ["Right hemisphere"], ["Left hemisphere"], ["Deep structures"],
      ["Posterior fossa"], ["Ventricles, sulci, cisterns"], ["Skull base, orbits, sinuses"],
      ["Vessels, hemorrhage"], ["Vessels"], ["Hemorrhage"], ["Other findings"],
    ], add: ["Other findings", "incidental finding"] },
  ] },
  { title: "2. Description", section: "Findings", groups: [
    { fields: [
      ["Location"], ["Number", "Number, volume"], ["Core & score", "Volume, score"],
      ["Size"], ["Diffusion", "Structure, DWI/ADC"],
      ["Structure"], ["FLAIR"], ["Margins"], ["Enhancement"],
    ] },
    { title: "Effect on adjacent structures", fields: [["Invasion"], ["Mass effect"]] },
  ] },
  { title: "3. Diagnosis", section: "Impression", groups: [
    { fields: [
      ["Diagnosis", "Disease"], ["Complications", "Complication"], ["Stage", "Stage, severity"],
      ["Severity"], ["Differential diagnosis", "Differential"],
    ], add: ["Differential diagnosis", "differential"] },
    { title: "Supporting evidence", fields: [["Supporting evidence", "Imaging"]] },
  ] },
  { title: "4. Decision", section: "Recommendation", groups: [
    { title: "Further investigations", fields: [["Clinical"], ["Imaging"], ["Lab tests"], ["Further investigations"]],
      add: ["Further investigations", "investigation"] },
    { title: "Next actions", fields: [["Intervention"], ["Consultation"], ["Follow-up"], ["Action"]],
      add: ["Action", "action"] },
  ] },
];

export function noteLine(line: string, section: NoteSection) {
  const marker = line.match(/^\s*•\s*/)?.[0] ?? "";
  const content = line.slice(marker.length);
  const divider = content.indexOf(":");
  const label = content.slice(0, divider).trim();
  if (divider > 0 && (section === "Findings" || blocks.some(block =>
    block.section === section && block.groups.some(group => group.fields.some(([key]) => key === label))))) {
    return { prefix: marker + label + ": ", label, value: content.slice(divider + 1).trimStart() };
  }
  return { prefix: marker, label: "", value: content };
}

export type NoteRow = { section: NoteSection; index: number; key: string; caption: string; value: string; missing?: boolean };
type Sections = Record<NoteSection, string>;
type Props = {
  note: Sections;
  renderEdit?: (row: NoteRow) => ReactNode;
  add?: (section: NoteSection, key: string, caption: string) => ReactNode;
};

function rowKey(section: NoteSection, label: string, value: string, index: number) {
  if (label) return label;
  if (section === "Impression") {
    if (!index) return "Diagnosis";
    if (/^(Early hyperacute|Acute signal|True restricted|Subacute pattern|Chronic pattern|Stage cannot|Signal pattern)/i.test(value)) return "Stage";
    if (/^(Hemorrhage|Intracranial hemorrhage|No hemorrhage)/i.test(value)) return "Complications";
    return "Impression";
  }
  if (section === "Recommendation") {
    if (/^Correlate with NIHSS/i.test(value)) return "Clinical";
    if (/^Obtain (DWI|ADC)/i.test(value)) return "Imaging";
    if (/^Urgent stroke team/i.test(value)) return "Consultation";
  }
  return section;
}

export function NoteLayout({ note, renderEdit, add }: Props) {
  const rows = NOTE_SECTIONS.flatMap(section => note[section] ? note[section].split("\n").map((line, index) => {
    const {label, value} = noteLine(line, section);
    const key = rowKey(section, label, value, index);
    return { section, index, key, caption: key, value };
  }) : []);
  const render = (row: NoteRow) => (
    <div className="note-fact" data-field={row.key} data-recorded={!row.missing} key={row.section + row.index}>
      {renderEdit ? renderEdit(row) : <div className="note-pair"><span>{row.caption}</span><span>{row.value}</span></div>}
    </div>
  );
  const known = new Set(blocks.flatMap(block => block.groups.flatMap(group =>
    group.fields.map(([key]) => block.section + key))));
  return <div className="note-layout">
    {blocks.map(({title, section, groups}, position) => {
      const source = rows.filter(row => row.section === section);
      const extras = source.filter(row => !known.has(section + row.key));
      const content = groups.map(({title: heading, fields, add: action}, i) => {
        const items = fields.flatMap(([key, caption = key]) =>
          source.filter(row => row.key === key).map(row => render({...row, caption})));
        if (!renderEdit && position === 0 && i === 0) {
          items.unshift(...rows.filter(row => row.section === "Technique").map(render));
        }
        if (position !== 1 && i === (section === "Impression" ? 0 : groups.length - 1)) items.push(...extras.map(render));
        if (!items.length && !(action && add)) return null;
        return <div key={i}>
          {heading && <h4>{heading}</h4>}
          {items}
          {action && add?.(section, ...action)}
        </div>;
      });
      if (!content.some(Boolean)) return null;
      return <section key={title}>
        <h3>{title}</h3>
        {content}
      </section>;
    })}
  </div>;
}

export function needsReview(row: NoteRow) {
  return row.missing || findingNeedsReview(row.value) || /not (read|determined|recorded|confirmed)|pending review|suspected/i.test(row.value);
}

export function ClinicalNoteText({text}: {text?: string}) {
  if (!text?.trim()) return <p>No signed note recorded.</p>;
  const parts = text.replace(/\r\n?/g, "\n").split(/^(Technique|Findings|Impression|Recommendation):[ \t]*/gm);
  if (parts.length === 1 || parts[0].trim()) return <div className="note-history">{text}</div>;
  const note: Sections = {Technique:"", Findings:"", Impression:"", Recommendation:""};
  for (let i = 1; i < parts.length; i += 2) {
    const section = parts[i] as NoteSection;
    note[section] = [note[section], parts[i+1].trim()].filter(Boolean).join("\n");
  }
  return <NoteLayout note={note}/>;
}

export function NoteMetrics({original, volume, clusters, territory, shared}: {
  original?: number; volume?: number; clusters?: number; territory: string; shared?: boolean;
}) {
  const format = (value?: number) => value == null ? "Unavailable" : value.toFixed(2) + " mL";
  return <dl className="note-metrics" aria-label="Lesion measurements">
    <div><dt>Original mask</dt><dd className="clinical-volume">{format(original)}</dd></div>
    <div><dt>{shared ? "Shared mask" : "Edited mask"}</dt><dd>{format(volume)}</dd></div>
    <div><dt>Clusters</dt><dd>{clusters ?? "Unavailable"}</dd></div>
    <div><dt>Territory</dt><dd>{territory}</dd></div>
  </dl>;
}