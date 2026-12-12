import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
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
  BrushTool,
  Enums as toolEnums,
  init as toolsInit,
  PanTool,
  segmentation,
  StackScrollTool,
  synchronizers,
  ToolGroupManager,
  utilities as toolUtilities,
  WindowLevelTool,
  ZoomTool,
} from "@cornerstonejs/tools";
import {
  computeMaskVolumeMl,
  computeSliceVolumeMl,
  loadAlignedIslesSeries,
} from "@/services/niftiDataset";

export type MaskTool = "Select" | "Brush" | "Eraser" | "Thresh" | "Compare" | "Measure";

export type RemoteMaskStroke = {
  indices: number[];
  value: 0 | 1;
};

export type MaskViewerHandle = {
  undo: () => void;
  redo: () => void;
  reset: () => void;
  commitBaseline: () => void;
  getMaskSnapshots: () => {
    initialMask: Uint8Array;
    finalMask: Uint8Array;
    dimensions: [number, number, number];
    voxelSpacingMm: [number, number, number];
  } | null;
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

type Props = {
  studyId: string;
  signed?: boolean;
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
  layout: "triple" | "single";
  activeSequence: number;
  slice: number;
  initialMaskOverrides?: Array<{ index: number; value: 0 | 1 }>;
  onSliceChange: (index: number) => void;
  onDepthChange?: (depth: number) => void;
  onReady?: () => void;
  onMaskSource?: (source: import("../../types/mask.types").MaskSource | null) => void;
  onMaskChange: (change: { volumeMl: number; dirty: boolean }) => void;
  onStrokeCommit?: (stroke: RemoteMaskStroke) => void;
  onHistoryChange: (history: { undo: boolean; redo: boolean }) => void;
};

const SEQUENCES = ["DWI", "ADC", "FLAIR"] as const;

function overlayColor(token: string, fallback: string): [number, number, number, number] {
  const cssColor = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const hex = /^#[0-9a-f]{6}$/i.test(cssColor) ? cssColor : fallback;
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, 255];
}

const DEFAULT_VOI: Array<[number, number]> = [
  [25, 235],
  [15, 220],
  [20, 230],
];
const BRUSH = "CircularBrush";
const ERASER = "CircularEraser";
const THRESHOLD = "CircularThreshold";
const Labelmap = toolEnums.SegmentationRepresentations.Labelmap;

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
      addTool(PanTool);
      addTool(ZoomTool);
      addTool(WindowLevelTool);
      addTool(StackScrollTool);
    });
  }
  return cornerstoneReady;
}

type LiveProps = Props & { brushMm: number };

type Session = {
  setTool: (tool: MaskTool) => void;
  present: () => void;
  syncLayout: () => Promise<void>;
  jumpTo: (slice: number) => Promise<void>;
  setBrush: (mm: number) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  commitBaseline: () => void;
  getMaskSnapshots: () => {
    initialMask: Uint8Array;
    finalMask: Uint8Array;
    dimensions: [number, number, number];
    voxelSpacingMm: [number, number, number];
  } | null;
  applyRemoteStroke: (stroke: RemoteMaskStroke) => void;
  refresh: () => void;
  readPointer: (clientX: number, clientY: number) => void;
  destroy: () => void;
};

function CornerstoneMaskViewer(props: Props, ref: Ref<MaskViewerHandle>) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [maskAvailable, setMaskAvailable] = useState(false);
  const [signedMaskError, setSignedMaskError] = useState<string>();
  const [brushMm, setBrushMm] = useState(8);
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
    commitBaseline: () => sessionRef.current?.commitBaseline(),
    getMaskSnapshots: () => sessionRef.current?.getMaskSnapshots() ?? null,
    applyRemoteStroke: (stroke) => sessionRef.current?.applyRemoteStroke(stroke),
  }));

  useEffect(() => {
    const owned = {
      engineId: "",
      toolGroupId: "",
      syncId: "",
      volumeIds: [] as string[],
      segmentationIds: [] as string[],
    };
    let disposed = false;
    let session: Session | null = null;
    let sync: ReturnType<typeof synchronizers.createImageSliceSynchronizer> | null = null;

    const fail = (cause: unknown) => {
      if (disposed) return;
      setError(cause instanceof Error ? cause.message : "Could not load the imaging series.");
    };

    setError("");
    void (async () => {
      try {
        await ensureCornerstone();
        const series = await loadAlignedIslesSeries(props.studyId, props.signed, props.consultationId);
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
        if (canEditMask() && propsRef.current.initialMaskOverrides?.length) {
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
        toolGroup.addTool(WindowLevelTool.toolName);
        toolGroup.addTool(PanTool.toolName);
        toolGroup.addTool(ZoomTool.toolName);
        toolGroup.addTool(StackScrollTool.toolName);
        toolGroup.addToolInstance(BRUSH, BrushTool.toolName, {
          activeStrategy: "FILL_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(ERASER, BrushTool.toolName, {
          activeStrategy: "ERASE_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolGroup.addToolInstance(THRESHOLD, BrushTool.toolName, {
          activeStrategy: "THRESHOLD_INSIDE_CIRCLE",
          brushSize: propsRef.current.brushMm,
        });
        toolUtilities.segmentation.setBrushThresholdForToolGroup(toolGroupId, {
          range: [140, 255],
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
        sync = sliceSync;
        owned.syncId = sliceSync.id;

        const paintNames = [BRUSH, ERASER, THRESHOLD];
        const activate = (toolName: string, button: toolEnums.MouseBindings) => {
          toolGroup.setToolPassive(toolName, { removeAllBindings: true });
          toolGroup.setToolActive(toolName, { bindings: [{ mouseButton: button }] });
        };
        const setTool = (tool: MaskTool) => {
          for (const name of [WindowLevelTool.toolName, ZoomTool.toolName, ...paintNames]) {
            toolGroup.setToolPassive(name, { removeAllBindings: true });
          }
          const painting = tool === "Brush" || tool === "Eraser" || tool === "Thresh";
          if (painting && canEditMask()) {
            const name = tool === "Brush" ? BRUSH : tool === "Eraser" ? ERASER : THRESHOLD;
            activate(name, toolEnums.MouseBindings.Primary);
            activate(WindowLevelTool.toolName, toolEnums.MouseBindings.Secondary);
          } else {
            activate(WindowLevelTool.toolName, toolEnums.MouseBindings.Primary);
            activate(ZoomTool.toolName, toolEnums.MouseBindings.Secondary);
          }
        };

        const contourColor = overlayColor("--mask-contour", "#61b8be");
        const rimColor = overlayColor("--mask-rim", "#57969b");
        const previousMaskColor = overlayColor("--muted", "#a8b1b7");
        const applyPresentation = () => {
          const { showMask, showHeatmap, overlayOpacity, tool } = propsRef.current;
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
        let lastDirty: boolean | null = null;
        let lastUndo = false;
        let lastRedo = false;
        const publish = () => {
          const scalars = maskVolume.voxelManager?.getCompleteScalarDataArray?.() ?? startingMask;
          const volumeMl = computeMaskVolumeMl(scalars, spacing);
          const sliceIndex = Math.min(depth - 1, Math.max(0, propsRef.current.slice));
          const sliceMl = computeSliceVolumeMl(scalars, sliceIndex, cols, rows, spacing);
          const dirty = fingerprint(scalars) !== cleanMark;
          setReadout({ totalMl: volumeMl, sliceMl });
          if (volumeMl !== lastVolume || dirty !== lastDirty) {
            lastVolume = volumeMl;
            lastDirty = dirty;
            propsRef.current.onMaskChange({ volumeMl, dirty });
          }
          const memo = utilities.HistoryMemo.DefaultHistoryMemo;
          if (memo.canUndo !== lastUndo || memo.canRedo !== lastRedo) {
            lastUndo = memo.canUndo;
            lastRedo = memo.canRedo;
            propsRef.current.onHistoryChange({ undo: memo.canUndo, redo: memo.canRedo });
          }
        };

        const flushStrokeDiff = () => {
          if (!strokeBeforeSnapshot) return;
          const before = strokeBeforeSnapshot;
          strokeBeforeSnapshot = null;
          const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
          if (!current) return;

          const added: number[] = [];
          const removed: number[] = [];
          const len = Math.min(before.length, current.length);
          for (let i = 0; i < len; i++) {
            const prevVal = before[i] > 0 ? 1 : 0;
            const nextVal = current[i] > 0 ? 1 : 0;
            if (prevVal === 0 && nextVal === 1) added.push(i);
            else if (prevVal === 1 && nextVal === 0) removed.push(i);
          }
          if (added.length > 0) {
            propsRef.current.onStrokeCommit?.({ indices: added, value: 1 });
          }
          if (removed.length > 0) {
            propsRef.current.onStrokeCommit?.({ indices: removed, value: 0 });
          }
        };

        let sliceLock = false;
        const jumpTo = async (slice: number) => {
          const clamped = Math.min(depth - 1, Math.max(0, slice));
          const indices =
            propsRef.current.layout === "single" ? [propsRef.current.activeSequence] : [0, 1, 2];

          sliceLock = true;
          try {
            for (const index of indices) {
              const element = elements.current[index];
              const viewport = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
              if (!element || !viewport || viewport.getSliceIndex() === clamped) continue;
              await utilities.jumpToSlice(element, { imageIndex: clamped, volumeId: imageIds[index] });
            }
          } finally {
            sliceLock = false;
          }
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
          sliceSync.add({ renderingEngineId: engineId, viewportId: viewportIds[index] });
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
          const viewport = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
          viewport.setProperties({ voiRange: { lower: voiRanges[index][0], upper: voiRanges[index][1] } });
          segmentation.addLabelmapRepresentationToViewport(viewportIds[index], [
            { segmentationId: maskId },
            { segmentationId: baselineId },
            { segmentationId: heatId },
          ]);
          segmentation.activeSegmentation.setActiveSegmentation(viewportIds[index], maskId);
          element.addEventListener(toolEnums.Events.MOUSE_DOWN, () => {
            const t = propsRef.current.tool;
            if (canEditMask() && (t === "Brush" || t === "Eraser" || t === "Thresh")) {
              const cur = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
              if (cur) strokeBeforeSnapshot = new Uint8Array(cur);
            }
          });
          element.addEventListener(toolEnums.Events.MOUSE_UP, () => {
            requestAnimationFrame(() => {
              flushStrokeDiff();
              publish();
            });
          });
          element.addEventListener(Enums.Events.CAMERA_MODIFIED, () => {
            if (sliceLock) return;
            const current = engine.getViewport<Types.IVolumeViewport>(viewportIds[index]);
            const next = current?.getSliceIndex?.();
            if (typeof next === "number" && next !== propsRef.current.slice) propsRef.current.onSliceChange(next);
          });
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
          });
        };

        const detach = (index: number) => {
          const viewportId = viewportIds[index];
          if (!engine.getViewport(viewportId)) return;
          sliceSync.remove({ renderingEngineId: engineId, viewportId });
          toolGroup.removeViewports(engineId, viewportId);
          for (const segmentationId of [maskId, baselineId, heatId]) {
            segmentation.removeLabelmapRepresentation(viewportId, segmentationId);
          }
          engine.disableElement(viewportId);
        };

        const syncLayout = async () => {
          const { layout, activeSequence } = propsRef.current;
          for (let index = 0; index < SEQUENCES.length; index++) {
            const visible = layout === "triple" || index === activeSequence;
            if (visible) await attach(index);
            else detach(index);
          }
          engine.resize(true);
          const targetSlice =
            propsRef.current.slice >= depth ? Math.floor(depth / 2) : propsRef.current.slice;
          await jumpTo(targetSlice);
          if (targetSlice !== propsRef.current.slice) {
            propsRef.current.onSliceChange(targetSlice);
          }
          setTool(propsRef.current.tool);
          applyPresentation();
        };

        const writeMask = (data: ArrayLike<number>) => {
          maskVolume.voxelManager?.setCompleteScalarDataArray?.(data);
          maskVolume.modified();
          segmentation.triggerSegmentationEvents.triggerSegmentationDataModified(maskId);
        };

        session = {
          setTool,
          present: applyPresentation,
          syncLayout,
          jumpTo,
          setBrush: (mm: number) => {
            for (const name of paintNames) toolUtilities.segmentation.setBrushSizeForToolGroup(toolGroupId, mm, name);
          },
          refresh: () => publish(),
          undo: () => {
            utilities.HistoryMemo.DefaultHistoryMemo.undo();
            flushStrokeDiff();
            publish();
          },
          redo: () => {
            utilities.HistoryMemo.DefaultHistoryMemo.redo();
            flushStrokeDiff();
            publish();
          },
          reset: () => {
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            const before = current ? new Uint8Array(current) : new Uint8Array(initialMask);
            const markedClean = cleanMark;
            cleanMark = initialMark;
            writeMask(initialMask);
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
          commitBaseline: () => {
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            if (!current) return;
            baselineVolume.voxelManager?.setCompleteScalarDataArray?.(current);
            baselineVolume.modified();
            segmentation.triggerSegmentationEvents.triggerSegmentationDataModified(baselineId);
            cleanMark = fingerprint(current);
            applyPresentation();
            publish();
          },
          getMaskSnapshots: () => {
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            if (!current) return null;
            return {
              initialMask: new Uint8Array(initialMask),
              finalMask: new Uint8Array(current),
              dimensions: [cols, rows, depth],
              voxelSpacingMm: [...spacing],
            };
          },
          applyRemoteStroke: ({ indices, value }) => {
            if (!canEditMask()) return;
            const current = maskVolume.voxelManager?.getCompleteScalarDataArray?.();
            if (!current || indices.length === 0) return;
            const next = new Uint8Array(current);
            for (let i = 0; i < indices.length; i++) {
              const idx = indices[i];
              if (idx >= 0 && idx < next.length) {
                next[idx] = value;
              }
            }
            writeMask(next);
            engine.render();
            publish();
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
          publish();
        };
        eventTarget.addEventListener(toolEnums.Events.SEGMENTATION_DATA_MODIFIED, onEdited);
        eventTarget.addEventListener("CORNERSTONE_TOOLS_HISTORY_UNDO", onEdited);
        eventTarget.addEventListener("CORNERSTONE_TOOLS_HISTORY_REDO", onEdited);

        session.destroy = () => {
          eventTarget.removeEventListener(toolEnums.Events.SEGMENTATION_DATA_MODIFIED, onEdited);
          eventTarget.removeEventListener("CORNERSTONE_TOOLS_HISTORY_UNDO", onEdited);
          eventTarget.removeEventListener("CORNERSTONE_TOOLS_HISTORY_REDO", onEdited);
        };

        await syncLayout();
        if (disposed) return;
        sessionRef.current = session;
        setBrushMm(propsRef.current.brushMm);
        setMaskAvailable(series.maskAvailable);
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
      session?.destroy();
      sessionRef.current = null;
      try {
        sync?.destroy();
      } catch {
        /* synchronizer may already be gone */
      }
      const engine = owned.engineId ? getRenderingEngine(owned.engineId) : undefined;
      teardown(owned, engine);
      utilities.HistoryMemo.DefaultHistoryMemo.size = 50;
      setReady(false);
    };
  }, [props.studyId, props.signed, props.consultationId]);

  useEffect(() => {
    sessionRef.current?.setTool(props.tool);
    sessionRef.current?.present();
  }, [props.tool, props.referenceWorkingCopy]);

  useEffect(() => {
    sessionRef.current?.present();
  }, [props.showMask, props.showHeatmap, props.overlayOpacity]);

  useEffect(() => {
    void sessionRef.current?.syncLayout();
  }, [props.layout, props.activeSequence]);

  useEffect(() => {
    void sessionRef.current?.jumpTo(props.slice).then(() => sessionRef.current?.refresh());
  }, [props.slice]);

  useEffect(() => {
    sessionRef.current?.setBrush(brushMm);
  }, [brushMm]);

  const painting = props.tool === "Brush" || props.tool === "Eraser" || props.tool === "Thresh";
  const gridClass = `scan-grid sequence-${props.activeSequence}${props.layout === "single" ? " layout-single" : ""}`;

  return (
    <div className={gridClass} onMouseMove={(event) => sessionRef.current?.readPointer(event.clientX, event.clientY)}>
      {SEQUENCES.map((sequence, index) => (
        <div className={`scan scan-${index + 1}`} key={sequence}>
          <span className="sequence-label">{sequence}</span>
          <span className="scan-side left">R</span>
          <span className="scan-side right">L</span>
          <div
            ref={(node) => {
              elements.current[index] = node;
            }}
            className="cs-viewport"
            role="application"
            aria-label={`${sequence} axial series with the lesion mask`}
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
      {!ready && !error && <p className="cs-viewer-status" role="status">Loading MRI series…</p>}
      {error && (
        <p className="cs-viewer-status" role="alert">
          {error}
        </p>
      )}
      {ready && props.signed && !maskAvailable && (
        <p className="scan-empty-mask" role="status">
          {signedMaskError || "This report has no saved mask overlay."}
        </p>
      )}
      {ready && maskAvailable && readout.totalMl < 0.05 && (
        <p className="scan-empty-mask">Empty mask. Not a negative study.</p>
      )}
      {ready && painting && (
        <label className="cs-brush-overlay">
          Radius <span className="data-figure">{brushMm} mm</span>
          <input
            type="range"
            min={2}
            max={18}
            value={brushMm}
            aria-label="Brush radius in millimeters"
            onChange={(event) => setBrushMm(Number(event.target.value))}
          />
        </label>
      )}
      {ready && props.tool === "Measure" && (
        <p className="cs-brush-overlay">
          This slice <span className="data-figure">{readout.sliceMl.toFixed(2)} mL</span> · Total mask <span className="data-figure">{readout.totalMl.toFixed(1)} mL</span>
        </p>
      )}
    </div>
  );
}

function teardown(
  owned: { engineId: string; toolGroupId: string; volumeIds: string[]; segmentationIds: string[] },
  engine: RenderingEngine | undefined,
) {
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
