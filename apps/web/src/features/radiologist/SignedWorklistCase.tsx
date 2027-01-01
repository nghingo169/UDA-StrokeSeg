import { Suspense, useState } from "react";
import { CornerstoneMaskViewer } from "@/features/shared/WorkspacePrimitives";
import type { LiveStudy } from "@/hooks/useStudies";
import { ClinicalNoteText } from "../consultation/StudyNote";

export function SignedWorklistCase({ study, onBack }: { study: LiveStudy; onBack: () => void }) {
  const [slice, setSlice] = useState<number | null>(null);
  const [depth, setDepth] = useState(study.seriesDepth ?? 1);
  const [overlay, setOverlay] = useState(study.hasSignedMask);
  const activeSlice = slice ?? Math.floor((depth - 1) / 2);
  return (
    <section className="panel result-detail signed-reading">
      <header>
      <button type="button" className="secondary-button" onClick={onBack}>Back to worklist</button>
      <h2>{study.id}{study.reportVersion !== undefined && ` - RPT-${String(study.reportVersion).padStart(2, "0")}`}</h2>
      </header>
      <article>
      <h3>Diagnostic note</h3>
      <ClinicalNoteText text={study.clinicalNote || "No signed note recorded."} />
      <p className="rad-legal">Automated preliminary measurements. Must be verified and signed off by a qualified radiologist or neurologist before any clinical decision.</p>
      </article>
      <div className="signed-imaging">
      <p>{study.measurementAvailable
        ? `Final lesion volume ${study.volume.toFixed(2)} ml - ${study.clusters} clusters`
        : study.signedMaskStatus === "NO_MASK" ? "This report was signed without a lesion outline." : "No archived measurements."}</p>
      {study.seriesAvailable && study.reportVersion !== undefined && (
        <>
          <label className="viewer-toggles">
            <input type="checkbox" checked={overlay} disabled={!study.hasSignedMask}
              onChange={(event) => setOverlay(event.target.checked)} /> Final lesion outline
          </label>
          <div className="rad-report-scans">
            <Suspense fallback={<p role="status">Loading MRI series…</p>}>
              <CornerstoneMaskViewer studyId={study.id} signed reportVersion={study.reportVersion}
                volumeMl={study.volume} side={study.side} territory={study.territory} clusters={study.clusters}
                tool="Select" showMask={overlay} showHeatmap={false} overlayOpacity={80}
                layout="triple" activeSequence={0} slice={activeSlice} onSliceChange={setSlice}
                onDepthChange={(nextDepth) => {
                  setDepth(nextDepth);
                  setSlice((current) => current === null ? null : Math.min(current, nextDepth - 1));
                }}
                onMaskChange={() => {}} onHistoryChange={() => {}} />
            </Suspense>
          </div>
          <label>Axial slice
            <input type="range" min={0} max={Math.max(0, depth - 1)} value={activeSlice}
              onChange={(event) => setSlice(Number(event.target.value))} />
            <span>{activeSlice + 1} / {depth}</span>
          </label>
        </>
      )}
      </div>
    </section>
  );
}
