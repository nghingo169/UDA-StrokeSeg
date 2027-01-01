import { territoryPhrase } from "../../utils/studyPresentation";
import { ClinicalNoteText, NoteMetrics } from "../radiologist/NoteLayout";
import { useEffect, useMemo, useRef, useState } from "react";
import "./clinical-note.css";
import { DiagnosticNote } from "../radiologist/DiagnosticNote";
import { readPrivateDraft, writePrivateDraft } from "../../services/workspaceApi";
import { mapLiveStudy, type ApiStudyRecord } from "../../hooks/useStudies";
import { consultationDiagnosticNote, parseDiagnosticNote, initialAssessment } from "../radiologist/diagnosticReport";
import { useEntrance } from "./useEntrance";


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
  const ref = useEntrance<HTMLDivElement>(note?.source ?? false);
  return <section className="cx-study-note" aria-label="Reading station">
    <header>
      <h2>Diagnostic note</h2>
    </header>
    {failed ? <p role="alert">Could not load the study note. <button onClick={reload}>Retry</button></p>
      : !note ? <p role="status">Loading diagnostic note…</p>
      : <div ref={ref} className="cx-note-content">
        <div className="cx-note-source">
          {note.source}{study?.report_version != null && " · v" + study.report_version}
        </div>
        {liveStudy && <NoteMetrics original={liveStudy.measurementAvailable ? liveStudy.volume : undefined}
          volume={metrics?.volume} clusters={metrics?.clusters} shared
          territory={liveStudy.measurementAvailable ? territoryPhrase(liveStudy) : "Unavailable"} />}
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
          </>
        ) : note.text && <ClinicalNoteText text={note.text} />}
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