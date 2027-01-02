import {
  forwardRef,
  lazy,
  Suspense,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { ConsultationViewport } from "../../types/consultation.types";
import { ToolRail, useStationTools } from "../viewer/useStationTools";
import { MASK_EDIT_TOOLS } from "../viewer/viewerToolCatalog";
import type { MaskSource } from "../../types/mask.types";
import type { MaskViewerHandle, RemoteMaskStroke, RoomPoint } from "../viewer/CornerstoneMaskViewer";

// Device selection and the canvas share one module load. Release failed
// imports so a retry can mount a fresh lazy component in the same room.
const importViewer = () => import("../viewer/CornerstoneMaskViewer");
let viewerModule: ReturnType<typeof importViewer> | undefined;
export function loadViewer() {
  return viewerModule ??= importViewer().catch(async cause => {
    if (!(cause instanceof TypeError)) throw cause;
    await new Promise(resolve => setTimeout(resolve, 300));
    return importViewer();
  }).catch(cause => {
    viewerModule = undefined;
    throw cause;
  });
}

export type CursorPeer = {
  point?: RoomPoint;
  slice?: number;
  actor: string;
  display_name: string;
  initials: string;
  x: number;
  y: number;
};

const minRail = 56;
const defaultRail = 160;
const maxRail = 300;

export type CollaborativeCanvasHandle = {
  applyRemoteStroke: (stroke: RemoteMaskStroke) => void;
};

type Props = {
  studyId: string;
  consultationId: string;
  territory?: string | null;
  suggested?: number | null;
  saving: boolean;
  syncError: boolean;
  focus: boolean;
  toggleFocus: () => void;
  onViewerReady: () => void;
  onViewerFailure: () => void;
  onMeasurements: (
    metrics: { studyId: string; volume: number; clusters: number } | undefined,
  ) => void;
  viewport: ConsultationViewport;
  readOnly?: boolean;
  companion?: ReactNode;
  initialMaskOverrides?: () => Array<{ index: number; value: 0 | 1 }>;
  cursors?: CursorPeer[];
  onViewportChange: (patch: Partial<ConsultationViewport>) => void;
  onCursorMove?: (x: number, y: number, slice: number, point?: RoomPoint) => void;
  onStrokeCommit?: (stroke: RemoteMaskStroke, maskId: string) => void;
};

export const CollaborativeCanvas = forwardRef<CollaborativeCanvasHandle, Props>(
  function CollaborativeCanvas(
    {
      studyId,
      consultationId,
      territory,
      suggested,
      saving,
      syncError,
      focus,
      toggleFocus,
      onMeasurements,
      onViewerReady,
      onViewerFailure,
      viewport,
      readOnly = false,
      companion,
      initialMaskOverrides,
      cursors = [],
      onViewportChange,
      onCursorMove,
      onStrokeCommit,
    },
    ref,
  ) {
    const [CornerstoneMaskViewer] = useState(() => lazy(loadViewer));
    const [initialMask] = useState(() => initialMaskOverrides?.());
    const surfaceRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<MaskViewerHandle>(null);
    const [seriesDepth, setSeriesDepth] = useState(0);
    const localSlice = viewport.slice;
    const [maskSource, setMaskSource] = useState<MaskSource | null>(null);
    const [liveVolumeMl, setLiveVolumeMl] = useState<number | null>(null);

    const [railWidth, setRailWidth] = useState(defaultRail);
    const expandedWidth = useRef(defaultRail);
    const dragOffset = useRef(0);
    const toolsNarrow = railWidth < 160;
    const resizeRail = (width: number) => {
      const next = Math.round(Math.max(minRail, Math.min(maxRail, width)));
      if (next >= 160) expandedWidth.current = next;
      setRailWidth(next);
    };
    const setToolsNarrow = (narrow: boolean) => resizeRail(narrow ? minRail : expandedWidth.current);
    const [viewerReady, setViewerReady] = useState(false);
    const [history, setHistory] = useState({ undo: false, redo: false });
    const [clusters, setClusters] = useState<number>();
    const [baseline, setBaseline] = useState<number>();
    const editable =
      !readOnly &&
      (maskSource?.approvalStatus === "DRAFT" || maskSource?.type === "DATASET_REFERENCE");
    const tools = useStationTools(
      { layout: viewport.layout ?? "triple", sequence: viewport.sequence ?? 0 },
      onViewportChange,
    );
    const tool = !editable && MASK_EDIT_TOOLS.has(tools.railTool) ? "Select" : tools.railTool;
    const lastPointer = useRef(0);
    const sharePointer = (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.type === "pointermove" && event.timeStamp - lastPointer.current < 50) return;
      const point = viewerRef.current?.pickPoint(event.clientX, event.clientY);
      if (!point) return;
      lastPointer.current = event.timeStamp;
      const rect = event.currentTarget.getBoundingClientRect();
      onCursorMove?.((event.clientX - rect.left) / rect.width,
        (event.clientY - rect.top) / rect.height, localSlice, point);
    };
    const pending = useRef<RemoteMaskStroke[]>([]);
    const ready = useRef(false);
    useImperativeHandle(ref, () => ({
      applyRemoteStroke: (stroke) => {
        if (ready.current) viewerRef.current?.applyRemoteStroke(stroke);
        else pending.current.push(stroke);
      },
    }));

    useEffect(() => {
      setBaseline(undefined);
      setClusters(undefined);
      setSeriesDepth(0);
      setLiveVolumeMl(null);
      setMaskSource(null);
    }, [studyId, consultationId]);

    useEffect(() => {
      onMeasurements(
        maskSource && liveVolumeMl != null && clusters != null
          ? { studyId, volume: liveVolumeMl, clusters }
          : undefined,
      );
    }, [studyId, maskSource, liveVolumeMl, clusters, onMeasurements]);

    const handleSliceChange = (slice: number) => {
      if (slice === localSlice) return;
      onViewportChange({ slice });
    };
    const jumpToLesion = () => {
      const target = viewerRef.current?.lesionSlice();
      if (target != null) handleSliceChange(target);
    };
    useEffect(() => {
      const key = (event: KeyboardEvent) => {
        if (
          event.defaultPrevented ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return;
        if (event.key === "Escape" && tools.menu) {
          event.preventDefault();
          tools.setMenu(null);
          tools.menuButton.current?.focus();
          return;
        }
        const target = event.target as HTMLElement;
        if (
          tools.menu ||
          target.closest(
            "input,textarea,select,[contenteditable=true],[role=dialog],[role=tablist],[role=separator]",
          ) ||
          document.querySelector("[role=dialog]")
        )
          return;
        if (event.key === "F11" && !event.repeat) toggleFocus();
        else if (event.key.toLowerCase() === "l") jumpToLesion();
        else if (!target.closest(".cx-station")) return;
        else if (event.code === "Space" && !target.closest("button,a"))
          tools.setOverlay((value) => !value);
        else if (
          seriesDepth &&
          ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(event.key)
        ) {
          const step = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1;
          handleSliceChange(Math.max(0, Math.min(seriesDepth - 1, localSlice + step)));
        } else return;
        event.preventDefault();
      };
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    });

    return (
      <section
        className={toolsNarrow ? "cx-station tools-narrow" : "cx-station"}
        style={{ "--station-rail": railWidth + "px" } as CSSProperties}
        aria-label="Shared MRI reading station"
      >
        <div className="viewer-layout">
          <ToolRail
            state={tools.railState}
            {...{
              inlineMenus: true,
              toolsNarrow,
              setToolsNarrow,
              viewerReady,
              canEditMask: editable,
              isReferenceMask: maskSource?.type === "DATASET_REFERENCE",
              emptyMask: !liveVolumeMl,
              maskHistory: history,
              canReset: editable && history.undo,
              undoMask: () => viewerRef.current?.undo(),
              redoMask: () => viewerRef.current?.redo(),
              resetMask: () => {
                if (window.confirm("Reset the room outline to its initial state for everyone?"))
                  viewerRef.current?.reset();
              },
            }}
          />
          <div
            className="meeting-splitter"
            role="separator"
            tabIndex={0}
            aria-label="Resize MRI tools"
            aria-orientation="vertical"
            aria-valuemin={minRail}
            aria-valuemax={maxRail}
            aria-valuenow={railWidth}
            title="Drag to resize tools · Double-click to collapse or expand"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              dragOffset.current = event.clientX - railWidth;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId))
                resizeRail(event.clientX - dragOffset.current);
            }}
            onDoubleClick={() => setToolsNarrow(!toolsNarrow)}
            onKeyDown={(event) => {
              switch (event.key) {
                case "ArrowLeft": resizeRail(railWidth - 8); break;
                case "ArrowRight": resizeRail(railWidth + 8); break;
                case "Home": resizeRail(minRail); break;
                case "End": resizeRail(maxRail); break;
                case "Enter": setToolsNarrow(!toolsNarrow); break;
                default: return;
              }
              event.preventDefault();
            }}
          />
          <section className="viewer">
            {tools.renderToolbar(
              null,
              <button className="station-fullscreen-button" onClick={toggleFocus}>
                {focus ? "Exit full screen (Esc)" : "Full screen (F11)"}
              </button>,
            )}
            <div className="cx-readings">
              <span>
                {suggested == null ? "At entry" : "Suggested"}
                <b>{(suggested ?? baseline)?.toFixed(2) ?? "—"} mL</b>
              </span>
              <span>
                Shared outline<b>{liveVolumeMl == null ? "—" : liveVolumeMl.toFixed(2) + " mL"}</b>
              </span>
              <span>
                Clusters<b>{clusters ?? "—"}</b>
              </span>
              {territory && (
                <span>
                  Territory<b>{territory}</b>
                </span>
              )}
              {readOnly && <small>View only</small>}
              {editable && !syncError && (saving || history.undo) && (
                <small>{saving ? "Saving…" : history.undo ? "Changes synced" : ""}</small>
              )}
            </div>
            <div
              className="cx-image-area"
              ref={surfaceRef}
              onPointerDownCapture={sharePointer}
              onPointerMoveCapture={sharePointer}
              onPointerUpCapture={sharePointer}
            >
              {studyId ? (
                <Suspense
                  fallback={
                    <div className={companion ? "scan-grid with-companion" : "scan-grid"}>
                      <p className="cs-viewer-status" role="status">
                        Loading MRI series…
                      </p>
                      {companion}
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
                    {...tools.viewerProps}
                    tool={tool}
                    showHeatmap={
                      tools.viewerProps.showHeatmap &&
                      !!liveVolumeMl &&
                      maskSource?.type !== "DATASET_REFERENCE"
                    }
                    companion={companion}
                    remoteCamera={viewport}
                    onCameraChange={onViewportChange}
                    slice={localSlice}
                    referenceWorkingCopy={!readOnly}
                    onLoadError={onViewerFailure}
                    onReady={() => {
                      onViewerReady();
                      ready.current = true;
                      setViewerReady(true);
                      for (const stroke of pending.current.splice(0))
                        viewerRef.current?.applyRemoteStroke(stroke);
                    }}
                    initialMaskOverrides={initialMask}
                    onMaskSource={setMaskSource}
                    onSliceChange={handleSliceChange}
                    onDepthChange={(nextDepth) => {
                      setSeriesDepth(nextDepth);
                      if (nextDepth > 0 && localSlice >= nextDepth) handleSliceChange(Math.floor(nextDepth / 2));
                    }}
                    onMaskChange={({ volumeMl, clusters }) => {
                      setBaseline((previous) => previous ?? volumeMl);
                      setLiveVolumeMl(volumeMl);
                      setClusters(clusters);
                    }}
                    onStrokeCommit={(stroke) => {
                      if (!readOnly && maskSource) onStrokeCommit?.(stroke, maskSource.maskId);
                    }}
                    onHistoryChange={setHistory}
                  />
                </Suspense>
              ) : (
                <div className={companion ? "scan-grid with-companion" : "scan-grid"}>
                  <p className="cs-viewer-status">No study is linked to this consultation.</p>
                  {companion}
                </div>
              )}
              {cursors.map((cursor) => {
                if (cursor.slice != null && cursor.slice !== localSlice) return null;
                const rect = surfaceRef.current?.getBoundingClientRect();
                const projected = cursor.point && viewerRef.current?.projectPoint(cursor.point);
                if (cursor.point && !projected) return null;
                const x = projected && rect ? (projected[0] - rect.left) / rect.width : cursor.x;
                const y = projected && rect ? (projected[1] - rect.top) / rect.height : cursor.y;
                return (
                <div
                  key={cursor.actor}
                  className="peer-cursor"
                  data-left={x > 0.5}
                  data-above={y > 0.5}
                  style={{
                    "--peer-x": `${x * 100}%`,
                    "--peer-y": `${y * 100}%`,
                  } as React.CSSProperties}
                  title={cursor.display_name}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M1 1L14 7L8 9L6 15Z" fill="var(--ds-action-bg)" stroke="var(--ds-action-ink)" />
                  </svg>
                  <em>{cursor.display_name}</em>
                </div>
                );
              })}
            </div>
            <div className="slice-control">
              <button
                type="button"
                aria-label="Previous slice"
                disabled={!seriesDepth || localSlice <= 0}
                onClick={() => handleSliceChange(Math.max(0, localSlice - 1))}
              >
                −
              </button>
              <input
                aria-label="Consultation MRI slice"
                disabled={!seriesDepth}
                type="range"
                min={0}
                max={Math.max(0, seriesDepth - 1)}
                value={Math.min(localSlice, Math.max(0, seriesDepth - 1))}
                onChange={(event) => handleSliceChange(Number(event.target.value))}
              />
              <button
                type="button"
                disabled={!seriesDepth || localSlice >= seriesDepth - 1}
                aria-label="Next slice"
                onClick={() => handleSliceChange(Math.min(seriesDepth - 1, localSlice + 1))}
              >
                +
              </button>
              <span>Slice {seriesDepth ? localSlice + 1 + " / " + seriesDepth : "—"}</span>
              <button disabled={!seriesDepth || !liveVolumeMl} onClick={jumpToLesion}>
                Jump to lesion (L)
              </button>
            </div>
          </section>
        </div>
      </section>
    );
  },
);
