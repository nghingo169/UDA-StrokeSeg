import { applyMaskDelta, collectMaskChanges } from "./roomMask";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  cache,
  Enums,
  eventTarget,
  getRenderingEngine,
  imageLoader,
  init as coreInit,
  isCornerstoneInitialized,
  RenderingEngine,
  setVolumesForViewports,
  utilities,
  volumeLoader,
  type Types,
} from "@cornerstonejs/core";
import {
  addTool,
  annotation,
  AngleTool,
  ArrowAnnotateTool,
  BidirectionalTool,
  BrushTool,
  CircleROITool,
  CircleScissorsTool,
  CobbAngleTool,
  DragProbeTool,
  EllipticalROITool,
  Enums as toolEnums,
  HeightTool,
  init as toolsInit,
  KeyImageTool,
  LengthTool,
  LivewireContourTool,
  MagnifyTool,
  OrientationMarkerTool,
  PaintFillTool,
  PanTool,
  PlanarFreehandROITool,
  PlanarRotateTool,
  ProbeTool,
  RectangleROITool,
  RectangleROIThresholdTool,
  RectangleScissorsTool,
  ReferenceCursors,
  ScaleOverlayTool,
  segmentation,
  SphereScissorsTool,
  SplineROITool,
  StackScrollTool,
  synchronizers,
  ToolGroupManager,
  utilities as toolUtilities,
  WindowLevelRegionTool,
  WindowLevelTool,
  ZoomTool,
} from "@cornerstonejs/tools";
import { ANNOTATION_TOOLS, MASK_EDIT_TOOLS, type ViewerTool } from "./viewerToolCatalog";
import { invalidateStudySeriesCache, loadAlignedIslesSeries } from "@/services/niftiDataset";
import { measureMask, measureMaskSlice } from "@/services/maskMeasurements";
import { MASK_BRUSH_RADIUS_MM, type DwiGrid } from "@/types/mask.types";

export type MaskTool = ViewerTool;

export type RoomPoint = { world: [number, number, number]; sequence: number };
export type RemoteMaskStroke = {
  indices: number[];
  value: 0 | 1;
};

type ViewerMaskSnapshots = {
  initialMask: Uint8Array;
  finalMask: Uint8Array;
  dimensions: [number, number, number];
  voxelSpacingMm: [number, number, number];
  dwiGrid: DwiGrid | null;
};

export type MaskViewerHandle = {
  undo: () => void;
  redo: () => void;
  reset: () => void;
  commitBaseline: (savedMask: Uint8Array) => void;
  lesionSlice: () => number | null;
  getMaskSnapshots: () => ViewerMaskSnapshots | null;
  pickPoint: (x: number, y: number) => RoomPoint | undefined;
  projectPoint: (point: RoomPoint) => [number, number] | undefined;
  applyRemoteStroke: (stroke: RemoteMaskStroke) => void;
};

export function fingerprint(data: ArrayLike<number>): number {
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) {
    hash ^= data[i] & 0xff;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

type SharedCamera = { zoom: number; pan_x: number; pan_y: number };

type Props = {
  remoteCamera?: SharedCamera;
  onCameraChange?: (camera: SharedCamera) => void;
  studyId: string;
  signed?: boolean;
  originalsOnly?: boolean;
  reportVersion?: number;
  consultationId?: string;
  referenceWorkingCopy?: boolean;
  volumeMl: number;
  side: string;
  territory: string;
  clusters: number;
  tool: MaskTool;
  showMask: boolean;
  showHeatmap: boolean;
  overlayOpacity: number;
  showScaleOverlay?: boolean;
  showOrientationMarker?: boolean;
  showReferenceCursors?: boolean;
  syncZoomPan?: boolean;
  layout: "triple" | "single";
  activeSequence: number;
  brushRadiusMm?: number;
  thresholdRange?: [number, number];
  companion?: ReactNode;
  slice: number;
  initialMaskOverrides?: Array<{ index: number; value: 0 | 1 }>;
  onSequenceClick?: (index: number) => void;
  onSliceChange: (index: number) => void;
  onDepthChange?: (depth: number) => void;
  onReady?: () => void;
  onLoadError?: () => void;
  onMaskSource?: (source: import("../../types/mask.types").MaskSource | null) => void;
  onMaskChange: (change: { volumeMl: number; clusters: number; dirty: boolean }) => void;
  onStrokeCommit?: (stroke: RemoteMaskStroke) => void;
  onHistoryChange: (history: { undo: boolean; redo: boolean }) => void;
};

const SEQUENCES = ["DWI", "ADC", "FLAIR"] as const;

function overlayColor(token: string, fallback: string): [number, number, number, number] {
  const cssColor = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const hex = /^#[0-9a-f]{6}$/i.test(cssColor) ? cssColor : getComputedStyle(document.documentElement).getPropertyValue(fallback).trim();
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error("Missing overlay token " + fallback);
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, 255];
}

const DEFAULT_VOI: Array<[number, number]> = [
  [25, 235],
  [15, 220],
  [20, 230],
];
const BRUSH = "CircularBrush";
const SPHERE_ERASER = "SphereEraser";
const ERASER = "CircularEraser";
const THRESHOLD = "CircularThreshold";
const SPHERE_BRUSH = "SphereBrush";
const Labelmap = toolEnums.SegmentationRepresentations.Labelmap;

const PRIMARY_TOOLS = {
  Select: WindowLevelTool,
  Pan: PanTool,
  Zoom: ZoomTool,
  StackScroll: StackScrollTool,
  PlanarRotate: PlanarRotateTool,
  WindowLevelRegion: WindowLevelRegionTool,
  Magnify: MagnifyTool,
  Length: LengthTool,
  Height: HeightTool,
  Bidirectional: BidirectionalTool,
  Angle: AngleTool,
  CobbAngle: CobbAngleTool,
  RectangleROI: RectangleROITool,
  EllipticalROI: EllipticalROITool,
  CircleROI: CircleROITool,
  PlanarFreehandROI: PlanarFreehandROITool,
  SplineROI: SplineROITool,
  LivewireContour: LivewireContourTool,
  Probe: ProbeTool,
  DragProbe: DragProbeTool,
  ArrowAnnotate: ArrowAnnotateTool,
  KeyImage: KeyImageTool,
  RectangleScissors: RectangleScissorsTool,
  CircleScissors: CircleScissorsTool,
  SphereScissors: SphereScissorsTool,
  RectangleROIThreshold: RectangleROIThresholdTool,
  PaintFill: PaintFillTool,
} as const;

const OVERLAY_TOOLS = [ScaleOverlayTool, OrientationMarkerTool, ReferenceCursors] as const;

const TOOL_NAMES: Partial<Record<ViewerTool, string>> = Object.fromEntries(
  Object.entries(PRIMARY_TOOLS).map(([mode, tool]) => [mode, tool.toolName]),
);
Object.assign(TOOL_NAMES, {
  Brush: BRUSH,
  SphereBrush: SPHERE_BRUSH,
  Eraser: ERASER,
  SphereEraser: SPHERE_ERASER,
  Thresh: THRESHOLD,
});

let cornerstoneReady: Promise<void> | null = null;

function ensureCornerstone() {
  if (!cornerstoneReady) {
    cornerstoneReady = Promise.resolve().then(() => {
      if (!isCornerstoneInitialized()) coreInit();
      imageLoader.registerImageLoader("local", (imageId) => {
        const image = cache.getImage(imageId);
        if (!image) {
          return { promise: Promise.reject(new Error(`No cached local image for ${imageId}`)) };
        }
        return { promise: Promise.resolve(image) };
      });
      toolsInit();
      addTool(BrushTool);
      for (const tool of Object.values(PRIMARY_TOOLS)) addTool(tool);
      for (const tool of OVERLAY_TOOLS) addTool(tool);
    }).catch(cause => {
      cornerstoneReady = null;
      throw cause;
    });
  }
  return cornerstoneReady;
}

type LiveProps = Props & { brushMm: number };

type Session = {
  followCamera: () => void;
  setTool: (tool: MaskTool) => void;
  setSyncZoomPan: (enabled: boolean) => void;
  present: () => void;
  jumpTo: (slice: number) => Promise<void>;
  setBrush: (mm: number) => void;
  setThreshold: (range: [number, number]) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  commitBaseline: (savedMask: Uint8Array) => void;
  lesionSlice: () => number | null;
  getMaskSnapshots: () => ViewerMaskSnapshots | null;
  applyRemoteStroke: (stroke: RemoteMaskStroke) => void;
  refresh: () => void;
  pickPoint: MaskViewerHandle["pickPoint"];
  projectPoint: MaskViewerHandle["projectPoint"];
  readPointer: (clientX: number, clientY: number) => void;
  destroy: () => void;
};

function CornerstoneMaskViewer(props: Props, ref: Ref<MaskViewerHandle>) {
  const [reload, setReload] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [maskAvailable, setMaskAvailable] = useState(false);
  const [signedMaskEmpty, setSignedMaskEmpty] = useState(false);
  const [signedMaskError, setSignedMaskError] = useState<string>();
  const [localBrushMm, setLocalBrushMm] = useState<number>(MASK_BRUSH_RADIUS_MM.initial);
  const brushMm = props.brushRadiusMm ?? localBrushMm;
  const [windows, setWindows] = useState(() =>
    DEFAULT_VOI.map(([lower, upper]) => ({
      ww: Math.round(upper - lower),
      wc: Math.round((upper + lower) / 2),
    })),
  );
  const [pointer, setPointer] = useState({ x: 0, y: 0, z: 0 });
  const [readout, setReadout] = useState({ totalMl: props.volumeMl, sliceMl: 0 });
  const elements = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const sessionRef = useRef<Session | null>(null);
  const propsRef = useRef<LiveProps>({ ...props, brushMm });
  propsRef.current = { ...props, brushMm };

  useImperativeHandle(ref, () => ({
    undo: () => sessionRef.current?.undo(),
    redo: () => sessionRef.current?.redo(),
    reset: () => sessionRef.current?.reset(),
    commitBaseline: (savedMask) => sessionRef.current?.commitBaseline(savedMask),
    lesionSlice: () => sessionRef.current?.lesionSlice() ?? null,
    getMaskSnapshots: () => sessionRef.current?.getMaskSnapshots() ?? null,
    pickPoint: (x, y) => sessionRef.current?.pickPoint(x, y),
    projectPoint: (point) => sessionRef.current?.projectPoint(point),
    applyRemoteStroke: (stroke) => sessionRef.current?.applyRemoteStroke(stroke),
  }));

  useEffect(() => {
    const owned = {
      engineId: "",
      toolGroupId: "",
      syncId: "",
      frameOfReference: "",
      volumeIds: [] as string[],
      segmentationIds: [] as string[],
    };
    let disposed = false;
    let session: Session | null = null;
    let sync: ReturnType<typeof synchronizers.createImageSliceSynchronizer> | null = null;
    let zoomPanSync: ReturnType<typeof synchronizers.createZoomPanSynchronizer> | null = null;
    let resizeObserver: ResizeObserver | undefined;
    const viewportListeners = new Map<number, AbortController>();

    const fail = (cause: unknown) => {
      if (disposed) return;
      propsRef.current.onLoadError?.();
      setError(cause instanceof TypeError ? "The MRI connection was interrupted."
        : cause instanceof Error ? cause.message : "Could not load the imaging series.");
    };

    setError("");
    void (async () => {
      try {
        // Let the series request run while the imaging engine initializes.
        const [series] = await Promise.all([
          loadAlignedIslesSeries(props.studyId, props.signed, props.consultationId, props.reportVersion, props.originalsOnly),
          ensureCornerstone(),
        ]);
        if (disposed) return;
        const source = series.maskSource;
        propsRef.current.onMaskSource?.(source);
        const canEditMask = () => !propsRef.current.signed && (
          source?.approvalStatus === "DRAFT" ||
          (source?.type === "DATASET_REFERENCE" && propsRef.current.referenceWorkingCopy === true)
        );

        const { cols, rows, depth, spacing, voiRanges } = series;
        propsRef.current.onDepthChange?.(depth);

        const stamp = `${props.studyId}-${Math.random().toString(36).slice(2, 8)}`;
        const frameOfReference = `frame-${stamp}`;
        owned.frameOfReference = frameOfReference;
        const imageIds = SEQUENCES.map((name) => `local:${stamp}:${name}`);
        const maskId = `seg:${stamp}:mask`;
        const baselineId = `seg:${stamp}:baseline`;
        const heatId = `seg:${stamp}:heat`;
        const engineId = `engine-${stamp}`;
        const toolGroupId = `tools-${stamp}`;
        owned.engineId = engineId;
        owned.toolGroupId = toolGroupId;
        owned.volumeIds = [...imageIds, maskId, baselineId, heatId];
        owned.segmentationIds = [maskId, baselineId, heatId];
        const viewportIds = SEQUENCES.map((name) => `vp-${stamp}-${name}`);

        const pixels = [series.dwi, series.adc, series.flair];
        const metadata = (modalitySeries: string): Types.Metadata => ({
          BitsAllocated: 8,
          BitsStored: 8,
          SamplesPerPixel: 1,
          HighBit: 7,
          PhotometricInterpretation: "MONOCHROME2",
          PixelRepresentation: 0,
          Modality: "MR",
          SeriesInstanceUID: modalitySeries,
          ImageOrientationPatient: [1, 0, 0, 0, 1, 0],
          PixelSpacing: [spacing[0], spacing[1]],
          FrameOfReferenceUID: frameOfReference,
          Columns: cols,
          Rows: rows,
          voiLut: [{ windowWidth: 210, windowCenter: 130 }],
          VOILUTFunction: "LINEAR",
        });

        pixels.forEach((scalarData, index) => {
          const volume = volumeLoader.createLocalVolume(imageIds[index], {
            metadata: metadata(`${props.studyId}-${SEQUENCES[index]}`),
            dimensions: [cols, rows, depth],
            spacing,
            origin: [0, 0, 0],
            direction: [1, 0, 0, 0, 1, 0, 0, 0, 1],
            scalarData,
          });
          volume.referencedImageIds = volume.imageIds.slice();
        });

        const startingMask = new Uint8Array(series.mask);
        if (propsRef.current.consultationId && propsRef.current.initialMaskOverrides?.length) {
          for (const item of propsRef.current.initialMaskOverrides) {
            if (item.index >= 0 && item.index < startingMask.length) {
              startingMask[item.index] = item.value;
            }
          }
        }

        const maskVolume = volumeLoader.createAndCacheDerivedLabelmapVolume(imageIds[0], { volumeId: maskId });
        const baselineVolume = volumeLoader.createAndCacheDerivedLabelmapVolume(imageIds[0], { volumeId: baselineId });
        const heatVolume = volumeLoader.createAndCacheDerivedLabelmapVolume(imageIds[0], { volumeId: heatId });
        maskVolume.voxelManager?.setCompleteScalarDataArray?.(startingMask);
        baselineVolume.voxelManager?.setCompleteScalarDataArray?.(series.mask);
        heatVolume.voxelManager?.setCompleteScalarDataArray?.(series.heatmap);
        maskVolume.modified();
        baselineVolume.modified();
        heatVolume.modified();

        const initialMask = new Uint8Array(series.mask);
        const initialMark = fingerprint(initialMask);
        let cleanMark = initialMark;
        let strokeBeforeSnapshot: Uint8Array | null = null;

        const segmentConfig = (label: string, indexes: number[]) => ({
          label,
          segments: Object.fromEntries(
            indexes.map((segmentIndex) => [
              segmentIndex,
              { label: `${label} ${segmentIndex}`, segmentIndex, locked: false, cachedStats: {}, active: segmentIndex === 1 },
            ]),
          ),
        });
        segmentation.addSegmentations([
          {
            segmentationId: maskId,
            representation: { type: Labelmap, data: { volumeId: maskId, referencedVolumeId: imageIds[0] } },
            config: segmentConfig("Lesion", [1]),
          },
          {
            segmentationId: baselineId,
            representation: { type: Labelmap, data: { volumeId: baselineId, referencedVolumeId: imageIds[0] } },
            config: segmentConfig("Previous mask", [1]),
          },
          {
            segmentationId: heatId,
            representation: { type: Labelmap, data: { volumeId: heatId, referencedVolumeId: imageIds[0] } },
            config: segmentConfig("Probability", [1, 2, 3]),
          },
        ]);
        segmentation.segmentIndex.setActiveSegmentIndex(maskId, 1);

        const toolGroup = ToolGroupManager.createToolGroup(toolGroupId);
        if (!toolGroup) throw new Error("Tool group was not created");
        for (const tool of Object.values(PRIMARY_TOOLS)) toolGroup.addTool(tool.toolName);
        for (const tool of OVERLAY_TOOLS) toolGroup.addTool(tool.toolName);
        toolGroup.addToolInstance(BRUSH, BrushTool.toolName, {
          activeStrategy: "FILL_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(SPHERE_BRUSH, BrushTool.toolName, {
          activeStrategy: "FILL_INSIDE_SPHERE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(ERASER, BrushTool.toolName, {
          activeStrategy: "ERASE_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(SPHERE_ERASER, BrushTool.toolName, {
          activeStrategy: "ERASE_INSIDE_SPHERE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(THRESHOLD, BrushTool.toolName, {
          activeStrategy: "THRESHOLD_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolUtilities.segmentation.setBrushThresholdForToolGroup(toolGroupId, {
          range: propsRef.current.thresholdRange ?? [140, 255],
          isDynamic: true,
          dynamicRadius: 4,
        });
        toolGroup.setToolActive(StackScrollTool.toolName, {
          bindings: [{ mouseButton: toolEnums.MouseBindings.Wheel }],
        });
        toolGroup.setToolActive(PanTool.toolName, {
          bindings: [{ mouseButton: toolEnums.MouseBindings.Auxiliary }],
        });

        const engine = new RenderingEngine(engineId);
        const sliceSync = synchronizers.createImageSliceSynchronizer(`slice-${stamp}`);
        zoomPanSync = synchronizers.createZoomPanSynchronizer(`zoom-pan-${stamp}`);
        sync = sliceSync;
        owned.syncId = sliceSync.id;

        const paintNames = [BRUSH, SPHERE_BRUSH, ERASER, SPHERE_ERASER, THRESHOLD];
        const activate = (toolName: string, button: toolEnums.MouseBindings) => {
          toolGroup.setToolPassive(toolName, { removeAllBindings: true });
          toolGroup.setToolActive(toolName, { bindings: [{ mouseButton: button }] });
        };
        const setTool = (tool: MaskTool) => {
          for (const [mode, name] of Object.entries(TOOL_NAMES)) {
            if (!name) continue;
            const currentMode = toolGroup.getToolOptions(name)?.mode;
            if (ANNOTATION_TOOLS.has(mode as ViewerTool)) {
              if (currentMode !== toolEnums.ToolModes.Passive) {
                toolGroup.setToolPassive(name, { removeAllBindings: true });
              }
            } else if (currentMode !== toolEnums.ToolModes.Disabled) {
              toolGroup.setToolDisabled(name);
            }
          }
          activate(PanTool.toolName, toolEnums.MouseBindings.Auxiliary);
          activate(ZoomTool.toolName, toolEnums.MouseBindings.Secondary);
          toolGroup.setToolActive(StackScrollTool.toolName, {
            bindings: [{ mouseButton: toolEnums.MouseBindings.Wheel }],
          });
          const requested = MASK_EDIT_TOOLS.has(tool) && !canEditMask() ? "Select" : tool;
          const name = TOOL_NAMES[requested] ?? WindowLevelTool.toolName;
          if (name === ZoomTool.toolName) {
            toolGroup.setToolActive(name, { bindings: [
              { mouseButton: toolEnums.MouseBindings.Primary },
              { mouseButton: toolEnums.MouseBindings.Secondary },
            ] });
          } else if (name === PanTool.toolName) {
            toolGroup.setToolActive(name, { bindings: [
              { mouseButton: toolEnums.MouseBindings.Primary },
              { mouseButton: toolEnums.MouseBindings.Auxiliary },
            ] });
          } else if (name === StackScrollTool.toolName) {
            toolGroup.setToolActive(name, { bindings: [
              { mouseButton: toolEnums.MouseBindings.Primary },
              { mouseButton: toolEnums.MouseBindings.Wheel },
            ] });
          } else {
            activate(name, toolEnums.MouseBindings.Primary);
          }
        };

        const contourColor = overlayColor("--mask-contour", "--ds-mask-contour");
        const rimColor = overlayColor("--mask-rim", "--ds-mask-rim");
        const previousMaskColor = overlayColor("--muted", "--ds-text-secondary");
        const overlayModes = new Map<string, boolean>();
        const applyPresentation = () => {
          const { showMask, showHeatmap, overlayOpacity, tool } = propsRef.current;
          for (const [name, enabled] of [
            [ScaleOverlayTool.toolName, propsRef.current.showScaleOverlay],
            [OrientationMarkerTool.toolName, propsRef.current.showOrientationMarker],
            [ReferenceCursors.toolName, propsRef.current.showReferenceCursors],
          ] as const) {
            if (overlayModes.get(name) === Boolean(enabled)) continue;
            if (enabled && name === ReferenceCursors.toolName) toolGroup.setToolActive(name);
            else if (enabled) toolGroup.setToolEnabled(name);
            else toolGroup.setToolDisabled(name);
            overlayModes.set(name, Boolean(enabled));
          }
          const alpha = Math.min(1, Math.max(0, overlayOpacity / 100));
          for (const viewportId of viewportIds) {
            if (!engine.getViewport(viewportId)) continue;
            segmentation.config.style.setRenderInactiveSegmentations(viewportId, true);
            segmentation.config.style.setStyle(
              { type: Labelmap, segmentationId: maskId },
              {
                renderFill: true,
                renderOutline: true,
                outlineWidth: 2,
                fillAlpha: alpha,
                renderFillInactive: true,
                fillAlphaInactive: alpha,
                renderOutlineInactive: true,
              },
            );
            segmentation.config.style.setStyle(
              { type: Labelmap, segmentationId: baselineId },
              {
                renderFill: false,
                renderOutline: true,
                outlineWidth: 2,
                outlineOpacity: 1,
                renderOutlineInactive: true,
                outlineOpacityInactive: 1,
                renderFillInactive: false,
              },
            );
            segmentation.config.style.setStyle(
              { type: Labelmap, segmentationId: heatId },
              {
                renderFill: true,
                renderOutline: false,
                fillAlpha: Math.min(0.55, alpha),
                renderFillInactive: true,
                fillAlphaInactive: Math.min(0.55, alpha),
                renderOutlineInactive: false,
              },
            );
            segmentation.config.color.setSegmentIndexColor(viewportId, maskId, 1, contourColor);
            segmentation.config.color.setSegmentIndexColor(viewportId, baselineId, 1, previousMaskColor);
            segmentation.config.color.setSegmentIndexColor(viewportId, heatId, 1, contourColor);
            segmentation.config.color.setSegmentIndexColor(viewportId, heatId, 2, rimColor);
            segmentation.config.visibility.setSegmentationRepresentationVisibility(viewportId, { segmentationId: maskId }, showMask);
            segmentation.config.visibility.setSegmentationRepresentationVisibility(viewportId, { segmentationId: heatId }, showHeatmap);
            segmentation.config.visibility.setSegmentationRepresentationVisibility(viewportId, { segmentationId: baselineId }, tool === "Compare");
            segmentation.activeSegmentation.setActiveSegmentation(viewportId, maskId);
          }
          engine.render();
        };

        let lastVolume = Number.NaN;
        let lastClusters = -1;
        let measuredMark: number | undefined;
        const signedMeasurements = series.signedMeasurements;
        let measurements = { volumeMl: signedMeasurements?.volume_ml ?? 0, clusters: signedMeasurements?.clusters ?? 0 };
        let lastDirty: boolean | null = null;
        let lastUndo = false;
        let lastRedo = false;
        const publish = () => {
          const scalars = maskVolume.voxelManager?.getCompleteScalarDataArray?.() ?? startingMask;
          const mark = fingerprint(scalars);
          if (!props.signed && mark !== measuredMark) {
            measurements = measureMask(scalars, cols, rows, depth, series.voxelMl);
            measuredMark = mark;
          }
          const { volumeMl, clusters } = measurements;
          const sliceIndex = Math.min(depth - 1, Math.max(0, propsRef.current.slice));
          const sliceMl = props.signed ? 0 : measureMaskSlice(scalars, sliceIndex, cols * rows, series.voxelMl);
          const dirty = mark !== cleanMark;
          setReadout({ totalMl: volumeMl, sliceMl });
          if (volumeMl !== lastVolume || clusters !== lastClusters || dirty !== lastDirty) {
            lastVolume = volumeMl;
            lastClusters = clusters;
            lastDirty = dirty;
            propsRef.current.onMaskChange({ volumeMl, clusters, dirty });
          }
          const memo = utilities.HistoryMemo.DefaultHistoryMemo;
          if (memo.canUndo !== lastUndo || memo.canRedo !== lastRedo) {
            lastUndo = memo.canUndo;
            lastRedo = memo.canRedo;
            propsRef.current.onHistoryChange({ undo: memo.canUndo, redo: memo.canRedo });
          }
        };

        const captureRoomMask = () => {
          if (!propsRef.current.consultationId || strokeBeforeSnapshot) return;
          const data = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
          if (data) strokeBeforeSnapshot = new Uint8Array(data);
        };
        let streamTimer: number | undefined;
        const flushStrokeDiff = (finish = true) => {
          window.clearTimeout(streamTimer);
          streamTimer = undefined;
          const before = strokeBeforeSnapshot;
          if (!before) return;
          if (finish) strokeBeforeSnapshot = null;
          const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
          if (current && propsRef.current.consultationId)
            collectMaskChanges(before, current, (delta) => propsRef.current.onStrokeCommit?.(delta));
        };

        const scheduleStroke = () => {
          if (propsRef.current.consultationId && strokeBeforeSnapshot && streamTimer === undefined)
            streamTimer = window.setTimeout(() => flushStrokeDiff(false), 75);
        };

        let sliceLock = false;
        let jumpVersion = 0;
        let applyingCamera = false;
        let resizing = false;
        const jumpTo = async (slice: number) => {
          const clamped = Math.min(depth - 1, Math.max(0, slice));
          const indices =
            propsRef.current.layout === "single" ? [propsRef.current.activeSequence] : [0, 1, 2];

          const version = ++jumpVersion;
          sliceLock = true;
          try {
            for (const index of indices) {
              if (version !== jumpVersion || disposed) return;
              const element = elements.current[index];
              const viewport = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
              if (!element || !viewport || viewport.getSliceIndex() === clamped) continue;
              await utilities.jumpToSlice(element, { imageIndex: clamped, volumeId: imageIds[index] });
            }
          } finally {
            if (version === jumpVersion) sliceLock = false;
          }
        };

        // Pan travels as a fraction of the fitted canvas so different screen sizes can follow.
        const applyRoomCamera = () => {
          const camera = propsRef.current.remoteCamera;
          if (!camera || resizing || disposed) return;
          const { zoom, pan_x, pan_y } = camera;
          if (![zoom, pan_x, pan_y].every(Number.isFinite) || zoom <= 0) return;
          for (const index of viewportListeners.keys()) {
            const vp = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
            const scale = Math.min(vp.element.clientWidth, vp.element.clientHeight);
            if (!scale) continue;
            vp.setZoom(zoom);
            // setPan ignores moves below one pixel. Preserve the shared subpixel
            // center after zooming without changing this sequence's slice plane.
            const [x, y] = vp.getPan();
            const origin = vp.canvasToWorld([0, 0]);
            const target = vp.canvasToWorld([pan_x * scale - x, pan_y * scale - y]);
            const { position, focalPoint } = vp.getCamera();
            if (!position || !focalPoint) continue;
            const translate = (point: Types.Point3): Types.Point3 => [
              point[0] + origin[0] - target[0],
              point[1] + origin[1] - target[1],
              point[2] + origin[2] - target[2],
            ];
            vp.setCamera({ position: translate(position), focalPoint: translate(focalPoint) });
            vp.render();
          }
        };
        let cameraTimer: number | undefined;
        const followCamera = () => {
          if (!propsRef.current.remoteCamera) return;
          window.clearTimeout(cameraTimer);
          cameraTimer = undefined;
          applyingCamera = true;
          try {
            applyRoomCamera();
          } finally {
            applyingCamera = false;
          }
        };
        const publishCamera = (index: number) => {
          if (!propsRef.current.onCameraChange || cameraTimer != null) return;
          cameraTimer = window.setTimeout(() => {
            cameraTimer = undefined;
            if (disposed || resizing || !viewportListeners.has(index)) return;
            const vp = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
            const scale = Math.min(vp.element.clientWidth, vp.element.clientHeight);
            if (!scale) return;
            const [x, y] = vp.getPan();
            const shared = propsRef.current.remoteCamera;
            if (shared && Math.abs(shared.zoom - vp.getZoom()) < 1e-6 &&
                Math.abs(shared.pan_x * scale - x) < 0.5 && Math.abs(shared.pan_y * scale - y) < 0.5) return;
            propsRef.current.onCameraChange?.({ zoom: vp.getZoom(), pan_x: x / scale, pan_y: y / scale });
          }, 80);
        };
        const attach = async (index: number) => {
          const element = elements.current[index];
          if (!element || element.clientWidth === 0 || engine.getViewport(viewportIds[index])) return;
          engine.enableElement({
            viewportId: viewportIds[index],
            type: Enums.ViewportType.ORTHOGRAPHIC,
            element,
            defaultOptions: {
              orientation: Enums.OrientationAxis.AXIAL,
              background: [0.0, 0.0, 0.0],
            },
          });
          toolGroup.addViewport(viewportIds[index], engineId);
          overlayModes.clear();
          sliceSync.add({ renderingEngineId: engineId, viewportId: viewportIds[index] });
          if (propsRef.current.syncZoomPan) zoomPanSync?.add({ renderingEngineId: engineId, viewportId: viewportIds[index] });
          await setVolumesForViewports(
            engine,
            [
              {
                volumeId: imageIds[index],
                callback: ({ volumeActor }) => {
                  const [lower, upper] = voiRanges[index];
                  volumeActor.getProperty().getRGBTransferFunction(0).setMappingRange(lower, upper);
                },
              },
            ],
            [viewportIds[index]],
          );
          if (disposed) return;
          const viewport = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
          viewport.setProperties({ voiRange: { lower: voiRanges[index][0], upper: voiRanges[index][1] } });
          segmentation.addLabelmapRepresentationToViewport(viewportIds[index], [
            { segmentationId: maskId },
            { segmentationId: baselineId },
            { segmentationId: heatId },
          ]);
          segmentation.activeSegmentation.setActiveSegmentation(viewportIds[index], maskId);
          const listeners = new AbortController();
          viewportListeners.set(index, listeners);
          const { signal } = listeners;
          const beginStroke = () => {
            const t = propsRef.current.tool;
            if (canEditMask() && MASK_EDIT_TOOLS.has(t)) {
              const cur = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
              if (cur && !strokeBeforeSnapshot) strokeBeforeSnapshot = new Uint8Array(cur);
            }
          };
          const endStroke = () => {
            requestAnimationFrame(() => {
              if (disposed || signal.aborted) return;
              flushStrokeDiff();
              publish();
            });
          };
          // Capture before Cornerstone paints the first dab, including single clicks.
          element.addEventListener("pointerdown", beginStroke, { capture: true, signal });
          element.addEventListener("pointermove", scheduleStroke, { capture: true, signal });
          element.addEventListener("pointercancel", endStroke, { capture: true, signal });
          element.addEventListener("pointerup", endStroke, { capture: true, signal });
          element.addEventListener(toolEnums.Events.MOUSE_DOWN, beginStroke, { signal });
          element.addEventListener(toolEnums.Events.TOUCH_START, beginStroke, { signal });
          element.addEventListener(toolEnums.Events.MOUSE_UP, endStroke, { signal });
          element.addEventListener(toolEnums.Events.TOUCH_END, endStroke, { signal });
          element.addEventListener(toolEnums.Events.TOUCH_TAP, endStroke, { signal });
          let cameraPending = false;
          element.addEventListener(Enums.Events.CAMERA_MODIFIED, () => {
            if (applyingCamera || sliceLock || resizing || cameraPending) return;
            // Adding a labelmap resets then restores the camera in the same turn.
            // Publish only the restored slice, never the intermediate center slice.
            cameraPending = true;
            queueMicrotask(() => {
              cameraPending = false;
              if (disposed || signal.aborted || sliceLock || resizing) return;
              const current = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
              publishCamera(index);
              const next = current?.getSliceIndex?.();
              if (typeof next === "number" && next !== propsRef.current.slice) propsRef.current.onSliceChange(next);
            });
          }, { signal });
          element.addEventListener(Enums.Events.VOI_MODIFIED, () => {
            const range = engine.getViewport(viewportIds[index])?.getProperties().voiRange;
            if (!range) return;
            setWindows((current) => {
              const next = current.slice();
              next[index] = {
                ww: Math.round(range.upper - range.lower),
                wc: Math.round((range.upper + range.lower) / 2),
              };
              return next;
            });
          }, { signal });
        };

        const detach = (index: number) => {
          const viewportId = viewportIds[index];
          if (!engine.getViewport(viewportId)) return;
          viewportListeners.get(index)?.abort();
          viewportListeners.delete(index);
          sliceSync.remove({ renderingEngineId: engineId, viewportId });
          zoomPanSync?.remove({ renderingEngineId: engineId, viewportId });
          toolGroup.removeViewports(engineId, viewportId);
          overlayModes.clear();
          for (const segmentationId of [maskId, baselineId, heatId]) {
            segmentation.removeLabelmapRepresentation(viewportId, segmentationId);
          }
          engine.disableElement(viewportId);
        };

        const syncLayout = async () => {
          resizing = true;
          zoomPanSync?.setEnabled(false);
          sliceSync.setEnabled(false);
          const presentations = new Map([...viewportListeners.keys()].map(index => {
            const vp = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
            return [index, { zoom: vp.getZoom(), pan: vp.getPan() }] as const;
          }));
          try {
            for (let index = 0; index < SEQUENCES.length; index++) {
              if (disposed) return;
              const element = elements.current[index];
              if (element?.clientWidth && element.clientHeight) await attach(index);
              else detach(index);
            }
            if (disposed || !viewportListeners.size) return;
            engine.resize(true, true);
            for (const index of viewportListeners.keys()) {
              const vp = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
              const previous = presentations.get(index);
              if (previous) {
                // Refit to the new canvas before restoring the reader's relative zoom.
                vp.resetCamera({ resetRotation: false, resetOrientation: false, suppressEvents: true });
                vp.setZoom(previous.zoom);
                vp.setPan(previous.pan);
              }
            }
            const targetSlice =
              propsRef.current.slice >= depth ? Math.floor(depth / 2) : propsRef.current.slice;
            await jumpTo(targetSlice);
            if (disposed) return;
            if (propsRef.current.slice >= depth) {
              propsRef.current.onSliceChange(Math.floor(depth / 2));
            } else if (targetSlice !== propsRef.current.slice) {
              await jumpTo(propsRef.current.slice);
            }
            setTool(propsRef.current.tool);
            applyPresentation();
          } finally {
            sliceSync.setEnabled(true);
            zoomPanSync?.setEnabled(Boolean(propsRef.current.syncZoomPan));
            resizing = false;
            followCamera();
          }
        };

        const writeMask = (data: ArrayLike<number>) => {
          maskVolume.voxelManager?.setCompleteScalarDataArray?.(data);
          maskVolume.modified();
          segmentation.triggerSegmentationEvents.triggerSegmentationDataModified(maskId);
        };

        session = {
          followCamera,
          setTool,
          setSyncZoomPan: (enabled) => {
            for (const viewportId of viewportIds) {
              if (!engine.getViewport(viewportId)) continue;
              const info = { renderingEngineId: engineId, viewportId };
              if (enabled) zoomPanSync?.add(info);
              else zoomPanSync?.remove(info);
            }
          },
          present: applyPresentation,
          jumpTo,
          setBrush: (mm: number) => {
            for (const name of paintNames) toolUtilities.segmentation.setBrushSizeForToolGroup(toolGroupId, mm, name);
          },
          setThreshold: (range) => {
            toolUtilities.segmentation.setBrushThresholdForToolGroup(toolGroupId, {
              range,
              isDynamic: true,
              dynamicRadius: 4,
            });
          },
          refresh: () => publish(),
          undo: () => {
            captureRoomMask();
            utilities.HistoryMemo.DefaultHistoryMemo.undo();
            flushStrokeDiff();
            publish();
          },
          redo: () => {
            captureRoomMask();
            utilities.HistoryMemo.DefaultHistoryMemo.redo();
            flushStrokeDiff();
            publish();
          },
          reset: () => {
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            const before = current ? new Uint8Array(current) : new Uint8Array(initialMask);
            const markedClean = cleanMark;
            cleanMark = initialMark;
            if (propsRef.current.consultationId) strokeBeforeSnapshot = before;
            writeMask(initialMask);
            if (propsRef.current.consultationId) flushStrokeDiff();
            utilities.HistoryMemo.DefaultHistoryMemo.push({
              id: `reset-${stamp}-${Date.now()}`,
              operationType: "segmentation",
              restoreMemo: (isUndo?: boolean) => {
                cleanMark = isUndo ? markedClean : initialMark;
                writeMask(isUndo ? before : initialMask);
                publish();
              },
            });
            publish();
          },
          commitBaseline: (savedMask) => {
            baselineVolume.voxelManager?.setCompleteScalarDataArray?.(savedMask);
            baselineVolume.modified();
            segmentation.triggerSegmentationEvents.triggerSegmentationDataModified(baselineId);
            cleanMark = fingerprint(savedMask);
            applyPresentation();
            publish();
          },
          lesionSlice: () => {
            const data = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            const index = propsRef.current.layout === "single" ? propsRef.current.activeSequence : 0;
            const viewport = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
            if (!data || !viewport) return null;
            let largest = 0;
            let plane = -1;
            const stride = cols * rows;
            for (let z = 0; z < depth; z++) {
              let count = 0;
              for (let i = z * stride; i < (z + 1) * stride; i++) {
                if (data[i] > 0) count++;
              }
              if (count > largest) {
                largest = count;
                plane = z;
              }
            }
            if (plane < 0) return null;
            // Local volumes share an identity direction. Scroll indices follow the camera normal.
            const normal = viewport.getCamera().viewPlaneNormal;
            if (!normal) return null;
            return normal[2] < 0 ? depth - 1 - plane : plane;
          },
          getMaskSnapshots: () => {
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            if (!current) return null;
            return {
              initialMask: new Uint8Array(initialMask),
              finalMask: new Uint8Array(current),
              dimensions: [cols, rows, depth],
              voxelSpacingMm: [...spacing],
              dwiGrid: series.dwiGrid,
            };
          },
          applyRemoteStroke: (stroke) => {
            if (!propsRef.current.consultationId || propsRef.current.signed) return;
            const manager = maskVolume.voxelManager;
            if (!manager) return;
            if (strokeBeforeSnapshot) flushStrokeDiff(false);
            const slices = applyMaskDelta(manager, stroke, cols * rows, depth, strokeBeforeSnapshot);
            if (!slices.length) return;
            maskVolume.modified();
            segmentation.triggerSegmentationEvents.triggerSegmentationDataModified(maskId, slices);
            engine.render();
          },
          pickPoint: (x, y) => {
            for (const [sequence, element] of elements.current.entries()) {
              const rect = element?.getBoundingClientRect();
              if (!rect?.width || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue;
              const viewport = engine.getViewport(viewportIds[sequence]);
              if (viewport) return { sequence, world: viewport.canvasToWorld([x - rect.left, y - rect.top]) };
            }
          },
          projectPoint: ({ sequence, world }) => {
            const index = elements.current[sequence]?.clientWidth
              ? sequence : elements.current.findIndex((element) => element?.clientWidth);
            if (index < 0) return;
            const rect = elements.current[index]?.getBoundingClientRect();
            const viewport = engine.getViewport(viewportIds[index]);
            if (!rect || !viewport) return;
            const [x, y] = viewport.worldToCanvas(world);
            if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height)
              return [rect.left + x, rect.top + y];
          },
          readPointer: (clientX: number, clientY: number) => {
            for (let index = 0; index < SEQUENCES.length; index++) {
              const element = elements.current[index];
              const viewport = engine.getViewport(viewportIds[index]);
              if (!element || !viewport) continue;
              const rect = element.getBoundingClientRect();
              if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) continue;
              const world = viewport.canvasToWorld([clientX - rect.left, clientY - rect.top]);
              setPointer({ x: world[0], y: world[1], z: world[2] });
              return;
            }
          },
          destroy: () => undefined,
        };

        const onEdited = (event: Event) => {
          const detail = (event as CustomEvent<{ segmentationId?: string }>).detail;
          if (detail?.segmentationId && detail.segmentationId !== maskId) return;
          scheduleStroke();
          publish();
        };
        const onThresholdROICompleted = (event: Event) => {
          const annotation = (event as CustomEvent<{
            annotation?: {
              metadata?: { toolName?: string; enabledElement?: { viewportId?: string } };
              data?: { handles?: { points?: Array<[number, number, number]> } };
            };
          }>).detail?.annotation;
          if (annotation?.metadata?.toolName !== RectangleROIThresholdTool.toolName ||
              propsRef.current.tool !== "RectangleROIThreshold" || !canEditMask()) return;
          const sourceIndex = viewportIds.indexOf(annotation?.metadata?.enabledElement?.viewportId ?? "");
          const points = annotation?.data?.handles?.points;
          const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
          if (sourceIndex < 0 || !points?.length || !current) return;
          const x0 = Math.max(0, Math.floor(Math.min(...points.map((point) => point[0])) / spacing[0]));
          const x1 = Math.min(cols - 1, Math.ceil(Math.max(...points.map((point) => point[0])) / spacing[0]));
          const y0 = Math.max(0, Math.floor(Math.min(...points.map((point) => point[1])) / spacing[1]));
          const y1 = Math.min(rows - 1, Math.ceil(Math.max(...points.map((point) => point[1])) / spacing[1]));
          const z = Math.round(points[0][2] / spacing[2]);
          if (z < 0 || z >= depth || x0 > x1 || y0 > y1) return;
          const next = new Uint8Array(current);
          const source = pixels[sourceIndex];
          const [thresholdMin, thresholdMax] = propsRef.current.thresholdRange ?? [140, 255];
          let changed = false;
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const index = z * cols * rows + y * cols + x;
              if (source[index] >= thresholdMin && source[index] <= thresholdMax && next[index] !== 1) {
                next[index] = 1;
                changed = true;
              }
            }
          }
          if (!changed) return;
          const before = new Uint8Array(current);
          strokeBeforeSnapshot ??= before;
          writeMask(next);
          utilities.HistoryMemo.DefaultHistoryMemo.push({
            id: `threshold-roi-${stamp}-${Date.now()}`,
            operationType: "segmentation",
            restoreMemo: (isUndo?: boolean) => {
              writeMask(isUndo ? before : next);
              publish();
            },
          });
          flushStrokeDiff();
          publish();
        };
        eventTarget.addEventListener(toolEnums.Events.SEGMENTATION_DATA_MODIFIED, onEdited);
        eventTarget.addEventListener(toolEnums.Events.ANNOTATION_COMPLETED, onThresholdROICompleted);
        eventTarget.addEventListener("CORNERSTONE_TOOLS_HISTORY_UNDO", onEdited);
        eventTarget.addEventListener("CORNERSTONE_TOOLS_HISTORY_REDO", onEdited);

        session.destroy = () => {
          window.clearTimeout(streamTimer);
          eventTarget.removeEventListener(toolEnums.Events.SEGMENTATION_DATA_MODIFIED, onEdited);
          eventTarget.removeEventListener(toolEnums.Events.ANNOTATION_COMPLETED, onThresholdROICompleted);
          eventTarget.removeEventListener("CORNERSTONE_TOOLS_HISTORY_UNDO", onEdited);
          eventTarget.removeEventListener("CORNERSTONE_TOOLS_HISTORY_REDO", onEdited);
        };

        await syncLayout();
        if (disposed) return;
        let pendingResize = Promise.resolve();
        resizeObserver = new ResizeObserver(() => {
          pendingResize = pendingResize.then(() => {
            if (!disposed) return syncLayout();
          }).catch(fail);
        });
        elements.current.forEach((element) => {
          if (element) resizeObserver?.observe(element);
        });
        sessionRef.current = session;
        session.setBrush(propsRef.current.brushMm);
        session.setThreshold(propsRef.current.thresholdRange ?? [140, 255]);
        setMaskAvailable(series.maskAvailable);
        setSignedMaskEmpty(series.signedMeasurements?.foreground_voxels === 0);
        setSignedMaskError(series.signedMaskError);
        publish();
        setReady(true);
        propsRef.current.onReady?.();
      } catch (cause) {
        fail(cause);
      }
    })();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      viewportListeners.forEach((controller) => controller.abort());
      session?.destroy();
      sessionRef.current = null;
      try {
        sync?.destroy();
        zoomPanSync?.destroy();
      } catch {
        /* synchronizer may already be gone */
      }
      const engine = owned.engineId ? getRenderingEngine(owned.engineId) : undefined;
      teardown(owned, engine);
      utilities.HistoryMemo.DefaultHistoryMemo.size = 50;
      setReady(false);
    };
  }, [props.studyId, props.signed, props.consultationId, props.reportVersion, props.originalsOnly, reload]);

  useEffect(() => {
    sessionRef.current?.followCamera();
  }, [props.remoteCamera?.zoom, props.remoteCamera?.pan_x, props.remoteCamera?.pan_y]);

  useEffect(() => {
    sessionRef.current?.setTool(props.tool);
    sessionRef.current?.present();
  }, [props.tool, props.referenceWorkingCopy]);

  useEffect(() => {
    sessionRef.current?.present();
  }, [props.showMask, props.showHeatmap, props.overlayOpacity, props.showScaleOverlay, props.showOrientationMarker, props.showReferenceCursors]);

  useEffect(() => {
    void sessionRef.current?.jumpTo(props.slice).then(() => sessionRef.current?.refresh());
  }, [props.slice]);

  useEffect(() => {
    sessionRef.current?.setBrush(brushMm);
  }, [brushMm]);

  useEffect(() => {
    sessionRef.current?.setThreshold(props.thresholdRange ?? [140, 255]);
  }, [props.thresholdRange?.[0], props.thresholdRange?.[1]]);

  useEffect(() => {
    sessionRef.current?.setSyncZoomPan(Boolean(props.syncZoomPan));
  }, [props.syncZoomPan]);

  const painting = MASK_EDIT_TOOLS.has(props.tool);
  const gridClass = `scan-grid sequence-${props.activeSequence}${props.layout === "single" ? " layout-single" : ""}${props.companion ? " with-companion" : ""}`;

  return (
    <div className={gridClass} onMouseMove={(event) => sessionRef.current?.readPointer(event.clientX, event.clientY)}>
      {SEQUENCES.map((sequence, index) => (
        <div className={`scan scan-${index + 1}`} key={sequence}>
          {props.onSequenceClick ? (
            <button type="button" className="sequence-label"
              title={props.layout === "single" ? "Show all sequences" : `Enlarge ${sequence}`}
              onClick={() => props.onSequenceClick?.(index)}>{sequence}</button>
          ) : <span className="sequence-label">{sequence}</span>}
          <span className="scan-side left">R</span>
          <span className="scan-side right">L</span>
          <div
            ref={(node) => {
              elements.current[index] = node;
            }}
            className="cs-viewport"
            role="application"
            aria-label={props.originalsOnly ? `${sequence} original axial series` : `${sequence} axial series with the lesion mask`}
          />
          <div className="scan-hud" aria-hidden="true">
            <span>
              W {windows[index].ww}, L {windows[index].wc}
            </span>
            <span>
              x {pointer.x.toFixed(1)}, y {pointer.y.toFixed(1)}, z {pointer.z.toFixed(1)} mm
            </span>
          </div>
        </div>
      ))}
      {props.companion}
      {!ready && !error && <p className="cs-viewer-status" role="status">Loading MRI series…</p>}
      {error && (
        <p className="cs-viewer-status" role="alert">
          {error}{" "}
          {!ready && <button type="button" className="secondary-button" onClick={() => {
            invalidateStudySeriesCache(props.studyId);
            setReload(count => count + 1);
          }}>Retry MRI viewer</button>}
        </p>
      )}
      {ready && props.signed && !props.originalsOnly && !maskAvailable && (
        <p className="scan-empty-mask" role="status">
          {signedMaskError || "This report has no saved lesion outline."}
        </p>
      )}
      {ready && maskAvailable && (props.signed ? signedMaskEmpty : readout.totalMl === 0) && (
        <p className="scan-empty-mask">An empty outline does not rule out a lesion.</p>
      )}
      {ready && painting && props.brushRadiusMm === undefined && (
        <label className="cs-brush-overlay">
          Radius <span className="data-figure">{brushMm} mm</span>
          <input
            type="range"
            min={MASK_BRUSH_RADIUS_MM.min}
            max={MASK_BRUSH_RADIUS_MM.max}
            value={brushMm}
            aria-label="Brush radius in millimeters"
            onChange={(event) => setLocalBrushMm(Number(event.target.value))}
          />
        </label>
      )}
      {ready && !props.signed && props.tool === "Measure" && (
        <p className="cs-brush-overlay">
          This slice <span className="data-figure">{readout.sliceMl.toFixed(2)} mL</span> - Total lesion volume <span className="data-figure">{readout.totalMl.toFixed(1)} mL</span>
        </p>
      )}
    </div>
  );
}

function teardown(
  owned: { engineId: string; toolGroupId: string; frameOfReference: string; volumeIds: string[]; segmentationIds: string[] },
  engine: RenderingEngine | undefined,
) {
  for (const item of annotation.state.getAllAnnotations()) {
    if (item.metadata?.FrameOfReferenceUID === owned.frameOfReference && item.annotationUID) {
      annotation.state.removeAnnotation(item.annotationUID);
    }
  }
  for (const segmentationId of owned.segmentationIds) {
    try {
      segmentation.removeSegmentation(segmentationId);
    } catch {
      /* already removed */
    }
  }
  if (owned.toolGroupId) ToolGroupManager.destroyToolGroup(owned.toolGroupId);
  engine?.destroy();
  for (const volumeId of owned.volumeIds) {
    const volume = cache.getVolume(volumeId);
    const imageIds = volume && "imageIds" in volume ? volume.imageIds : [];
    cache.removeVolumeLoadObject(volumeId);
    if (imageIds) {
      for (const imageId of imageIds) cache.removeImageLoadObject(imageId, { force: true });
    }
  }
}

export default forwardRef(CornerstoneMaskViewer);
