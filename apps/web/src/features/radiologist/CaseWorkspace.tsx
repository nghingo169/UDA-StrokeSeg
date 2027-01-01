import { ClinicalNoteText, NoteMetrics } from "./NoteLayout";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RequestConsultationDialog } from "@/features/consultation/RequestConsultationDialog";
import { DiagnosticNote, initialDiagnosticNote, parseDiagnosticNote } from "./DiagnosticNote";
import {
  assessmentGaps,
  buildDiagnosticNote,
  diagnosticAlerts,
  initialAssessment,
  maskFindingsReview,
  mergeRecalculatedAssessment,
  NOTE_SECTIONS,
  reconcileDiagnosticNote,
  refreshLegacySuggestedNote,
  workingAssessment,
  serializeDiagnosticNote,
  type DiagnosticAssessment,
} from "./diagnosticReport";
import {
  CornerstoneMaskViewer,
  Icon,
  PriorityBadge,
  type NotifyFn,
} from "@/features/shared/WorkspacePrimitives";
import type { MaskViewerHandle } from "@/features/viewer/CornerstoneMaskViewer";
import { ToolRail, useStationTools } from "@/features/viewer/useStationTools";
import type { ApiStudyRecord, LiveStudy } from "@/hooks/useStudies";
import { useWorkspaceMotion } from "@/hooks/useWorkspaceMotion";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { invalidateStudySeriesCache } from "@/services/niftiDataset";
import {
  getStudyDetails,
  saveClinicalNote,
  saveMaskRevision,
  signOffStudy,
} from "@/services/workspaceApi";
import { MASK_SOURCE_LABEL, type MaskSource } from "@/types/mask.types";
import { sexInitial, territoryPhrase } from "@/utils/studyPresentation";
import { StationSplitter } from "./StationSplitter";
import "./reading-station.css";
import "./release-receipt.css";



function loadRails(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    return { tools: saved.tools === true, note: saved.note === true };
  } catch {
    return { tools: false, note: false };
  }
}

const NOTE_STATUS_LABEL = {
  draft: "Draft",
  editing: "Editing",
  verified: "Clinician verified",
} as const;

export function CaseWorkspace({
  userId,
  study,
  onBack,
  onExisting,
  onNext,
  notify,
  onUnsavedChange,
}: {
  userId?: string;
  study: LiveStudy;
  onExisting?:(id:string)=>void;
  onBack: () => void;
  onNext?: () => void;
  notify: NotifyFn;
  onUnsavedChange: (dirty: boolean) => void;
}) {
  const stationRef = useRef<HTMLDivElement>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const railKey = `reading-rails:${userId}`;
  const [rails, setRails] = useState(() =>
    userId ? loadRails(railKey) : { tools: false, note: false },
  );
  const [fullscreenRails, setFullscreenRails] = useState({ tools: true, note: true });
  const { tools: toolsNarrow, note: noteNarrow } = fullScreen ? fullscreenRails : rails;
  const updateRails = fullScreen ? setFullscreenRails : setRails;
  const setToolsNarrow = (tools: boolean) => updateRails((current) => ({ ...current, tools }));
  const setNoteNarrow = useCallback(
    (note: boolean) => updateRails((current) => ({ ...current, note })),
    [updateRails],
  );
  useEffect(() => {
    if (!userId) return;
    try {
      localStorage.setItem(railKey, JSON.stringify(rails));
    } catch {
      /* Optional display preferences. */
    }
  }, [rails, railKey, userId]);
  const tools = useStationTools();
  const { menu, setMenu, menuButton, railTool, setRailTool, setOverlay } = tools;
  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stationRef.current?.requestFullscreen();
    } catch {
      notify("Full screen is unavailable in this browser");
    }
  }, [notify]);
  useEffect(() => {
    const changed = () => {
      const active = document.fullscreenElement === stationRef.current;
      setFullScreen(active);
      if (active) setFullscreenRails({ tools: true, note: true });
      setMenu(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (menu) {
          event.preventDefault();
          setMenu(null);
          menuButton.current?.focus();
        } else if (
          document.fullscreenElement === stationRef.current &&
          !stationRef.current?.querySelector('[role="dialog"]')
        ) {
          void toggleFullscreen();
        }
      }
      if (event.key === "F11" && !event.repeat) {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      window.removeEventListener("keydown", key);
    };
  }, [toggleFullscreen, menu]);
  const [maskSource, setMaskSource] = useState<MaskSource | null>(null);
  const [baselineMaskId, setBaselineMaskId] = useState<string | null>(null);
  const [referenceWorkingCopy, setReferenceWorkingCopy] = useState(false);
  const isReferenceMask = (maskSource?.type ?? study.maskType) === "DATASET_REFERENCE";
  const initialSuggestedText = study.inferenceNote ?? initialDiagnosticNote(study);
  const originalSuggestedText = study.suggestedNote?.trim() || initialSuggestedText;
  const savedNote = study.clinicalNoteDraft ?? study.clinicalNote;
  const [assessmentDraftState, setAssessmentDraftState] = useState(() => workingAssessment(study));
  const assessment = assessmentDraftState.value;
  const setAssessment = (update: DiagnosticAssessment | ((current: DiagnosticAssessment) => DiagnosticAssessment)) => {
    setAssessmentDraftState((current) => ({
      ...current,
      value: typeof update === "function" ? update(current.value) : update,
    }));
  };
  const [seriesDepth, setSeriesDepth] = useState(study.seriesDepth ?? 1);
  const [slice, setSlice] = useState(() => Math.max(0, Math.floor((seriesDepth - 1) / 2)));

  const [showPassword, setShowPassword] = useState(false);

  const [liveVolume, setLiveVolume] = useState(study.volume);
  const [liveClusters, setLiveClusters] = useState(study.clusters);
  const [viewerReady, setViewerReady] = useState(false);
  const [maskHistory, setMaskHistory] = useState({ undo: false, redo: false });
  const [maskRevised, setMaskRevised] = useState(false);
  const [revisionReason, setRevisionReason] = useState("Radiologist outline adjustment");
  const [savingRevision, setSavingRevision] = useState(false);
  const savingRevisionRef = useRef(false);
  const findingsRequest = useRef(0);
  const [findingsRefresh, setFindingsRefresh] = useState<"idle" | "loading" | "failed">("idle");
  const [signedReport, setSignedReport] = useState<Awaited<ReturnType<typeof signOffStudy>> | null>(
    null,
  );
  const [requestOpen, setRequestOpen] = useState(false);
  const assessmentDraft = buildDiagnosticNote(
    study,
    assessment,
    study.volume,
    study.clusters,
    study.measurementAvailable,
  );
  const currentSavedNote = savedNote
    ? refreshLegacySuggestedNote(savedNote, assessmentDraft, study)
    : null;
  const [note, setNote] = useState(currentSavedNote ?? study.inferenceNote ?? serializeDiagnosticNote(assessmentDraft));
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [deadline] = useState(() => Date.now() + study.sla * 60000);
  const [noteStatus, setNoteStatus] = useState<keyof typeof NOTE_STATUS_LABEL>(
    currentSavedNote && currentSavedNote !== initialSuggestedText ? "editing" : "draft",
  );
  const [replaceDictationUsed, setReplaceDictationUsed] = useState(false);
  const [attestChecked, setAttestChecked] = useState(false);
  const [stepUp, setStepUp] = useState("");
  const [signOffError, setSignOffError] = useState("");
  const [releasing, setReleasing] = useState(false);
  const releasingRef = useRef(false);
  const previewRef = useRef<HTMLDialogElement>(null);
  const [signOpen, setSignOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [dirtyMask, setDirtyMask] = useState(false);
  const leaveModalRef = useRef<HTMLDivElement>(null);
  const signModalRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<MaskViewerHandle>(null);
  useEffect(() => {
    setLiveVolume(study.volume);
    setLiveClusters(study.clusters);
  }, [study.volume, study.clusters]);

  const canEditMask =
    maskSource?.approvalStatus === "DRAFT" || (isReferenceMask && referenceWorkingCopy);
  const emptyMask =
    (viewerReady ? maskSource !== null : study.measurementAvailable) && liveVolume === 0;
  const hasVolume = viewerReady ? maskSource !== null : study.measurementAvailable;
  const lesionMaskConflict = assessment.lesion === "absent" && hasVolume && liveVolume > 0;
  const [revisionFindings, setRevisionFindings] = useState<ApiStudyRecord["findings"]>();
  const measuredStudy = useMemo(() => {
    const findings = revisionFindings ?? study.findings;
    const auto = findings?.automated_measurements;
    if (dirtyMask || (auto && maskSource && auto.mask_id !== maskSource.maskId)) {
      return { ...study, side: "Undetermined", territory: "Undetermined",
        findings: { ...findings, automated_measurements: undefined } };
    }
    if (!auto) return study;
    return { ...study, findings, side: auto.side, territory: auto.territory, volume: auto.volume_ml };
  }, [revisionFindings, study, maskSource, dirtyMask]);
  const startingAssessment = useRef(assessment);
  // Compare edits to the actual server draft until assessment or mask measurements change.
  const useInferenceNote = study.inferenceNote && startingAssessment.current === assessment &&
    !dirtyMask && !maskRevised && !revisionFindings && measuredStudy.findings === study.findings && Math.abs(study.volume - liveVolume) < 0.005 && study.clusters === liveClusters;
  const generatedNote = useMemo(
    () => useInferenceNote && study.inferenceNote ? parseDiagnosticNote(study.inferenceNote, study)
      : buildDiagnosticNote(measuredStudy, assessment, liveVolume, liveClusters, hasVolume),
    [study, measuredStudy, assessment, liveVolume, liveClusters, hasVolume, useInferenceNote],
  );
  const previousGenerated = useRef(generatedNote);
  useEffect(() => {
    const previous = previousGenerated.current;
    if (NOTE_SECTIONS.every((section) => previous[section] === generatedNote[section])) return;
    const { value: next } = reconcileDiagnosticNote(note, previous, generatedNote, study);
    if (next !== note) setNote(next);
    previousGenerated.current = generatedNote;
  }, [generatedNote, study]);
  const draftVersion = JSON.stringify([note, assessmentDraftState]);
  const [persisted, setPersisted] = useState(draftVersion);
  const pendingSave = useRef(Promise.resolve());
  const receiptRef = useRef<HTMLDivElement>(null);
  useWorkspaceMotion(receiptRef, signedReport ? "released" : null);
  useFocusTrap(leaveOpen, leaveModalRef);
  useFocusTrap(signOpen, signModalRef);
  const studyDirty = dirtyMask || draftVersion !== persisted;
  useEffect(() => {
    onUnsavedChange(studyDirty);
  }, [studyDirty, onUnsavedChange]);

  useEffect(() => {
    if (signedReport || draftVersion === persisted) return;
    setSaveStatus("Saving…");
    let active = true;
    let timer = 0;
    const persist = () => {
      pendingSave.current = pendingSave.current.then(async () => {
        if (!active) return;
        await saveClinicalNote(study.id, note, "manual", assessmentDraftState);
        setPersisted(draftVersion);
      })
        .then(() => {
          if (active)
            setSaveStatus(
              `Saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`,
            );
        })
        .catch(() => {
          if (!active) return;
          setSaveStatus("Not saved, retrying");
          timer = window.setTimeout(persist, 5000);
        });
    };
    timer = window.setTimeout(persist, 800);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [note, study.id, signedReport, draftVersion, assessmentDraftState, persisted]);

  useEffect(() => {
    if (signedReport) return;
    document.documentElement.classList.add("sketch-immersive");
    return () => document.documentElement.classList.remove("sketch-immersive");
  }, [signedReport]);

  const undoMask = () => viewerRef.current?.undo();
  const redoMask = () => viewerRef.current?.redo();
  const resetMask = () => {
    viewerRef.current?.reset();
    setMaskRevised(false);
    setDirtyMask(false);
    setRailTool("Select");
    notify("Lesion outline reset to the version loaded when review began");
  };
  const applyRecalculatedFindings = (findings: NonNullable<ApiStudyRecord["findings"]>, submitted?: DiagnosticAssessment) => {
    setRevisionFindings(findings);
    const source = initialAssessment({ ...study, findings });
    setAssessmentDraftState((current) => ({
      source,
      value: mergeRecalculatedAssessment(current.value, current.source, source, submitted),
    }));
  };

  const refreshRecalculatedFindings = async () => {
    const requestId = ++findingsRequest.current;
    setFindingsRefresh("loading");
    try {
      const revised = await getStudyDetails<Pick<ApiStudyRecord, "findings">>(study.id);
      if (requestId !== findingsRequest.current) return;
      if (revised.findings !== undefined) {
        applyRecalculatedFindings(revised.findings);
      }
      setFindingsRefresh("idle");
    } catch {
      if (requestId === findingsRequest.current) setFindingsRefresh("failed");
    }
  };

  const saveRevision = async () => {
    if (savingRevisionRef.current) return;
    if (!maskSource || !canEditMask) {
      notify("Load an editable lesion outline before continuing.");
      return;
    }
    const snapshot = viewerRef.current?.getMaskSnapshots();
    if (!snapshot) {
      notify("The image viewer is not ready. Try again after loading finishes.");
      return;
    }
    if (!snapshot.dwiGrid) {
      notify("Registered DWI images are required to save the lesion outline.");
      return;
    }
    savingRevisionRef.current = true;
    setSavingRevision(true);
    try {
      const saved = await saveMaskRevision({
        studyId: study.id,
        expectedParentMaskId: maskSource.maskId,
        expectedParentVersionNo: maskSource.versionNo,
        createWorkingCopy: maskSource.type === "DATASET_REFERENCE",
        tool:
          railTool === "Eraser" || railTool === "SphereEraser"
            ? "Eraser"
            : railTool === "Thresh" || railTool === "RectangleROIThreshold"
              ? "Thresh"
              : "Brush",
        revisionReason,
        mask: snapshot.finalMask,
        dimensions: snapshot.dimensions,
        voxelSpacingMm: snapshot.voxelSpacingMm,
        dwiGrid: snapshot.dwiGrid,
        reviewedFindings: maskFindingsReview(assessment, assessmentDraftState.source),
      });
      viewerRef.current?.commitBaseline(snapshot.finalMask);
      setMaskSource({
        maskId: saved.mask_id,
        versionNo: saved.version_no,
        type: saved.mask_type,
        approvalStatus: saved.approval_status,
        parentType: saved.parent_mask_type,
      });
      setMaskRevised(true);
      setRevisionReason("Radiologist outline adjustment");
      invalidateStudySeriesCache(study.id);
      setSaveStatus(
        `Saved ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`,
      );
      if (saved.findings !== undefined) {
        ++findingsRequest.current;
        applyRecalculatedFindings(saved.findings, assessment);
        setFindingsRefresh("idle");
      } else {
        void refreshRecalculatedFindings();
      }
    } catch (cause) {
      setSaveStatus("Not saved, retrying");
    } finally {
      savingRevisionRef.current = false;
      setSavingRevision(false);
    }
  };
  useEffect(() => {
    if (!dirtyMask || savingRevision || !canEditMask) return;
    const timer = window.setTimeout(() => {
      void saveRevision();
    }, 1200);
    return () => window.clearTimeout(timer);
    // saveRevision reads the latest snapshot when this debounce fires.
  }, [dirtyMask, liveVolume, liveClusters, maskSource, savingRevision, canEditMask]);
  const leaveStudy = () => {
    setLeaveOpen(false);
    onUnsavedChange(false);
    onBack();
  };

  const requestBack = () => {
    if (studyDirty) {
      setLeaveOpen(true);
      return;
    }
    leaveStudy();
  };

  const needsViewer = study.seriesAvailable;
  const referenceCopyPending = isReferenceMask && referenceWorkingCopy;
  const maskUnavailable = Boolean(study.maskType) && maskSource === null;
  const canOpenSign =
    Boolean(note.trim()) &&
    !lesionMaskConflict &&
    (!needsViewer || viewerReady) &&
    !referenceCopyPending &&
    !maskUnavailable;
  const openSign = useCallback(() => {
    if (noteNarrow) {
      setNoteNarrow(false);
      return;
    }
    if (!canOpenSign) return;
    setAttestChecked(false);
    setStepUp("");
    setSignOffError("");
    setShowPassword(false);
    setSignOpen(true);
  }, [canOpenSign, noteNarrow, setNoteNarrow]);

  const jumpToLesion = useCallback(() => {
    const target = viewerRef.current?.lesionSlice();
    if (target == null) {
      notify("No lesion outline is available to jump to.");
      return;
    }
    setOverlay(true);
    setSlice(target);
  }, [notify]);

  useEffect(() => {
    if (signOpen || leaveOpen || requestOpen || signedReport) return;
    const handleShortcut = (event: KeyboardEvent) => {
      if (previewRef.current?.open || event.defaultPrevented || event.altKey || event.shiftKey || menu)
        return;
      if (event.ctrlKey || event.metaKey) {
        if (event.key === "Enter") {
          event.preventDefault();
          openSign();
        }
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog'], [role='tablist']",
        )
      )
        return;
      const onControl = target?.closest("button, a, [role='button']");
      if (!needsViewer) return;
      if (event.key.toLowerCase() === "l") {
        event.preventDefault();
        jumpToLesion();
        return;
      }
      if (!target?.closest(".sketch-tools-rail, .viewer")) return;
      if (event.code === "Space" && !onControl) {
        event.preventDefault();
        setOverlay((value) => !value);
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        setSlice((value) => Math.min(seriesDepth - 1, value + 1));
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        setSlice((value) => Math.max(0, value - 1));
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [
    menu,
    jumpToLesion,
    leaveOpen,
    needsViewer,
    openSign,
    requestOpen,
    seriesDepth,
    signOpen,
    signedReport,
  ]);
  const matchPercent = useMemo(() => {
    const snapshot = signOpen ? viewerRef.current?.getMaskSnapshots() : null;
    if (!snapshot) return null;
    let initial = 0,
      final = 0,
      overlap = 0;
    for (let index = 0; index < snapshot.initialMask.length; index++) {
      const was = snapshot.initialMask[index] > 0;
      const is = snapshot.finalMask[index] > 0;
      if (was) initial++;
      if (is) final++;
      if (was && is) overlap++;
    }
    return initial + final ? Math.round((200 * overlap) / (initial + final)) : 100;
  }, [signOpen, dirtyMask, viewerReady]);
  const dockStatus = !note.trim()
    ? "Add a diagnostic note before signing the report."
    : lesionMaskConflict
        ? "The note says no lesion, but the outline contains a segmented lesion. Reconcile before signing."
        : referenceCopyPending
          ? "Save or cancel the working copy before signing."
          : needsViewer && !viewerReady
            ? "Wait for the imaging viewer before signing."
            : maskUnavailable
              ? "Load the registered lesion outline before signing."
              : "";
  const passwordReady = Boolean(stepUp.trim());
  const releaseReport = async () => {
    if (releasingRef.current || !canOpenSign || !passwordReady || !attestChecked) return;
    releasingRef.current = true;
    setReleasing(true);
    setSignOffError("");
    try {
      const snapshot = maskSource ? viewerRef.current?.getMaskSnapshots() : null;
      if (maskSource && (!snapshot?.dwiGrid || !baselineMaskId)) {
        throw new Error(
          "Registered DWI images and a saved lesion outline are required for sign-off.",
        );
      }
      const masks =
        snapshot?.dwiGrid && baselineMaskId && maskSource
          ? {
              ...snapshot,
              dwiGrid: snapshot.dwiGrid,
              baselineMaskId,
              sourceMaskId: maskSource.maskId,
              sourceVersionNo: maskSource.versionNo,
            }
          : undefined;
      const receipt = await signOffStudy({
        studyId: study.id,
        initialSuggestedText: originalSuggestedText,
        finalClinicalNote: `${note}`,
        masks,
        replaceDictationUsed,
        password: stepUp,
      });
      setNoteStatus("verified");
      setSignedReport(receipt ?? {});
      onUnsavedChange(false);
    } catch (cause) {
      setSignOffError(
        cause instanceof Error
          ? cause.message
          : "Could not sign the report. Check your connection and try again.",
      );
    } finally {
      releasingRef.current = false;
      setReleasing(false);
    }
  };

  if (signedReport) {
    const dice = signedReport.implicit_evaluation?.mask_dice_score;
    const volumeChange = signedReport.implicit_evaluation?.mask_volume_delta_ml;
    const baseline = signedReport.implicit_evaluation?.mask_comparison_baseline;
    const baselineLabel =
      !baseline || baseline === "REVIEW_START" ? "review start" : MASK_SOURCE_LABEL[baseline];
    return (
      <div className="release-screen" ref={receiptRef} aria-labelledby="release-title">
        <div className="release-body">
          <header className="release-head">
            <span className="release-icon">
              <Icon name="check" size={26} />
            </span>
            <div>
              <h1 id="release-title" role="status">Report released</h1>
              <p>
                <span className="data-figure">{study.id}</span>, sent to the stroke physician
              </p>
            </div>
          </header>
          <section className="release-card" aria-label="Report summary">
            <div className="release-hero">
              {signedReport.signed_mask_measurements && (
                <div>
                  <span className="release-label">Final lesion volume</span>
                  <strong className="release-volume data-figure">
                    {signedReport.signed_mask_measurements.volume_ml.toFixed(2)} <small>mL</small>
                  </strong>
                </div>
              )}
              <div className="release-compare">
                <div>
                  {dice == null ? (
                    "Match with suggestion unavailable"
                  ) : (
                    <><strong>{Math.round(dice * 100)}%</strong> match with suggestion</>
                  )}
                </div>
                {volumeChange != null && (
                  <div>
                    <strong>{volumeChange > 0 ? "+" : ""}{volumeChange.toFixed(2)} mL</strong> volume change
                  </div>
                )}
              </div>
            </div>
            <dl className="release-details">
              {signedReport.signer && (
                <div><dt>Signed by</dt><dd>{signedReport.signer}</dd></div>
              )}
              <div><dt>Lesion outline</dt><dd>{maskRevised ? "Adjusted" : "Accepted"}</dd></div>
              {signedReport.report_version && (
                <div><dt>Report version</dt><dd className="data-figure">{signedReport.report_version}</dd></div>
              )}
            </dl>
          </section>
          <p className="release-note">This version is locked. Corrections are issued as new versions.</p>
          <div className="release-actions">
            <button type="button" className="secondary-button" onClick={() => previewRef.current?.showModal()}>
              View signed report
            </button>
            <button type="button" className="primary-button" onClick={onBack}>
              Return to worklist
            </button>
          </div>
        </div>
        <dialog ref={previewRef} className="modal note-preview" aria-labelledby="signed-report-title" data-ui-region="dialog">
          <button type="button" className="modal-close" aria-label="Close report" onClick={() => previewRef.current?.close()}><Icon name="x" /></button>
          <h2 id="signed-report-title">Signed report · {study.id}</h2>
          <ClinicalNoteText text={note} />
        </dialog>
      </div>
    );
  }


  const gaps = assessmentGaps(study, assessment);
  const alerts = diagnosticAlerts(study, assessment);


  return (
    <div
      ref={stationRef}
      className={`workspace sketch-studio${fullScreen ? " station-fullscreen" : ""}${toolsNarrow ? " tools-narrow" : ""}${noteNarrow ? " note-narrow" : ""}`}
    >
      <header className="sketch-studio-bar" data-ui-region="header">
        <button type="button" onClick={requestBack}>
          ← Worklist
        </button>
        <div className="studio-case-heading">
          <h1 className="reading-study-id data-figure" aria-label={`Reading station, study ${study.id}`}>
            {study.id}
          </h1>
        </div>
        <PriorityBadge status={study.status} />
        <div className="studio-meta">
          <span>
            <small>Patient</small>
            <span className="patient-name">
              {study.patient.trim()}
              {study.age === null ? ", age unknown" : `, ${study.age}${sexInitial(study.sex)}`}
            </span>
          </span>
          <span>
            <small>NIHSS</small>
            {study.nihssAvailable ? study.nihss : "Unavailable"}
          </span>
        </div>
        <div className="studio-bar-actions" data-ui-region="toolbar">
          {study.slaAvailable && (
            <ReadDeadline deadline={deadline} />
          )}
          <button type="button" onClick={() => setRequestOpen(true)}>
            Request consultation
          </button>
          <button
            type="button"
            className="station-next"
            onClick={onNext}
            disabled={!onNext || studyDirty}
          >
            Next case →
          </button>
        </div>
      </header>
      <div className={`viewer-layout${needsViewer ? "" : " no-series"}`}>
        <ToolRail state={tools.railState} {...{
          toolsNarrow, setToolsNarrow, viewerReady, canEditMask, isReferenceMask, emptyMask,
          maskHistory, undoMask, redoMask, resetMask, needsViewer,}} />
        {needsViewer && (
          <StationSplitter side="tools" collapsed={toolsNarrow} setCollapsed={setToolsNarrow} />
        )}
        <section className="viewer" data-ui-region="content">
          {needsViewer && tools.renderToolbar(
                fullScreen && (
                  <>
                    <strong className="fullscreen-case">{study.id}</strong>
                    <span className={study.status === "Critical" ? "critical" : ""}>
                      {study.status}
                      {study.slaAvailable && <ReadDeadline deadline={deadline} compact />}
                    </span>
                  </>
                ),
                <button
                  type="button"
                  className="station-fullscreen-button"
                  onClick={() => void toggleFullscreen()}
                >
                  {fullScreen ? "Exit full screen (Esc)" : "Full screen (F11)"}
                </button>
          )}
          {study.seriesAvailable ? (
            <Suspense
              fallback={
                <div className="scan-grid">
                  <p className="cs-viewer-status">Opening DWI, ADC, and FLAIR.</p>
                </div>
              }
            >
              <CornerstoneMaskViewer
                ref={viewerRef}
                studyId={study.id}
                referenceWorkingCopy={referenceWorkingCopy}
                volumeMl={study.volume}
                side={study.side}
                territory={study.territory}
                clusters={study.clusters}
                {...tools.viewerProps}
                showHeatmap={tools.viewerProps.showHeatmap && !emptyMask && !isReferenceMask}
                slice={slice}
                onReady={() => setViewerReady(true)}
                onMaskSource={(source) => {
                  setMaskSource(source);
                  setBaselineMaskId(source?.maskId ?? null);
                }}
                onSliceChange={setSlice}
                onDepthChange={(nextDepth) => {
                  setSeriesDepth(nextDepth);
                  setSlice((prev) => (prev >= nextDepth ? Math.floor(nextDepth / 2) : prev));
                }}
                onMaskChange={({ volumeMl, clusters, dirty }) => {
                  setLiveVolume(volumeMl);
                  setLiveClusters(clusters);
                  setDirtyMask(dirty);
                  if (dirty)
                    setAssessment((current) =>
                      current.aspectsReviewed ? { ...current, aspectsReviewed: false } : current,
                    );
                }}
                onHistoryChange={setMaskHistory}
              />
            </Suspense>
          ) : (
            <div className="viewer-unavailable" role="status">
              <strong>Missing MRI series</strong>
              <p>{study.missingModalities.join(", ").toUpperCase()}</p>
            </div>
          )}
          {needsViewer && (
            <div className="slice-control">
              <button
                aria-label="Previous slice"
                disabled={!study.seriesAvailable}
                onClick={() => setSlice(Math.max(0, slice - 1))}
              >
                −
              </button>
              <input
                aria-label="MRI slice"
                type="range"
                min={0}
                max={Math.max(0, seriesDepth - 1)}
                value={slice}
                disabled={!study.seriesAvailable}
                onChange={(event) => setSlice(Number(event.target.value))}
              />
              <button
                aria-label="Next slice"
                disabled={!study.seriesAvailable}
                onClick={() => setSlice(Math.min(seriesDepth - 1, slice + 1))}
              >
                +
              </button>
              <span>
                Slice{" "}
                <span className="data-figure slice-feedback">
                  {slice + 1} / {seriesDepth}
                </span>
              </span>
              <button
                type="button"
                onClick={jumpToLesion}
                disabled={!viewerReady || !hasVolume || emptyMask}
              >
                Jump to lesion (L)
              </button>
            </div>
          )}
          {maskSource?.type === "DATASET_REFERENCE" && !referenceWorkingCopy && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setReferenceWorkingCopy(true);
                setRailTool("Brush");
              }}
            >
              Create editable copy
            </button>
          )}
        </section>
        <StationSplitter side="note" collapsed={noteNarrow} setCollapsed={setNoteNarrow} />
        <aside className="clinical-panel" data-ui-region="detail">
          {noteNarrow && (
            <>
              <button
                type="button"
                className="note-collapse"
                onClick={() => setNoteNarrow(false)}
                aria-label="Expand diagnostic note"
              >
                ‹ Note
              </button>
              <div className="note-narrow-summary">
                <strong>{hasVolume ? `${liveVolume.toFixed(2)} mL` : "Unavailable"}</strong>
                {alerts.length > 0 && (
                  <button type="button" onClick={() => setNoteNarrow(false)}>
                    Critical
                  </button>
                )}
              </div>
            </>
          )}
          <div className="station-metrics">
            {!emptyMask && (
              <NoteMetrics original={study.measurementAvailable ? study.volume : undefined}
                volume={hasVolume ? liveVolume : undefined} clusters={hasVolume ? liveClusters : undefined}
                territory={dirtyMask ? "Pending save" : hasVolume ? territoryPhrase(measuredStudy) : "Unavailable"} />
            )}
            {emptyMask && (
              <div className="ai-caution" role="status">
                <Icon name="alert" size={17} />
                <div>
                  <strong>Empty outline does not rule out a lesion.</strong>
                  <span>Review the full examination before signing.</span>
                </div>
              </div>
            )}
          </div>
          <div className="note-title">
            <h2>Diagnostic note</h2>
          </div>
          <div className="review-scroll" role="region" aria-label="Diagnostic note" tabIndex={0}>
            <div className="studio-note">
              <DiagnosticNote
                study={study}
                value={note}
                assessment={assessment}
                onAssessmentChange={setAssessment}
                generated={generatedNote}
                saveStatus={savingRevision || dirtyMask ? "Saving outline…" : saveStatus}
                onChange={(value) => {
                  setNote(value);
                  setNoteStatus("editing");
                }}
                onSubmit={openSign}
                disabled={releasing}
              >
                {findingsRefresh === "loading" && <p role="status">Refreshing findings…</p>}
                {findingsRefresh === "failed" && (
                  <button type="button" className="secondary-button" onClick={() => void refreshRecalculatedFindings()}>
                    Retry loading findings
                  </button>
                )}
                {lesionMaskConflict && (
                  <div className="rad-note-conflict" role="alert">
                    <strong>Outline and diagnosis conflict</strong>
                    <span>
                      Clear or revise the outline, or change the lesion assessment before signing.
                    </span>
                  </div>
                )}
              </DiagnosticNote>
            </div>
          </div>
          <footer className="review-dock" data-ui-region="footer">
            <p
              className="review-dock-status"
              id="review-dock-status"
              role="status"
              hidden={!dockStatus}
            >
              {dockStatus}
            </p>
            <div id="rad-note-dock-slot" className="rad-note-dock-slot" />
            <div className="review-dock-actions">
              {!noteNarrow && <button type="button" disabled={!note.trim()} onClick={() => previewRef.current?.showModal()}>Preview report</button>}
              <button
                type="button"
                className="primary-button"
                disabled={!noteNarrow && !canOpenSign}
                aria-describedby={dockStatus ? "review-dock-status" : undefined}
                onClick={openSign}
              >
                {noteNarrow ? "Sign…" : "Sign report"}
              </button>
            </div>
          </footer>
        </aside>
      </div>
      {requestOpen && (
        <RequestConsultationDialog
          studyId={study.id}
          patient={study.patient}
          onExisting={studyDirty ? undefined : onExisting}
          defaultUrgency={study.status === "Unknown" ? undefined : study.status}
          onClose={() => setRequestOpen(false)}
          notify={notify}
        />
      )}
      <dialog ref={previewRef} className="modal note-preview" aria-labelledby="note-preview-title" data-ui-region="dialog">
        <button type="button" className="modal-close" aria-label="Close preview" onClick={() => previewRef.current?.close()}><Icon name="x" /></button>
        <h2 id="note-preview-title">Draft report · {study.id}</h2>
        <ClinicalNoteText text={note} />
      </dialog>
      {signOpen && (
        <div className="modal-wrap">
          <div
            className="modal rad-sign-modal" data-ui-region="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sign-dialog-title"
            ref={signModalRef}
            style={{ maxHeight: "90vh", overflowY: "auto" }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !releasing) setSignOpen(false);
            }}
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Close sign-off"
              onClick={() => setSignOpen(false)}
              disabled={releasing}
            >
              <Icon name="x" />
            </button>
            <h2 id="sign-dialog-title">Sign and release {study.id}</h2>
            <p>
              {study.patient} - Sign-off locks this version. Corrections require a new report
              version.
            </p>
            <dl className="rad-sign-summary">
              <div>
                <dt>Final lesion volume</dt>
                <dd>{liveVolume.toFixed(2)} mL</dd>
              </div>
              <div>
                <dt>Change from suggested outline</dt>
                <dd>
                  {(liveVolume - study.volume).toFixed(2)} ml -{" "}
                  {matchPercent === null ? "Match unavailable" : `${matchPercent}% match`}
                </dd>
              </div>
              <div>
                <dt>Diagnostic note</dt>
                <dd>{note === initialSuggestedText ? "Accepted" : "Adjusted"}</dd>
              </div>
              <div>
                <dt>Goes to</dt>
                <dd>Stroke physician</dd>
              </div>
            </dl>
            {gaps.length > 0 && <p className="rad-note-gap">Still to review — {gaps.join(", ")}</p>}
            <div
              className="rad-sign-impression"
              role="region"
              aria-label="Diagnostic note for sign-off"
              style={{
                height: "auto",
                minHeight: "auto",
                maxHeight: "none",
                overflow: "visible",
                flexShrink: 0,
                padding: 0,
                border: "none",
                borderRadius: 0,
                background: "transparent",
              }}
            >
              <ClinicalNoteText text={note} />
            </div>
            <label className="confirm-check">
              <input
                type="checkbox"
                style={{ width: 18, height: 18, minWidth: 18, minHeight: 18, padding: 0, margin: 0, flex: "none" }}
                checked={attestChecked}
                disabled={releasing}
                onChange={(event) => setAttestChecked(event.target.checked)}
              />
              <span>
                I reviewed the available MRI sequences, lesion outline, diagnostic note, and missing
                assessments
              </span>
            </label>
            <div className="form-label">
              <label htmlFor="sign-password">Current password</label>
              <span className="password-input rad-sign-password">
                <label className="sign-password-field">
                  <input
                    id="sign-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={stepUp}
                    onChange={(event) => setStepUp(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    {showPassword ? (
                      <path
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        d="M3 3l18 18M10.5 10.7A3 3 0 0 0 12 15a3 3 0 0 0 2.2-5M9.9 5.1A11 11 0 0 1 12 5c5 0 9.3 3.1 11 7a11.7 11.7 0 0 1-4.1 4.7M6.1 6.1C4 7.5 2.4 9.5 1 12c1.7 3.9 6 7 11 7 1.5 0 2.9-.3 4.2-.8"
                      />
                    ) : (
                      <>
                        <path
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"
                        />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                      </>
                    )}
                  </svg>
                </button>
              </span>
            </div>
            {signOffError && (
              <p className="field-error" role="alert">
                {signOffError}
              </p>
            )}
            <div className="rad-sign-actions">
              <button
                className="secondary-button"
                onClick={() => setSignOpen(false)}
                disabled={releasing}
              >
                Keep editing
              </button>
              <button
                className="primary-button"
                disabled={!passwordReady || !attestChecked || releasing}
                aria-busy={releasing}
                onClick={releaseReport}
              >
                <Icon name="lock" size={15} /> {releasing ? "Releasing…" : "Sign and release"}
              </button>
            </div>
          </div>
        </div>
      )}
      {leaveOpen && (
        <div className="modal-wrap">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-dialog-title"
            ref={leaveModalRef}
            onKeyDown={(event) => {
              if (event.key === "Escape") setLeaveOpen(false);
            }}
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Close unsaved changes dialog"
              onClick={() => setLeaveOpen(false)}
            >
              <Icon name="x" />
            </button>
            <span className="modal-icon danger">
              <Icon name="alert" />
            </span>
            <span className="section-kicker">Unsaved work</span>
            <h2 id="leave-dialog-title">Leave without saving?</h2>
            <p>
              {dirtyMask ? "Outline edits may be lost. " : ""}
              Unsigned work is not released. A saved note stays on this browser as a local draft.
            </p>
            <button className="danger-button full" onClick={leaveStudy}>
              Discard and leave
            </button>
            <button className="secondary-button full" onClick={() => setLeaveOpen(false)}>
              Stay on study
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReadDeadline({ deadline, compact = false }: { deadline: number; compact?: boolean }) {
  const seconds = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const [leftSeconds, setLeftSeconds] = useState(seconds);
  useEffect(() => {
    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeftSeconds(left);
      if (!left) window.clearInterval(interval);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [deadline]);
  const timer = [Math.floor(leftSeconds / 60), leftSeconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  if (compact) return ` - ${timer}`;
  return (
    <span className={`studio-deadline${leftSeconds < 600 ? " critical" : ""}`}>
      Read within <span className="data-figure">{timer}</span>
    </span>
  );
}