import { ClinicalNoteText } from "@/features/radiologist/NoteLayout";
import {downloadSignedReport} from "../../services/workspaceApi";
import { ReportCorrespondence } from "../shared/ReportCorrespondence";
import { useState, useEffect } from "react";
import { Icon } from "../shared/WorkspacePrimitives";
import { recordTreatment } from "@/services/workspaceApi";
import { patient, stamp, type Desk, type Study, type Plan } from "./model";
import { Scan } from "./StudyScan";
export function SignedResult({
  desk,
  study: s,
  dirty,
  save,
}: {
  desk: Desk;
  study: Study;
  dirty: (v: boolean) => void;
  save: (p: Plan) => void;
}) {
  const [pdf,setPdf]=useState<"idle"|"busy"|"failed">("idle");
  async function download(){
    setPdf("busy");
    try{await downloadSignedReport(s.id,s.report_version);setPdf("idle")}catch{setPdf("failed")}
  }
  const [tab, set] = useState(false),
    [messageDirty, setMessageDirty] = useState(false),
    [assessment, assess] = useState(s.plan?.assessment || ""),
    [plan, edit] = useState(s.plan?.treatment || ""),
    [busy, lock] = useState(false);
  const changed = assessment !== (s.plan?.assessment || "") || plan !== (s.plan?.treatment || "");
  useEffect(() => {
    dirty(changed || messageDirty);
    return () => dirty(false);
  }, [changed, messageDirty, dirty]);
  async function submit() {
    lock(true);
    try {
      await recordTreatment(s.id, plan, assessment);
      save({
        treatment: plan,
        assessment,
        recorded: new Date().toISOString(),
        author: desk.profile?.display_name || "",
      });
      desk.notify("Treatment plan recorded");
    } catch (e) {
      desk.notify(e instanceof Error ? e.message : "Could not save");
    } finally {
      lock(false);
    }
  }
  return (
    <div className="ph-layout">
      <div className="ph-body">
        <header>
          <div>
            <small>Cases › Signed result</small>
            <h1>{s.id}</h1>
            <p>
              {patient(s)} · Onset {s.onset || "—"} · NIHSS {s.nihss ?? "—"}
            </p>
          </div>
          <div className="ph-actions">
            <span className="ph-good">Signed off</span>
            <button onClick={() => desk.create(s)}>
              <Icon name="plus" size={15} />
              Request consultation
            </button>
            <button className="ph-primary" disabled={pdf==="busy"} onClick={download}>
              <Icon name="file" size={15} />
              Export signed PDF
            </button>
          </div>
        </header>
        {pdf==="failed"&&<p role="alert">Signed PDF unavailable. <button onClick={download}>Retry</button></p>}
        <Scan study={s} />
        <div className="ph-summary">
          <section>
            <h3>Radiologist findings and impression</h3>
            <ClinicalNoteText text={s.clinical_note ?? undefined} />
          </section>
          <section>
            <h3>Final measurements</h3>
            <div className="ph-row">
              Lesion volume
              <span>{s.measurement_available && s.volume != null ? s.volume + " mL" : "—"}</span>
            </div>
            <div className="ph-row">
              Slices involved<span>{s.signed_mask_measurements?.slices_involved ?? "—"}</span>
            </div>
          </section>
          <section>
            <h3>Sign-off</h3>
            <div className="ph-row">
              Signed by<span>{s.signer}</span>
            </div>
            <div className="ph-row">
              Signed at<span>{stamp(s.signed)}</span>
            </div>
            <div className="ph-row">
              Mask revision<span>{s.mask_revision ?? "—"}</span>
            </div>
          </section>
        </div>
      </div>
      <aside className="ph-side">
        <div className="ph-filters">
          <button aria-pressed={!tab} onClick={() => set(false)}>
            Assessment &amp; feedback
          </button>
          <button aria-pressed={tab} onClick={() => set(true)}>
            Consultation
          </button>
        </div>
        {tab && (
          <>
            <button onClick={() => desk.create(s)}>Start consultation</button>
            {desk.sessions
              .filter((x) => x.study_id === s.id)
              .map((x) => (
                <button key={x.id} onClick={() => desk.consult(x)}>
                  {x.id} · {x.trigger_reason}
                </button>
              ))}
          </>
        )}
        <div className="ph-correspondence" hidden={Boolean(tab)}>
          <ReportCorrespondence
            studyId={s.id}
            version={s.report_version}
            onDirty={setMessageDirty}
          />
          <section>
            <h3>Clinical assessment</h3>
            <textarea
              disabled={busy}
              aria-label="Clinical assessment"
              value={assessment}
              onChange={(e) => assess(e.target.value)}
            />
          </section>
          <section>
            <h3>Treatment plan</h3>
            <textarea
              disabled={busy}
              aria-label="Treatment plan"
              value={plan}
              onChange={(e) => edit(e.target.value)}
            />
          </section>
          <div className="ph-bar">
            <span className="ph-pending">
              {changed ? "Unsaved draft" : s.plan ? "Saved " + stamp(s.plan.recorded) : "Draft"}
            </span>
            <button
              className="ph-primary"
              disabled={!changed || busy || !plan.trim()}
              onClick={() => submit()}
            >
              Record plan
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
