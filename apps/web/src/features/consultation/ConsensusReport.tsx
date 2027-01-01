import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Consultationession as Session } from "../../types/consultation.types";
import { readPrivateDraft, writePrivateDraft } from "../../services/workspaceApi";
import {
  SECTIONS, PEOPLE_COLUMNS, ISSUE_COLUMNS,
  initialReport, parseReport, serializeReport, type Report,
} from "./consensusTemplate.ts";
import "./consensus-report.css";

type Props = {
  session: Session;
  study?: object;
  canEdit: boolean;
  close: () => void;
  review?: () => void;
  onFinalize: (conclusion: string) => void;
};

function Paper({ report, change }: { report: Report; change?: (next: Report) => void }) {
  const cell = (label: string, value: string, set: (v: string) => void, hint = "", options?: string[]) => {
    if (!change) return <span className="cr-text">{value || "—"}</span>;
    if (options)
      return (
        <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
          <option value="">Select</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    return <textarea aria-label={label} rows={1} placeholder={hint} value={value} onChange={(e) => set(e.target.value)} />;
  };
  const grid = (key: "people" | "issues", columns: string[], add: string) => (
    <>
      <table>
        <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {report[key].map((row, i) => (
            <tr key={i}>
              {columns.map((c, j) => (
                <td key={c}>
                  {cell(`${c} ${i + 1}`, row[j], (v) =>
                    change?.({ ...report, [key]: report[key].map((r, n) => (n === i ? r.map((x, m) => (m === j ? v : x)) : r)) }))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {change && (
        <button type="button" className="cr-add" onClick={() => change({ ...report, [key]: [...report[key], columns.map(() => "")] })}>
          {add}
        </button>
      )}
    </>
  );
  return (
    <article className="cr-paper">
      <h1>MULTIDISCIPLINARY CONSENSUS REPORT</h1>
      <p className="cr-subtitle">Acute ischaemic stroke: MRI case conference (Diagnostic Imaging and Neurology)</p>
      {SECTIONS.map((section, index) => (
        <section key={section.sub || section.title}>
          {section.title && <h2>{section.title}</h2>}
          {section.sub && <h3>{section.sub}</h3>}
          <table className="cr-pairs">
            <tbody>
              {section.fields.map((x) => (
                <tr key={x.key}>
                  <th scope="row">{x.label}</th>
                  <td>
                    {cell(x.label, report.values[x.key] || "", (v) =>
                      change?.({ ...report, values: { ...report.values, [x.key]: v } }), x.hint, x.options)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {index === 0 && (<><h2>2. Participants</h2>{grid("people", PEOPLE_COLUMNS, "+ Add participant")}</>)}
        </section>
      ))}
      <h3>5.1 Points of disagreement</h3>
      {grid("issues", ISSUE_COLUMNS, "+ Add issue")}
    </article>
  );
}

export function ConsensusReport({ session: s, study, canEdit, close, review, onFinalize }: Props) {
  const signed = !!s.signed_at || s.status === "FINALIZED" || s.status === "COMPLETED";
  const editable = canEdit && !signed;
  const key = `${s.id}:consensus-report`;
  const [report, setReport] = useState(() => (signed && parseReport(s.conclusion || "")) || initialReport(s, study));
  const [state, setState] = useState<"loading" | "ready" | "failed">(editable ? "loading" : "ready");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (signed) {
      const saved = parseReport(s.conclusion || "");
      if (saved) setReport(saved);
    }
  }, [signed, s.conclusion]);

  useEffect(() => {
    if (!editable) return;
    let active = true;
    readPrivateDraft(key)
      .then((draft) => {
        if (!active) return;
        if (draft?.note) setReport(JSON.parse(draft.note));
        setState("ready");
      })
      .catch(() => active && setState("failed"));
    return () => { active = false; };
  }, [key, editable]);

  const save = async () => {
    try {
      await writePrivateDraft(key, JSON.stringify(report));
      setStatus("Draft saved");
    } catch {
      setStatus("Draft not saved. Keep this page open and try again.");
    }
  };
  useEffect(() => {
    if (!dirty || state !== "ready" || !editable) return;
    const timer = setTimeout(save, 800);
    return () => clearTimeout(timer);
  }, [report, dirty, state, editable]);

  const missing = !report.values.diagnosis?.trim() || !report.values.treatment?.trim();
  const raw = signed && s.conclusion && !parseReport(s.conclusion) ? s.conclusion : "";

  return (
    <div className="cr-page">
      <header className="cr-bar">
        <button type="button" onClick={close}>Back</button>
        <strong>{signed ? "Finalized" : "Awaiting conclusion"} · {s.id}</strong>
        <span role="status">
          {state === "loading" ? "Loading draft…" : state === "failed" ? "Couldn't load your draft. Reload the page to edit." : status}
        </span>
        {review && <button type="button" onClick={review}>Review MRI</button>}
        <button type="button" onClick={() => setPreview(true)}>Preview report</button>
        {editable && (
          <button
            type="button"
            className="cr-primary"
            disabled={state !== "ready" || missing}
            title={missing ? "Enter the agreed diagnosis and treatment decision first" : undefined}
            onClick={() => { void save(); onFinalize(serializeReport(report)); }}
          >
            Finalize consensus
          </button>
        )}
      </header>
      {editable && missing && <p className="cr-hint">Agreed diagnosis and treatment decision are required to finalize.</p>}
      {raw && <pre className="cr-raw">{raw}</pre>}
      <Paper report={report} change={editable && state === "ready" ? (next) => { setReport(next); setDirty(true); setStatus(""); } : undefined} />
      {preview && createPortal(
        <div className="cr-preview" role="dialog" aria-label="Report preview">
          <div className="cr-preview-actions">
            <button type="button" onClick={() => setPreview(false)}>Close</button>
            <button type="button" onClick={() => window.print()}>Export PDF</button>
          </div>
          <Paper report={report} />
          <p className="cr-footer">
            {signed ? `Signed by ${s.signed_by || "the chair"}` : "Draft, not signed"} · Consensus report, stroke MRI case
          </p>
        </div>,
        document.body,
      )}
    </div>
  );
}