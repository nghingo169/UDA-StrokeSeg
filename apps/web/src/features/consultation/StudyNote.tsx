import { useEffect, useMemo, useRef, useState } from "react";
import "./clinical-note.css";
import { DiagnosticNote } from "../radiologist/DiagnosticNote";
import { readPrivateDraft, writePrivateDraft } from "../../services/workspaceApi";
import { mapLiveStudy, type ApiStudyRecord } from "../../hooks/useStudies";
import { consultationDiagnosticNote, NOTE_SECTIONS, parseDiagnosticNote, initialAssessment, findingNeedsReview } from "../radiologist/diagnosticReport";
import { Icon } from "../shared/WorkspacePrimitives";
import { useEntrance } from "./useEntrance";

const headings = new RegExp("^(" + NOTE_SECTIONS.join("|") + "):[ \\t]*", "gm");

export function StudyNote({ study, metrics, failed, reload, active, draftKey, notify }: {
  active: boolean;
  draftKey?: string;
  notify: (message: string) => void;
  study?: ApiStudyRecord;
  metrics?: { volume: number; clusters: number };
  failed: boolean;
  reload: () => void;
}) {
  const liveStudy = useMemo(() => study && mapLiveStudy(study), [study]);
  const note = useMemo(() => liveStudy && consultationDiagnosticNote(liveStudy, metrics), [liveStudy, metrics]);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const draft = usePrivateNote(draftKey, notify);
  const value = draft.text ?? note?.text ?? "";
  const reviewCount = draftKey && liveStudy ? parseDiagnosticNote(value, liveStudy).Findings.split("\n").filter(findingNeedsReview).length : 0;
  const ref = useEntrance<HTMLDivElement>(note?.source ?? false);
  return <section className="cx-study-note" aria-label="Reading station">
    <header>
      <h2>Diagnostic note</h2>
      {draftKey && note && <span className="rad-note-gap">{reviewCount} to review</span>}
      <button type="button" aria-label="Refresh diagnostic note" title="Refresh diagnostic note"
        disabled={!note && !failed} onClick={reload}><Icon name="refresh"/></button>
    </header>
    {failed ? <p role="alert">Could not load the study note. <button onClick={reload}>Retry</button></p>
      : !note ? <p role="status">Loading diagnostic note…</p>
      : <div ref={ref} className="cx-note-content">
        <div className="cx-note-source">
          {note.source}{study?.report_version != null && " · v" + study.report_version}
          {note.source === "System suggestion" && " · Review required"}
        </div>
        {study?.inference_status && <small className="cx-measurements">
          {study.inference_mode === "comparison" ? "Comparison only" : "Inference"} · {study.inference_status}
          {study.inference_checkpoint && <span title={study.inference_checkpoint}> · SHA-256 {study.inference_checkpoint.slice(0, 12)}…</span>}
          {study.inference_comparison && " · " + study.inference_comparison.volume_ml.toFixed(2) + " mL · " + study.inference_comparison.clusters + " clusters"}
        </small>}
        {metrics && <small className="cx-measurements">Shared outline · {metrics.volume.toFixed(2)} mL · {metrics.clusters} {metrics.clusters === 1 ? "cluster" : "clusters"}</small>}
        {!draftKey && !note.text && <p role="status">No diagnostic text available for this study.</p>}
        {draftKey && liveStudy ? (
          <>
            <DiagnosticNote
              consultation
              consultationDock={dock}
              active={active}
              study={liveStudy}
              value={value}
              generated={parseDiagnosticNote(note.text, liveStudy)}
              assessment={initialAssessment(liveStudy)}
              onChange={draft.change}
              disabled={!draft.ready}
              saveStatus={draft.status}
            />
            {draft.error && <button type="button" onClick={draft.retry}>Retry</button>}
            {draft.ready && draft.text !== undefined && value !== note.text && (
              <button type="button" className="rad-note-reset" onClick={() => draft.change(note.text)}>Reset to study note</button>
            )}
          </>
        ) : <ClinicalNoteText text={note.text} />}
      </div>}
    {draftKey && <div ref={setDock} className="cx-note-dock" />}
  </section>;
}

function usePrivateNote(draftKey: string | undefined, notify: (message: string) => void) {
  const [text, setText] = useState<string>();
  const [status, setStatus] = useState("Loading private draft…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<"load" | "save">();
  const [attempt, setAttempt] = useState(0);
  const pending = useRef<string | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const revision = useRef(0);

  useEffect(() => {
    if (!draftKey) return;
    let mounted = true;
    setError(undefined);
    setStatus("Loading private draft…");
    readPrivateDraft(draftKey).then(({ note }) => {
      if (!mounted) return;
      if (note) setText(note);
      setReady(true);
      setStatus(note ? "Private draft restored" : "Edits are private to you");
    }).catch(() => {
      if (!mounted) return;
      setError("load");
      setStatus("Could not load your private draft.");
    });
    return () => {
      mounted = false;
      revision.current++;
      window.clearTimeout(timer.current);
      if (pending.current !== undefined) {
        void writePrivateDraft(draftKey, pending.current).catch(() => notify("Could not save private note."));
      }
    };
  }, [draftKey, attempt]);

  function change(next: string) {
    if (!draftKey) return;
    setText(next);
    setError(undefined);
    const version = ++revision.current;
    window.clearTimeout(timer.current);
    pending.current = next;
    setStatus("Saving private draft…");
    timer.current = window.setTimeout(async () => {
      try {
        await writePrivateDraft(draftKey, next);
        if (version !== revision.current) return;
        pending.current = undefined;
        setStatus(next.trim() ? "Private draft saved" : "Private draft cleared");
      } catch {
        if (version !== revision.current) return;
        setError("save");
        setStatus("Not saved. Retry saving your draft.");
      }
    }, 500);
  }

  return {
    text, ready, status, error, change,
    retry: () => error === "load" ? setAttempt(a => a + 1) : change(text ?? ""),
  };
}

// Preserve the exact stored body, including unstructured historical records.
export function ClinicalNoteText({text}: {text:string}) {
  const parts = text.split(headings);
  return <>{parts.map((part,index) => {
          if (index % 2) return <h3 key={index}>{part}</h3>;
          if (!part.trim()) return null;
          if (parts[index-1] === "Findings") {
            const rows = part.trim().split("\n").map(line => /^• ([^:]+):\s*(.*)$/.exec(line));
            if (rows.every(row => row !== null)) return (
              <dl key={index} className="clinical-note-facts">
                {rows.map(([,label,body],i) => <div key={i}>
                  <dt>{label === "Diffusion" ? "Diffusion (DWI + ADC)" : label}</dt>
                  <dd>{body}</dd>
                </div>)}
              </dl>
            );
          }
          return <p key={index} dir="auto" style={{ whiteSpace: "pre-wrap" }}>{part.trim()}</p>;
        })}</>;
}
