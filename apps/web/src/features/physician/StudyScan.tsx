import { Suspense, useState } from "react";
import { mapLiveStudy } from "@/hooks/useStudies";
import { CornerstoneMaskViewer } from "../shared/WorkspacePrimitives";
import type { Study } from "./model";

export function Scan({ study }: { study: Study }) {
  const s = mapLiveStudy(study);
  const [seq, set] = useState(0),
    [slice, move] = useState(0),
    [depth, resize] = useState(s.seriesDepth || 1),
    [overlay, toggle] = useState(true);
  if (study.released && !s.seriesAvailable)
    return (
      <div className="ph-scan">
        <p>Missing MRI series · {s.missingModalities.join(", ").toUpperCase()}</p>
      </div>
    );
  return (
    <div className="ph-scan">
      <div className="ph-bar">
        <div className="ph-filters">
          {["DWI", "ADC", "FLAIR"].map((sequence, index) => (
            <button key={sequence} aria-pressed={seq === index} onClick={() => set(index)}>
              {sequence}
            </button>
          ))}
        </div>
        {study.released && (
          <button
            disabled={!s.hasSignedMask}
            aria-pressed={overlay && s.hasSignedMask}
            onClick={() => toggle(!overlay)}
          >
            {s.hasSignedMask ? "Approved overlay" : "No signed mask"}
          </button>
        )}
      </div>
      <Suspense fallback={<p role="status">Loading MRI…</p>}>
        <CornerstoneMaskViewer
          studyId={s.id}
          signed
          originalsOnly={!study.released}
          reportVersion={s.reportVersion}
          volumeMl={s.volume}
          side={s.side}
          territory={s.territory}
          clusters={s.clusters}
          tool="Select"
          showMask={overlay && s.hasSignedMask}
          showHeatmap={false}
          overlayOpacity={80}
          layout="single"
          activeSequence={seq}
          slice={slice}
          onSliceChange={move}
          onDepthChange={resize}
          onMaskChange={() => {}}
          onHistoryChange={() => {}}
        />
      </Suspense>
      <label>
        Slice {slice + 1} / {depth} · Read-only
        <input
          type="range"
          min={0}
          max={depth - 1}
          value={slice}
          onChange={(event) => move(Number(event.target.value))}
        />
      </label>
    </div>
  );
}
