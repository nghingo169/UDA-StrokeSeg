import {
  forwardRef,
  lazy,
  Suspense,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { ConsultationViewport } from "../../types/consultation.types";
import { MASK_SOURCE_LABEL, type MaskSource } from "../../types/mask.types";
import type {
  MaskTool,
  MaskViewerHandle,
  RemoteMaskStroke,
} from "../viewer/CornerstoneMaskViewer";

const CornerstoneMaskViewer = lazy(() => import("../viewer/CornerstoneMaskViewer"));

type CursorPeer = {
  actor: string;
  display_name: string;
  initials: string;
  x: number;
  y: number;
};

export type CollaborativeCanvasHandle = {
  applyRemoteStroke: (stroke: RemoteMaskStroke) => void;
};

type Props = {
  studyId: string;
  consultationId: string;
  viewport: ConsultationViewport;
  readOnly?: boolean;
  isChair?: boolean;
  followChair?: boolean;
  initialMaskOverrides?: Array<{ index: number; value: 0 | 1 }>;
  cursors?: CursorPeer[];
  onViewportChange?: (viewport: ConsultationViewport) => void;
  onCursorMove?: (x: number, y: number) => void;
  onStrokeCommit?: (stroke: RemoteMaskStroke) => void;
};

export const CollaborativeCanvas = forwardRef<CollaborativeCanvasHandle, Props>(
  function CollaborativeCanvas(
    {
      studyId,
      consultationId,
      viewport,
      readOnly = false,
      isChair = false,
      followChair = true,
      initialMaskOverrides,
      cursors = [],
      onViewportChange,
      onCursorMove,
      onStrokeCommit,
    },
    ref,
  ) {
    const surfaceRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<MaskViewerHandle>(null);
    const [seriesDepth, setSeriesDepth] = useState(0);
    const [localSlice, setLocalSlice] = useState(viewport.slice);
    const [activeSequence, setActiveSequence] = useState(0);
    const [activeTool, setActiveTool] = useState<MaskTool>("Select");
    const [showMask, setShowMask] = useState(true);
    const [maskSource, setMaskSource] = useState<MaskSource | null>(null);
    const [liveVolumeMl, setLiveVolumeMl] = useState<number | null>(null);

    useImperativeHandle(ref, () => ({
      applyRemoteStroke: (stroke) => {
        viewerRef.current?.applyRemoteStroke(stroke);
      },
    }));

    useEffect(() => {
      if (isChair || followChair) {
        setLocalSlice(viewport.slice);
      }
    }, [viewport.slice, isChair, followChair]);

    useEffect(() => {
      setSeriesDepth(0);
      setLiveVolumeMl(null);
      setMaskSource(null);
    }, [studyId, consultationId]);

    const handleSliceChange = (slice: number) => {
      setLocalSlice(slice);
      if (isChair && !readOnly) {
        onViewportChange?.({ ...viewport, slice });
      }
    };

    return (
      <section className="viewer consultation-canvas">
        <div className="viewer-toolbar">
          <span className="viewer-sync-label">Shared MRI</span>
          <span>
            {seriesDepth > 0 ? <>Axial slice <span className="data-figure">{localSlice + 1} / {seriesDepth}</span></> : "Series unavailable"}
            {liveVolumeMl !== null && maskSource && <> · {MASK_SOURCE_LABEL[maskSource.type]} <span className="data-figure">{liveVolumeMl.toFixed(2)} mL</span></>}
            {!isChair && followChair && <em className="canvas-follow-hint">, following chair</em>}
          </span>
          {!readOnly && maskSource?.approvalStatus === "DRAFT" && (
            <div className="viewport-layout-toggle" role="group" aria-label="Shared mask tools">
              {(["Select", "Brush", "Eraser"] as const).map((tool) => (
                <button
                  key={tool}
                  type="button"
                  className={activeTool === tool ? "active" : ""}
                  aria-pressed={activeTool === tool}
                  onClick={() => setActiveTool(tool)}
                >
                  {tool}
                </button>
              ))}
            </div>
          )}
          <div className="viewer-toggles">
            <label>
              <input
                type="checkbox"
                checked={showMask}
                onChange={() => setShowMask((v) => !v)}
              />{" "}
              Mask
            </label>
          </div>
        </div>
        <div className="sequence-tabs" role="group" aria-label="MRI sequence">
          {["DWI", "ADC", "FLAIR"].map((sequence, index) => (
            <button
              key={sequence}
              type="button"
              className={activeSequence === index ? "active" : ""}
              aria-pressed={activeSequence === index}
              onClick={() => setActiveSequence(index)}
            >
              {sequence}
            </button>
          ))}
        </div>
        <div
          className="consultation-scan-stage"
          style={{ position: "relative" }}
          ref={surfaceRef}
          onMouseMove={(event) => {
            if (!surfaceRef.current || readOnly) return;
            const rect = surfaceRef.current.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;
            onCursorMove?.(x, y);
          }}
        >
          {studyId ? (
            <Suspense
              fallback={
                <div className="scan-grid">
                  <p className="cs-viewer-status" role="status">Loading MRI series…</p>
                </div>
              }
            >
              <CornerstoneMaskViewer
                ref={viewerRef}
                key={studyId}
                studyId={studyId}
                consultationId={consultationId}
                volumeMl={0}
                side="Undetermined"
                territory="-"
                clusters={0}
                tool={readOnly ? "Select" : activeTool}
                showMask={showMask}
                showHeatmap={false}
                overlayOpacity={80}
                layout="triple"
                activeSequence={activeSequence}
                slice={localSlice}
                initialMaskOverrides={initialMaskOverrides}
                onMaskSource={setMaskSource}
                onSliceChange={handleSliceChange}
                onDepthChange={(nextDepth) => {
                  setSeriesDepth(nextDepth);
                  if (localSlice >= nextDepth) {
                    handleSliceChange(Math.floor(nextDepth / 2));
                  }
                }}
                onMaskChange={({ volumeMl }) => setLiveVolumeMl(volumeMl)}
                onStrokeCommit={(stroke) => {
                  if (!readOnly) onStrokeCommit?.(stroke);
                }}
                onHistoryChange={() => {}}
              />
            </Suspense>
          ) : (
            <div className="scan-grid">
              <p className="cs-viewer-status">No study is linked to this consultation.</p>
            </div>
          )}
          {cursors.map((cursor) => (
            <div
              key={cursor.actor}
              className="peer-cursor"
              style={{
                left: `${cursor.x * 100}%`,
                top: `${cursor.y * 100}%`,
                pointerEvents: "none",
                zIndex: 10,
              }}
              title={cursor.display_name}
            >
              <span>{cursor.initials}</span>
              <em>{cursor.display_name}</em>
            </div>
          ))}
        </div>
        <div className="slice-control">
          <button
            type="button"
            aria-label="Previous slice"
            onClick={() => handleSliceChange(Math.max(0, localSlice - 1))}
          >
            −
          </button>
          <input
            aria-label="Consultation MRI slice"
            type="range"
            min={0}
            max={Math.max(0, seriesDepth - 1)}
            value={Math.min(localSlice, Math.max(0, seriesDepth - 1))}
            onChange={(event) => handleSliceChange(Number(event.target.value))}
          />
          <button
            type="button"
            aria-label="Next slice"
            onClick={() => handleSliceChange(Math.min(seriesDepth - 1, localSlice + 1))}
          >
            +
          </button>
          <span>
            Slice <span className="data-figure">{localSlice + 1}</span>
          </span>
        </div>
      </section>
    );
  },
);
