import { useLayoutEffect, useState } from "react";
import type { ApiStudyRecord } from "../../hooks/useStudies";
import type { ClinicalRole, Consultationession as Session } from "../../types/consultation.types";
import { useEntrance } from "./useEntrance";
import { Icon } from "../shared/WorkspacePrimitives";
import {
  ConsultationRequestForm,
  StudyCaseField,
  type ExistingConsultation,
  type RequestUrgency,
} from "./ConsultationRequestForm";

export function RequestDrawer({
  props,
  initial = "",
  defaultUrgency,
  close,
  created,
}: {
  initial?: string;
  defaultUrgency?: RequestUrgency;
  props: {
    studies: ApiStudyRecord[];
    role?: ClinicalRole;
    studiesLoading?: boolean;
    studiesError?: boolean;
    retryStudies?: () => void;
    notify?: (message: string) => void;
  };
  close: () => void;
  created: (s: Session) => void;
}) {
  const ref = useEntrance<HTMLDialogElement>(true, true);
  const [study, setStudy] = useState(initial);
  const [existing, setExisting] = useState<ExistingConsultation | null>(null);
  const { studies, studiesLoading, studiesError, retryStudies } = props;

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, [ref]);

  // Selecting a different study remounts the keyed form. Keep keyboard focus
  // inside the modal when that field or the entire form is replaced.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open || dialog.contains(document.activeElement)) return;
    const next = existing ? ".cx-existing-session button" : "select[name=reason]";
    dialog.querySelector<HTMLElement>(next)?.focus();
  }, [ref, study, existing]);

  return (
    <div className="consult-desk request-host">
      <dialog
        className={`desk-drawer${existing ? "" : " cx-request-drawer"}`}
        data-ui-region="dialog"
        ref={ref}
        role="dialog"
        aria-labelledby="desk-title"
        onCancel={close}
        onKeyDown={(e) => {
          if (e.key !== "Tab") return;
          const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(
            "button:enabled,select:enabled,input:enabled,textarea:enabled,summary",
          )).filter((item) => item.getClientRects().length > 0);
          const first = items[0],
            last = items[items.length - 1];
          if (e.shiftKey && e.target === first) {
            e.preventDefault();
            last.focus();
          }
          if (!e.shiftKey && e.target === last) {
            e.preventDefault();
            first.focus();
          }
        }}
      >
        <header>
          <h2 id="desk-title">
            {existing ? "A consultation already exists" : "Request consultation"}
          </h2>
          <button type="button" aria-label="Close" onClick={close}>
            <Icon name="x" />
          </button>
        </header>
        {existing ? (
          <div className="cx-existing-session">
            <p>
              {existing.session
                ? `${existing.session.id} is already open for ${existing.studyId}. You are a member of this session.`
                : `An active consultation is already open for ${existing.studyId}. You are not a member, so you cannot open it.`}
            </p>
            <div className="desk-footer">
              <button type="button" onClick={existing.session ? () => setExisting(null) : close}>
                {existing.session ? "Cancel" : "Close"}
              </button>
              {existing.session && (
                <button
                  type="button"
                  className="desk-primary"
                  onClick={() => created(existing.session!)}
                >
                  Open session
                </button>
              )}
            </div>
          </div>
        ) : (
          <ConsultationRequestForm
            variant="lobby"
            defaultUrgency={defaultUrgency}
            notify={props.notify}
            studyId={study}
            emergencyEligible={
              props.role === "physician" &&
              studies.some(
                (item) => item.id === study && (item.priority ?? item.status) === "Critical",
              )
            }
            onCancel={close}
            onCreated={created}
            onExisting={setExisting}
            studyField={(busy, invalid) => (
              <StudyCaseField
                studies={studies}
                value={study}
                onChange={setStudy}
                busy={busy}
                invalid={invalid}
                loading={studiesLoading}
                error={studiesError}
                onRetry={retryStudies}
              />
            )}
          />
        )}
      </dialog>
    </div>
  );
}

export function RequestConsultationDialog({
  studyId,
  patient,
  defaultUrgency,
  onClose,
  notify,
  onExisting,
}: {
  onExisting?: (id: string) => void;
  studyId: string;
  patient?: string;
  defaultUrgency?: RequestUrgency;
  onClose: () => void;
  notify?: (message: string) => void;
}) {
  return (
    <RequestDrawer
      initial={studyId}
      defaultUrgency={defaultUrgency}
      props={{ studies: [{ id: studyId, patient }], role: "radiologist", notify }}
      close={onClose}
      created={(s) => {
        if (s.reopened) onExisting?.(s.id);
        notify?.(
          s.id +
            " · " +
            (s.reopened
              ? "Existing session found"
              : "Consultation requested. Awaiting chair assignment."),
        );
        onClose();
      }}
    />
  );
}
