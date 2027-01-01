import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { createPortal } from "react-dom";
import type { LiveStudy } from "../../hooks/useStudies";
import { flagCriticalFinding } from "../../services/workspaceApi";
import { Icon } from "../shared/WorkspacePrimitives";
import {
  ASPECTS_REGIONS,
  ESTIMATED_STAGE_LABELS,
  diagnosticAlerts,
  findingNeedsReview,
  parseDiagnosticNote,
  serializeDiagnosticNote,
  studyDiagnosticStage,
  type DiagnosticAssessment,
  type NoteSection,
} from "./diagnosticReport";
export { initialDiagnosticNote, parseDiagnosticNote } from "./diagnosticReport";

/**
 * Reverse parser: extracts structured DiagnosticAssessment fields directly
 * from free-text clinical narratives (Findings + Impression) so radiologists
 * can stay in a pure text / dictation high-focus workflow.
 */
export function parseAssessmentFromFreeText(
  note: Record<NoteSection, string>,
  base: DiagnosticAssessment,
): DiagnosticAssessment {
  const next: DiagnosticAssessment = {
    ...base,
    aspectsRegions: [...base.aspectsRegions],
  };

  const lines = note.Findings.split("\n");
  const getLineText = (targetLabel: string) => {
    const found = lines.find((l) => noteLine(l, "Findings").label === targetLabel);
    return found ? noteLine(found, "Findings").value.trim() : "";
  };

  const diffusionText = getLineText("Diffusion");
  const flairText = getLineText("FLAIR");
  const coreText = getLineText("Core & score");
  const hemorrhageText = getLineText("Hemorrhage");
  const massText = getLineText("Mass effect");
  const vesselsText = getLineText("Vessels");
  const fullContext = `${note.Findings}\n${note.Impression}`;

  // 1. Diffusion (DWI / ADC)
  if (diffusionText && !/cannot be (confirmed|excluded)|not yet confirmed|not exclude|unavailable/i.test(diffusionText)) {
    if (/\b(no|absent|without)\b.{0,25}\b(acute\s+)?(restricted\s+diffusion|lesion|infarct)/i.test(diffusionText)) {
      next.lesion = "absent";
      next.dwi = "normal";
      next.adc = "normal";
    } else if (/\b(true\s+restricted\s+diffusion|restricted\s+diffusion|acute\s+ischemi)/i.test(diffusionText) && !/shine-through|no longer|without restriction/i.test(diffusionText)) {
      next.lesion = "confirmed";
      next.dwi = "high";
      next.adc = "low";
    } else {
      if (/\bdwi\b.{0,20}\b(hyperintense|high|bright|restricted)/i.test(diffusionText)) {
        next.dwi = "high";
        next.lesion = "confirmed";
      } else if (/\bdwi\b.{0,20}\b(normal|isointense)/i.test(diffusionText)) {
        next.dwi = "normal";
      }
      if (/\badc\b.{0,20}\b(hypointense|low|dark|restricted)/i.test(diffusionText)) {
        next.adc = "low";
        next.lesion = "confirmed";
      } else if (/\badc\b.{0,20}\b(normal|isointense|pseudonormal)/i.test(diffusionText)) {
        next.adc = "normal";
      } else if (/\badc\b.{0,20}\b(hyperintense|high)/i.test(diffusionText)) {
        next.adc = "high";
      }
    }
  }

  // 2. FLAIR & DWI-FLAIR Mismatch
  if (flairText) {
    const mismatchAbsent = /\b(no|without|absent)\b.{0,20}\bmismatch\b|\bmismatch\s+(?:is\s+)?(?:absent|negative)\b/i.test(flairText);
    if (/\bflair\s+(?:signal\s+)?(hyperintense|high|bright|positive)\b/i.test(flairText) &&
        !/\b(no|without|absent)\s+(?:corresponding\s+)?flair\b/i.test(flairText)) {
      next.flair = "high";
      next.dwiFlairMismatch = undefined;
    } else if (/\bflair\s+(?:signal\s+)?(hypointense|low)\b/i.test(flairText)) {
      next.flair = "low";
      next.dwiFlairMismatch = undefined;
    } else if (
      /\b(no|without|absent)\b.{0,25}\b(corresponding\s+)?flair\b.{0,15}\b(hyperintens|signal|change)/i.test(flairText) ||
      /\bflair\s+(?:signal\s+)?(isointense|normal|negative)\b/i.test(flairText) ||
      (/\bdwi[-–]flair\s+mismatch\b/i.test(flairText) &&
        !/not determined|cannot|unavailable/i.test(flairText) && !mismatchAbsent)
    ) {
      next.flair = "normal";
      next.dwiFlairMismatch = undefined;
    }
    if (mismatchAbsent) next.dwiFlairMismatch = false;
  }

  // Susceptibility limitations are not positive hemorrhage findings.
  const hemCombined = [hemorrhageText, ...note.Impression.split("\n")]
    .filter((line) => !/not performed|not assessed|cannot be .*excluded|not excluded/i.test(line))
    .join("\n");
  if (/\b(no|without|absent|negative\s+for)\b.{0,30}\b(intracranial\s+)?(hemorrhage|bleeding|hematoma|transformation)/i.test(hemCombined)) {
    next.hemorrhage = "none";
  } else if (/\b(?:primary\s+ich|(?:primary\s+)?intracranial\s+hemorrhage|(?:primary\s+)?intracerebral\s+hemorrhage)\b/i.test(hemCombined)) {
    next.hemorrhage = "primary_ich";
  } else {
    const grade = hemCombined.match(/\b(HI1|HI2|PH1|PH2)\b/i)?.[0]?.toUpperCase();
    if (grade === "HI1" || grade === "HI2" || grade === "PH1" || grade === "PH2") next.hemorrhage = grade;
    else if (/\bhemorrhagic\s+transformation\b/i.test(hemCombined)) next.hemorrhage = "transformation_ungraded";
    else if (/\bhemorrhage\s+(?:present|identified|detected|seen)\b/i.test(hemCombined)) next.hemorrhage = "unclassified";
  }

  // 4. Mass Effect & Midline Shift (mm)
  const massCombined = `${massText}\n${note.Impression}`;
  const shiftMatch = massCombined.match(/midline\s+shift\s*(?:of\s*|:?\s*)?(\d+(?:\.\d+)?)\s*mm/i);
  if (shiftMatch && !/\b(no|without|absent)\b.{0,25}\bmidline\s+shift/i.test(massCombined)) {
    next.massEffect = "present";
    next.midlineShiftMm = shiftMatch[1];
  } else if (/\b(no|without|absent)\b.{0,25}\b(significant\s+)?(mass\s+effect|midline\s+shift)/i.test(massCombined)) {
    next.massEffect = "none";
    next.midlineShiftMm = "";
  } else if (/\b(mass\s+effect|sulcal\s+effacement|ventricle\s+compression|uncal\s+herniation)\b/i.test(massCombined)) {
    next.massEffect = "present";
  }

  // 5. Intracranial Vasculature (LVO)
  const vesselCombined = `${vesselsText}\n${note.Impression}`;
  if (
    /\b(no|without|absent)\b.{0,25}\b(lvo|large\s+vessel\s+occlusion|occlusion|stenosis)\b/i.test(vesselCombined) ||
    /\bmajor\s+intracranial\s+arteries\s+(are\s+)?patent\b/i.test(vesselCombined)
  ) {
    next.vessels = "no_lvo";
    next.occludedVessel = "";
  } else if (/\b(lvo|large\s+vessel\s+occlusion|complete\s+occlusion|occluded)\b/i.test(vesselCombined)) {
    next.vessels = "lvo";
    const vesselDetail = vesselCombined.match(
      /\b((?:left|right|bilateral)?\s*(?:terminal\s+)?(?:ICA|MCA(?:\s*[-–]?\s*M[12])?|M[12]\s*(?:segment\s*(?:of\s*(?:the\s*)?)?)?(?:left|right)?\s*(?:MCA)?|ACA(?:\s*A[12])?|PCA(?:\s*P[12])?|basilar\s+artery|BA|vertebral\s+artery|VA))\b/i,
    );
    if (vesselDetail?.[1]?.trim()) {
      next.occludedVessel = vesselDetail[1].trim();
    }
  }

  // 6. DWI-ASPECTS regions if mentioned in free text
  const regionsMatch = `${coreText}\n${fullContext}`.match(
    /(?:affected\s+regions?|DWI-ASPECTS[^.)\n]*)\s*[:(]\s*([A-Z0-9,\s]+)\)?/i,
  );
  if (regionsMatch?.[1]) {
    const tokens = regionsMatch[1]
      .split(/[\s,]+/)
      .map((t) => t.trim().toUpperCase())
      .filter((t): t is (typeof ASPECTS_REGIONS)[number] =>
        (ASPECTS_REGIONS as readonly string[]).includes(t),
      );
    if (tokens.length > 0) {
      next.aspectsReviewed = true;
      next.aspectsRegions = Array.from(new Set(tokens));
    }
  }

  return next;
}

const reportFields = {
  Findings: {
    Lesion: ["Location","Number","Size","Structure","Diffusion","FLAIR","Margins","Enhancement","Invasion","Mass effect"],
    Hemispheres: ["Right","Left"].flatMap(side => ["frontal","parietal","temporal","occipital"].map(lobe => side+" "+lobe+" lobe")),
    "Deep structures": ["Basal ganglia","Thalami","Internal capsules","Corpus callosum"],
    "Posterior fossa": ["Brainstem","Cerebellum"],
    "Ventricles and spaces": ["Ventricles","Midline","Sulci and cisterns","Extra-axial spaces"],
    "Vessels and hemorrhage": ["Vessels","Hemorrhage"],
    "Skull base and surroundings": ["Sella and pituitary","Orbits","Sinuses and mastoids","Skull and scalp","Other findings"],
  },
  Impression: {Diagnosis:["Diagnosis","Complications","Stage","Severity","Differential diagnosis"]},
  Recommendation: {Decision:["Further investigations","Intervention","Follow-up"]},
};

function noteLine(line: string, section: NoteSection) {
  const bullet = line.match(/^(\s*•\s*)(.*)$/);
  const marker = bullet?.[1] ?? "";
  const content = bullet?.[2] ?? line;
  if (section === "Findings") {
    const divider = content.indexOf(":");
    if (divider > -1) {
      const label = content.slice(0, divider).trim();
      return {
        prefix: `${marker}${label}: `,
        label,
        value: content.slice(divider + 1).trimStart(),
      };
    }
  }
  return { prefix: marker, label: "", value: content };
}

export function DiagnosticNote({
  study,
  value,
  assessment,
  onAssessmentChange,
  onChange,
  onSubmit,
  consultation = false,
  consultationDock,
  active = true,
  disabled,
  saveStatus,
  generated,
  children,
}: {
  study: LiveStudy;
  value: string;
  assessment: DiagnosticAssessment;
  onAssessmentChange?: (value: DiagnosticAssessment) => void;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  consultation?: boolean;
  consultationDock?: HTMLElement | null;
  active?: boolean;
  disabled: boolean;
  saveStatus: string;
  generated: Record<NoteSection, string>;
  children?: ReactNode;
}) {
  const note = parseDiagnosticNote(value, study);
  const latestNote = useRef(note);
  latestNote.current = note;
  const latestAssessment = useRef(assessment);
  latestAssessment.current = assessment;

  const focused = useRef<HTMLTextAreaElement | null>(null);
  const lastDictationLine = useRef<{ section: NoteSection; index: number } | null>(null);
  const recognition = useRef<{ start: () => void; stop: () => void } | null>(null);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const [editing, setEditing] = useState<{
    section: NoteSection;
    index: number;
    draft?: string;
  } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const alerts = diagnosticAlerts(study, assessment);
  const isCritical = alerts.length > 0;
  const alertKey = JSON.stringify([
    alerts,
    assessment.vessels === "lvo" ? assessment.occludedVessel : null,
    assessment.hemorrhage,
  ]);
  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);
  const isDismissed = dismissedAlertKey === alertKey;
  const showCritical = isCritical && !isDismissed;
  const stage = ESTIMATED_STAGE_LABELS[studyDiagnosticStage(study, assessment)];
  const [manualCompose, setManualCompose] = useState(false);
  const [manualNote, setManualNote] = useState("");
  const [alertError, setAlertError] = useState("");
  const [sendingAlert, setSendingAlert] = useState(false);
  const sendingAlertRef = useRef(false);
  const [sentAt, setSentAt] = useState(study.criticalAlertAt);
  const alertAction = useRef<HTMLButtonElement>(null);
  const restoreAlertFocus = useRef(false);
  const toggleCriticalDetails = () => {
    restoreAlertFocus.current = true;
    setDismissedAlertKey(isDismissed ? null : alertKey);
    setAlertError("");
  };

  useEffect(() => {
    if (dismissedAlertKey !== null && dismissedAlertKey !== alertKey) setDismissedAlertKey(null);
  }, [alertKey, dismissedAlertKey]);

  useLayoutEffect(() => {
    if (!restoreAlertFocus.current) return;
    restoreAlertFocus.current = false;
    alertAction.current?.focus();
  }, [isDismissed]);

  const notifyClinicalTeam = async () => {
    const reason = isCritical ? alerts.join("; ") : manualNote.trim();
    if (!reason || disabled || sentAt || sendingAlertRef.current) return;
    const message = [
      reason,
      isCritical && assessment.vessels === "lvo" && assessment.occludedVessel.trim(),
      isCritical && !["unknown", "none", "unclassified"].includes(assessment.hemorrhage) &&
        `Hemorrhage classification: ${assessment.hemorrhage === "transformation_ungraded" ? "ECASS grade pending" : assessment.hemorrhage === "primary_ich" ? "Primary intracranial hemorrhage" : `ECASS ${assessment.hemorrhage}`}`,
    ].filter(Boolean).join(" · ");
    sendingAlertRef.current = true;
    setSendingAlert(true);
    setAlertError("");
    try {
      const result = await flagCriticalFinding(study.id, message);
      setSentAt(result.ts);
      setManualCompose(false);
    } catch {
      setAlertError("Could not record the finding. Try again.");
    } finally {
      sendingAlertRef.current = false;
      setSendingAlert(false);
    }
  };

  useLayoutEffect(() => {
    if (!editing || !editorRef.current) return;
    const media = gsap.matchMedia();
    const ctx = gsap.context(() => {
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(editorRef.current, {
          y: 3,
          opacity: 0.85,
          duration: 0.18,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      });
    }, editorRef);
    return () => {
      media.revert();
      ctx.revert();
    };
  }, [editing?.section, editing?.index]);

  const [stationDock, setStationDock] = useState<HTMLElement | null>(null);
  const footerTarget = consultation ? consultationDock : stationDock;

  useEffect(() => () => recognition.current?.stop(), []);
  useLayoutEffect(() => {
    if (!consultation) setStationDock(document.getElementById("rad-note-dock-slot"));
  }, [consultation]);
  useEffect(() => {
    if (!active || disabled) recognition.current?.stop();
  }, [active, disabled]);

  const update = (section: NoteSection, text: string, assessmentText?: string) => {
    const next = { ...latestNote.current, [section]: text };
    latestNote.current = next;
    onChange(serializeDiagnosticNote(next));
    if (!onAssessmentChange || !assessmentText || (section !== "Findings" && section !== "Impression")) return;
    const parsed = parseAssessmentFromFreeText(
      { Technique: "", Findings: "", Impression: "", Recommendation: "", [section]: assessmentText },
      latestAssessment.current,
    );
    if (JSON.stringify(parsed) !== JSON.stringify(latestAssessment.current)) onAssessmentChange(parsed);
  };

  const updateLine = (section: NoteSection, index: number, text: string) => {
    const lines = noteLines(section, latestNote.current);
    const existing = lines[index];
    if (existing == null && (!text.trim() || /^[^:\n]+:\s*$/.test(text))) return;
    const { prefix, label } = noteLine(existing ?? "• ", section);
    const remove = !text.trim() && !label;
    if (remove) lines.splice(index, 1);
    else lines[index] = `${prefix}${text.trim().replace(/\r?\n/g, "\n• ")}`;
    update(section, lines.join("\n"), remove ? undefined : lines[index]);
  };

  const noteLines = (section: NoteSection, source = note) => source[section] ? source[section].split("\n") : [];

  const startEdit = (section: NoteSection, index?: number, draft?: string) => {
    focused.current?.blur();
    setMicError("");
    setEditing({ section, index: index ?? noteLines(section, latestNote.current).length, draft });
  };

  const fieldPicker = (section: keyof typeof reportFields) => !consultation && (
    <select className="rad-field-picker" aria-label={"Document 4D field in " + section}
      disabled={disabled} value="" onChange={event => {
        const label = event.target.value;
        if (!label) return;
        const index = noteLines(section,latestNote.current).findIndex(line =>
          line.replace(/^[•\s-]*/, "").split(":")[0].trim().toLowerCase() === label.toLowerCase());
        if (index >= 0) startEdit(section,index);
        else startEdit(section,undefined,label + ": ");
      }}>
      <option value="">Document a 4D field…</option>
      {Object.entries(reportFields[section]).map(([group,labels]) =>
        <optgroup label={group} key={group}>{labels.map((label:string)=>
          <option key={label} value={label}>{label}</option>)}</optgroup>)}
    </select>
  );

  const addLine = (section: "Findings" | "Impression" | "Recommendation") => (
    <button
      type="button"
      className="rad-add-finding"
      disabled={disabled}
      onMouseDown={(event) => { if (editing) event.preventDefault(); }}
      onClick={() => startEdit(section, undefined, "")}
    >
      + Add {section === "Findings" ? "finding" : section.toLowerCase()}
    </button>
  );

  const renderLines = (section: NoteSection) => {
    const lines = noteLines(section);
    if (editing?.section === section && editing.index === lines.length) lines.push("• ");
    return lines.map((line, index) => {
      const { label, value: lineValue } = noteLine(line, section);
      const active = editing?.section === section && editing.index === index;
      const placeholder = label === "Other findings" && /^(None recorded\.?|)$/.test(lineValue.trim());
      const displayLabel = label === "Diffusion" ? "Diffusion (DWI + ADC)" : label;
      const needsReview = section === "Findings" && findingNeedsReview(line);
      const editLine = () => startEdit(section, index, placeholder ? "" : undefined);
      const editProps = {
        disabled,
        onMouseDown: (event: React.MouseEvent<HTMLButtonElement>) => {
          if (editing) event.preventDefault();
        },
        onClick: editLine,
        "aria-label": `Edit ${displayLabel || section} line ${index + 1}: ${lineValue}`,
      };
      if (placeholder && !active) {
        return (
          <button
            type="button"
            key={index}
            className="rad-add-finding"
            disabled={disabled}
            onMouseDown={(event) => {
              if (editing) event.preventDefault();
            }}
            onClick={editLine}
          >
            + Add finding
          </button>
        );
      }
      const text = active ? (editing.draft ?? lineValue) : lineValue;
      const firstSentence =
        section === "Impression" && index === 0 ? text.match(/^(.+?\.)(\s.+)$/) : null;
      const lineContent = (
        <>
          {label && <span className="rad-note-line-label">{displayLabel}</span>}
          {(section === "Impression" || section === "Recommendation") && (
            <span className="rad-note-bullet" aria-hidden="true">
              •
            </span>
          )}
          <span>
            {firstSentence ? (
              <>
                <strong>{firstSentence[1]}</strong>
                {firstSentence[2]}
              </>
            ) : (
              text.trim() || "Click to add text"
            )}
          </span>
        </>
      );
      return (
        <div className={`rad-note-line${active ? " is-editing" : ""}`} key={`${section}-${index}`}>
          {active ? (
            <div
              ref={editorRef}
              className="rad-line-editor"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setEditing(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  focused.current = null;
                  setEditing(null);
                }
              }}
            >
              <textarea
                autoFocus
                aria-label={`Edit ${displayLabel || section} line ${index + 1}`}
                data-section={section}
                data-index={index}
                value={text}
                disabled={disabled}
                rows={Math.max(2, Math.ceil(text.length / 48))}
                onFocus={(event) => {
                  focused.current = event.currentTarget;
                  lastDictationLine.current = { section, index };
                }}
                onBlur={(event) => {
                  if (focused.current === event.currentTarget) focused.current = null;
                  if (editing.draft !== undefined) updateLine(section, index, text);
                }}
                onChange={(event) => setEditing({ section, index, draft: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    if (editing.draft !== undefined) updateLine(section, index, text);
                    focused.current = null;
                    setEditing(null);
                    if (event.ctrlKey || event.metaKey) onSubmit?.();
                  }
                }}
              />
            </div>
          ) : (
            <button type="button" className={`rad-note-line-value${needsReview ? " needs-review" : ""}`} {...editProps}>
              {lineContent}
            </button>
          )}
        </div>
      );
    });
  };

  const dictate = () => {
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const Speech =
      (
        window as Window & {
          SpeechRecognition?: new () => any;
          webkitSpeechRecognition?: new () => any;
        }
      ).SpeechRecognition ||
      (window as Window & { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Speech) {
      setMicError("Speech input is not available in this browser.");
      return;
    }

    const fallbackLines = latestNote.current.Findings.split("\n");
    const fallbackIndex = Math.max(
      0,
      fallbackLines.findIndex((line) => noteLine(line, "Findings").label === "Other findings"),
    );
    const selected = focused.current
      ? {
          section: focused.current.dataset.section as NoteSection,
          index: Number(focused.current.dataset.index),
        }
      : (lastDictationLine.current ?? { section: "Findings" as const, index: fallbackIndex });
    const { section, index } = selected;
    const currentLine =
      focused.current?.value ??
      noteLine(latestNote.current[section].split("\n")[index] ?? "", section).value;
    const start = focused.current ? focused.current.selectionStart : currentLine.length;
    const end = focused.current ? focused.current.selectionEnd : currentLine.length;

    if (!focused.current) setEditing({ section, index });
    lastDictationLine.current = selected;

    const instance = new Speech();
    instance.lang = "en-US";
    instance.interimResults = true;
    let receivedSpeech = false;
    let failed = false;

    instance.onresult = (event: {
      results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
    }) => {
      const spoken = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join(" ")
        .trim();
      if (!spoken) return;
      if (!Array.from(event.results).every((result) => result.isFinal)) {
        setMicError(`Listening… ${spoken}`);
        return;
      }
      receivedSpeech = true;

      const current = currentLine;
      const isDefaultPlaceholder =
        section === "Findings" &&
        index === fallbackIndex &&
        /^(None recorded\.?|)$/.test(current.trim());
      const next = isDefaultPlaceholder
        ? spoken
        : `${current.slice(0, start)}${spoken}${current.slice(end)}`;

      setEditing({ section, index, draft: next });
      updateLine(section, index, next);
      const targetLabel =
        section === "Findings"
          ? noteLine(latestNote.current[section].split("\n")[index] ?? "", section).label
          : section;
      setMicError(`Dictation added to ${targetLabel}.`);

      requestAnimationFrame(() => {
        const target = document.querySelector<HTMLTextAreaElement>(
          `textarea[data-section="${section}"][data-index="${index}"]`,
        );
        target?.focus();
        const caret = Math.min(
          isDefaultPlaceholder ? spoken.length : start + spoken.length,
          target?.value.length ?? 0,
        );
        target?.setSelectionRange(caret, caret);
      });
    };

    instance.onerror = (event: { error: string }) => {
      failed = true;
      setMicError(
        event.error === "not-allowed"
          ? "Microphone access denied. Check browser permissions."
          : `Dictation failed (${event.error}). Try again.`,
      );
      setListening(false);
    };

    instance.onend = () => {
      recognition.current = null;
      setListening(false);
      if (!failed && !receivedSpeech) setMicError("No speech captured. Try again.");
    };

    recognition.current = instance;
    const listeningLabel =
      section === "Findings"
        ? noteLine(latestNote.current[section].split("\n")[index] ?? "", section).label
        : section;
    setMicError(`Listening in ${listeningLabel}…`);
    try {
      instance.start();
      setListening(true);
    } catch {
      setMicError("Could not start the microphone.");
    }
  };

  const noteFoot = (
    <div className="rad-note-foot">
      <span role="status">
        {micError ||
          (listening
            ? "Listening…"
            : `${editing?.draft !== undefined ? "Editing" : saveStatus}`)}
      </span>
      <button
        type="button"
        onMouseDown={(event) => {
          if (focused.current) event.preventDefault();
        }}
        onClick={dictate}
        aria-label={listening ? "Stop dictation" : "Speak to type"}
        aria-pressed={listening}
        disabled={disabled}
      >
        <Icon name="mic" size={18} />
      </button>
    </div>
  );

  return (
    <div className="rad-note-editor">
      {!consultation && <section
        className={`rad-critical-card${sentAt ? " is-sent" : showCritical ? " is-detected" : ""}`}
        aria-label="Critical finding review"
        onKeyDown={(event) => {
          if (event.key === "Escape" && manualCompose && !sendingAlert) {
            event.preventDefault();
            setManualCompose(false);
            setManualNote("");
            setAlertError("");
          }
        }}
      >
        {showCritical && !sentAt && (
          <div className="rad-critical-heading" role="alert">
            <strong className="rad-critical-badge">CRITICAL</strong>
            <ul className="rad-critical-reasons" role="list">
              {alerts.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          </div>
        )}
        {sentAt ? (
          <p className="rad-critical-receipt" role="status">
            Critical finding recorded at {new Date(sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. No external notification sent.
          </p>
        ) : !isCritical && manualCompose && (
          <label className="rad-review-field">
            Critical finding
            <textarea autoFocus rows={2} maxLength={4000} value={manualNote}
              disabled={disabled || sendingAlert} onChange={(event) => setManualNote(event.target.value)} />
          </label>
        )}
        {!sentAt && (showCritical || (!isCritical && manualCompose) || sendingAlert) ? (
          <>
            <div className="rad-critical-actions">
              <button type="button" className="rad-critical-notify"
                disabled={disabled || sendingAlert || (!isCritical && !manualNote.trim())}
                onClick={() => void notifyClinicalTeam()}
              >
                {sendingAlert ? "Saving…" : "Record critical finding"}
              </button>
              {showCritical && (
                <button ref={alertAction} type="button" className="rad-critical-dismiss"
                  disabled={disabled || sendingAlert} onClick={toggleCriticalDetails}>
                  Dismiss
                </button>
              )}
              {manualCompose && !isCritical && (
                <button type="button" disabled={sendingAlert} onClick={() => {
                  setManualCompose(false);
                  setManualNote("");
                  setAlertError("");
                }}>Cancel</button>
              )}
            </div>
            {showCritical && alerts.includes("DWI–FLAIR mismatch") && (
              <p className="rad-critical-meta">Verify onset and the &lt; 4.5 h window</p>
            )}
          </>
        ) : !sentAt && (
          <button ref={alertAction} type="button" className="rad-critical-trigger" disabled={disabled}
            onClick={isDismissed ? toggleCriticalDetails : () => setManualCompose(true)}>
            {isDismissed ? "Show critical findings" : "Flag critical finding"}
          </button>
        )}
        {alertError && <p className="rad-critical-error" role="alert">{alertError}</p>}
      </section>}
      {children}
      <div className="rad-note-boxes">
        {consultation && note.Technique && (
          <div className="rad-note-box">
            <h3>Technique</h3>
            <div className="rad-note-lines">{renderLines("Technique")}</div>
          </div>
        )}
        <div className="rad-note-box findings">
          <h3>Findings</h3>
          <div className="rad-note-lines">{renderLines("Findings")}</div>
          {fieldPicker("Findings")}
          {consultation && !noteLines("Findings").some(line => {
            const { label, value } = noteLine(line, "Findings");
            return label === "Other findings" && /^(None recorded\.?|)$/.test(value.trim());
          }) && addLine("Findings")}
          {note.Findings !== generated.Findings && (
            <button
              className="rad-note-reset"
              type="button"
              disabled={disabled}
              onClick={() => update("Findings", generated.Findings)}
            >
              Reset to original version
            </button>
          )}
        </div>
        {(["Impression"] as const).map((section) => (
          <div key={section} className={`rad-note-box ${section.toLowerCase()}`}>
            <div className="rad-note-box-heading">
              <h3>{section}</h3>
              {note[section] !== generated[section] && (
                <button
                  className="rad-note-reset"
                  type="button"
                  disabled={disabled}
                  onClick={() => update(section, generated[section])}
                >
                  Reset to original version
                </button>
              )}
            </div>
            <div className="rad-note-lines">{renderLines(section)}</div>
          {fieldPicker(section)}
            {addLine(section)}
          </div>
        ))}
      </div>

      <section className="station-recommendation">
        <h3>Recommendation</h3>
        <div className="rad-note-lines" role="list" aria-label="Recommendations">
          {renderLines("Recommendation")}
        </div>
        {fieldPicker("Recommendation")}
        {addLine("Recommendation")}
      </section>

      {footerTarget ? createPortal(noteFoot, footerTarget) : noteFoot}
    </div>
  );
}
