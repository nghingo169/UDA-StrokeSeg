import { useEffect, useRef, useState, type ReactNode } from "react";
import { MASK_BRUSH_RADIUS_MM } from "@/types/mask.types";
import type { MaskTool } from "./CornerstoneMaskViewer";
import { MASK_EDIT_TOOLS, VIEWER_TOOL_GROUPS } from "./viewerToolCatalog";

const editButtons = [
  ["Select", "Select", "Sel"],
  ["Brush", "Brush", "Br"],
  ["Eraser", "Eraser", "Er"],
  ["Thresh", "Threshold", "Th"],
  ["PaintFill", "Fill", "Fill"],
  ["Compare", "Compare", "Cmp"],
] as const;

type RailOptions = {
  toolsNarrow: boolean;
  setToolsNarrow: (value: boolean) => void;
  viewerReady: boolean;
  canEditMask: boolean;
  isReferenceMask: boolean;
  emptyMask: boolean;
  maskHistory: { undo: boolean; redo: boolean };
  undoMask: () => void;
  redoMask: () => void;
  resetMask: () => void;
  inlineMenus?: boolean;
  needsViewer?: boolean;
  canReset?: boolean;
};

type Presentation = { layout: "single" | "triple"; sequence: number };

export function useStationTools(shared?: Presentation, change?: (next: Presentation) => void) {
  const [menu, setMenu] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement | null>(null);
  const toggleMenu = (label: string, button: HTMLButtonElement) => {
    menuButton.current = button;
    setMenu(menu === label ? null : label);
  };
  useEffect(() => {
    if (!menu) return;
    const closeOutside = (event: Event) => {
      if (!(event.target as HTMLElement).closest(".station-tool-menu, .station-radius"))
        setMenu(null);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [menu]);
  const [local, setLocal] = useState<Presentation>({ layout: "triple", sequence: 0 });
  const { layout: layoutMode, sequence: activeSequence } = shared ?? local;
  const update = change ?? setLocal;
  const setLayoutMode = (layout: Presentation["layout"]) =>
    update({ layout, sequence: activeSequence });
  const setActiveSequence = (sequence: number) => update({ layout: layoutMode, sequence });
  const [overlay, setOverlay] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(80);
  const [brushRadiusMm, setBrushRadiusMm] = useState<number>(MASK_BRUSH_RADIUS_MM.initial);
  const [thresholdRange, setThresholdRange] = useState<[number, number]>([140, 255]);
  const [heatmap, setHeatmap] = useState(false);
  const [showScaleOverlay, setShowScaleOverlay] = useState(false);
  const [showOrientationMarker, setShowOrientationMarker] = useState(false);
  const [showReferenceCursors, setShowReferenceCursors] = useState(false);
  const [syncZoomPan, setSyncZoomPan] = useState(true);
  const [railTool, setRailTool] = useState<MaskTool>("Select");
  const brush = railTool === "Brush" || railTool === "SphereBrush";
  const eraser = railTool === "Eraser" || railTool === "SphereEraser";
  const threshold = railTool === "Thresh" || railTool === "RectangleROIThreshold";
  const fill = ["PaintFill", "RectangleScissors", "CircleScissors", "SphereScissors"].includes(
    railTool,
  );
  const activeTool = brush
    ? "Brush"
    : eraser
      ? "Eraser"
      : threshold
        ? "Thresh"
        : fill
          ? "PaintFill"
          : railTool;
  const toolName =
    editButtons.find(([id]) => id === activeTool)?.[1] ??
    VIEWER_TOOL_GROUPS.flatMap((group) => [...group.tools]).find(([id]) => id === railTool)?.[1] ??
    railTool;
  function renderToolbar(leading: ReactNode, trailing: ReactNode) {
    return (
      <>
        <div className="viewer-toolbar">
          {leading}
          {brush || eraser || railTool === "Thresh" ? (
            <div className="station-radius">
              <button
                type="button"
                title="Change radius"
                aria-label={`${toolName} radius, ${brushRadiusMm} mm`}
                aria-expanded={menu === "Radius"}
                onClick={(event) => toggleMenu("Radius", event.currentTarget)}
              >
                {toolName}
              </button>
              {menu === "Radius" && (
                <label className="station-flyout">
                  Radius
                  <input
                    type="range"
                    aria-label="Brush radius in millimeters"
                    min={MASK_BRUSH_RADIUS_MM.min}
                    max={MASK_BRUSH_RADIUS_MM.max}
                    value={brushRadiusMm}
                    onChange={(event) => setBrushRadiusMm(Number(event.target.value))}
                  />
                  {brushRadiusMm} mm
                </label>
              )}
            </div>
          ) : (
            <strong>{toolName}</strong>
          )}
          {(brush || eraser) && (
            <div className="viewport-layout-toggle" aria-label={`${toolName} dimensions`}>
              <button
                type="button"
                aria-pressed={!railTool.startsWith("Sphere")}
                onClick={() => setRailTool(brush ? "Brush" : "Eraser")}
              >
                2D
              </button>
              <button
                type="button"
                aria-pressed={railTool.startsWith("Sphere")}
                onClick={() => setRailTool(brush ? "SphereBrush" : "SphereEraser")}
              >
                3D
              </button>
            </div>
          )}
          {threshold && (
            <>
              <select
                aria-label="Threshold shape"
                value={railTool}
                onChange={(event) => setRailTool(event.target.value as MaskTool)}
              >
                <option value="Thresh">Brush</option>
                <option value="RectangleROIThreshold">ROI</option>
              </select>
              <label>
                Min{" "}
                <input
                  type="number"
                  aria-label="Minimum intensity"
                  min={0}
                  max={thresholdRange[1]}
                  value={thresholdRange[0]}
                  onChange={(event) =>
                    setThresholdRange([
                      Math.max(0, Math.min(Number(event.target.value), thresholdRange[1])),
                      thresholdRange[1],
                    ])
                  }
                />
              </label>
              <label>
                Max{" "}
                <input
                  type="number"
                  aria-label="Maximum intensity"
                  min={thresholdRange[0]}
                  max={255}
                  value={thresholdRange[1]}
                  onChange={(event) =>
                    setThresholdRange([
                      thresholdRange[0],
                      Math.min(255, Math.max(Number(event.target.value), thresholdRange[0])),
                    ])
                  }
                />
              </label>
            </>
          )}
          {fill && (
            <select
              aria-label="Fill shape"
              value={railTool}
              onChange={(event) => setRailTool(event.target.value as MaskTool)}
            >
              <option value="PaintFill">Connected</option>
              <option value="RectangleScissors">Rectangle</option>
              <option value="CircleScissors">Circle</option>
              <option value="SphereScissors">Sphere</option>
            </select>
          )}
          <div className="viewport-layout-toggle" role="group" aria-label="Viewport layout">
            <button
              type="button"
              className={layoutMode === "triple" ? "active" : ""}
              aria-pressed={layoutMode === "triple"}
              onClick={() => setLayoutMode("triple")}
              title="Show DWI / ADC / FLAIR side by side"
            >
              1×3
            </button>
            <button
              type="button"
              className={layoutMode === "single" ? "active" : ""}
              aria-pressed={layoutMode === "single"}
              onClick={() => setLayoutMode("single")}
              title="Enlarge one sequence for outline editing"
            >
              1×1
            </button>
          </div>
          {trailing}
        </div>
        <div
          className={`sequence-tabs${layoutMode === "single" ? " force-visible" : ""}`}
          role="tablist"
          aria-label="MRI sequence"
        >
          {["DWI", "ADC", "FLAIR"].map((sequence, index) => (
            <button
              key={sequence}
              type="button"
              role="tab"
              aria-selected={activeSequence === index}
              className={activeSequence === index ? "active" : ""}
              onClick={() => setActiveSequence(index)}
            >
              {sequence}
            </button>
          ))}
        </div>
      </>
    );
  }

  return {
    railState: {
      menu,
      toggleMenu,
      activeTool,
      setRailTool,
      railTool,
      setMenu,
      menuButton,
      overlay,
      setOverlay,
      heatmap,
      setHeatmap,
      overlayOpacity,
      setOverlayOpacity,
      showScaleOverlay,
      setShowScaleOverlay,
      showOrientationMarker,
      setShowOrientationMarker,
      showReferenceCursors,
      setShowReferenceCursors,
      syncZoomPan,
      setSyncZoomPan,
    },
    renderToolbar,
    menu,
    setMenu,
    menuButton,
    railTool,
    setRailTool,
    setOverlay,
    layoutMode,
    setLayoutMode,
    activeSequence,
    setActiveSequence,
    viewerProps: {
      tool: railTool,
      showMask: overlay,
      showHeatmap: heatmap,
      overlayOpacity,
      showScaleOverlay,
      showOrientationMarker,
      showReferenceCursors,
      syncZoomPan,
      brushRadiusMm,
      thresholdRange,
      layout: layoutMode,
      activeSequence,
      onSequenceClick(index: number) {
        update({ layout: layoutMode === "single" ? "triple" : "single", sequence: index });
      },
    },
  };
}

export function ToolRail({
  state,
  toolsNarrow,
  setToolsNarrow,
  viewerReady,
  canEditMask,
  isReferenceMask,
  emptyMask,
  maskHistory,
  undoMask,
  redoMask,
  resetMask,
  inlineMenus = false,
  needsViewer = true,
  canReset = canEditMask,
}: RailOptions & { state: ReturnType<typeof useStationTools>["railState"] }) {
  const {
    menu,
    toggleMenu,
    activeTool,
    setRailTool,
    railTool,
    setMenu,
    menuButton,
    overlay,
    setOverlay,
    heatmap,
    setHeatmap,
    overlayOpacity,
    setOverlayOpacity,
    showScaleOverlay,
    setShowScaleOverlay,
    showOrientationMarker,
    setShowOrientationMarker,
    showReferenceCursors,
    setShowReferenceCursors,
    syncZoomPan,
    setSyncZoomPan,
  } = state;
  const menuTrigger = (name: string, short: string, label = name) => (
    <button
      type="button"
      title={name}
      aria-label={name}
      aria-expanded={menu === name}
      onClick={(event) => toggleMenu(name, event.currentTarget)}
    >
      {toolsNarrow ? (
        short
      ) : inlineMenus ? (
        <>
          {label}
          <span aria-hidden="true">{menu === name ? "▾" : "▸"}</span>
        </>
      ) : (
        `${label} ▸`
      )}
    </button>
  );
  return (
    <div className="sketch-tools-rail" aria-label="Lesion outline tools" hidden={!needsViewer}>
      {toolsNarrow && (
        <button
          type="button"
          className="rail-collapse"
          onClick={() => setToolsNarrow(false)}
          aria-label="Expand tools"
        >
          ›
        </button>
      )}
      <div className="rad-edit-tools">
        {editButtons.map(([tool, label, short]) => (
          <button
            key={tool}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={activeTool === tool}
            disabled={MASK_EDIT_TOOLS.has(tool) && !canEditMask}
            onClick={() => setRailTool(tool)}
          >
            {toolsNarrow ? short : label}
          </button>
        ))}
        <button
          type="button"
          aria-label="Undo"
          title="Undo"
          onClick={undoMask}
          disabled={!canEditMask || !maskHistory.undo}
        >
          {toolsNarrow ? "Un" : "Undo"}
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo"
          onClick={redoMask}
          disabled={!canEditMask || !maskHistory.redo}
        >
          {toolsNarrow ? "Re" : "Redo"}
        </button>
      </div>
      {VIEWER_TOOL_GROUPS.filter((group) => group.label !== "Edit lesion mask")
        .reverse()
        .map((group) => (
          <div key={group.label} className="station-tool-menu">
            {group.label === "Navigate"
              ? menuTrigger(group.label, "Nav")
              : menuTrigger(group.label, "Mea", "Measure")}
            {menu === group.label && (
              <div className="station-flyout">
                <strong>{group.label}</strong>
                {group.tools.map(([tool, label]) => (
                  <button
                    type="button"
                    key={tool}
                    disabled={!viewerReady}
                    aria-pressed={railTool === tool}
                    onClick={() => {
                      setRailTool(tool);
                      setMenu(null);
                      menuButton.current?.focus();
                    }}
                  >
                    {label}
                  </button>
                ))}
                {group.label !== "Navigate" && (
                  <small>Annotations are not saved with the signed report.</small>
                )}
              </div>
            )}
          </div>
        ))}
      <div className="station-tool-menu">
        {menuTrigger("Display", "Dis")}
        {menu === "Display" && (
          <div className="station-flyout">
            <strong>Display</strong>
            <div className="viewer-toggles">
              <label>
                <input type="checkbox" checked={overlay} onChange={() => setOverlay(!overlay)} />{" "}
                Lesion outline
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={heatmap}
                  disabled={isReferenceMask || emptyMask}
                  onChange={() => setHeatmap(!heatmap)}
                />{" "}
                Original outline
              </label>
              <label className="overlay-opacity">
                Overlay opacity
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={overlayOpacity}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={overlayOpacity}
                  aria-valuetext={`${overlayOpacity}%`}
                  onChange={(event) => setOverlayOpacity(Number(event.target.value))}
                />
                <span className="data-figure">{overlayOpacity}%</span>
              </label>
            </div>

            <label>
              <input
                type="checkbox"
                checked={showScaleOverlay}
                onChange={(event) => setShowScaleOverlay(event.target.checked)}
              />{" "}
              Scale bar
            </label>
            <label>
              <input
                type="checkbox"
                checked={showOrientationMarker}
                onChange={(event) => setShowOrientationMarker(event.target.checked)}
              />{" "}
              Orientation marker
            </label>
            <label>
              <input
                type="checkbox"
                checked={showReferenceCursors}
                onChange={(event) => setShowReferenceCursors(event.target.checked)}
              />{" "}
              Linked cursor
            </label>
            <label>
              <input
                type="checkbox"
                checked={syncZoomPan}
                onChange={(event) => setSyncZoomPan(event.target.checked)}
              />{" "}
              Link zoom &amp; pan
            </label>
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="Reset outline"
        className="station-reset"
        title="Reset outline"
        onClick={resetMask}
        disabled={!canReset}
      >
        {toolsNarrow ? "↺" : "Reset outline"}
      </button>
    </div>
  );
}
