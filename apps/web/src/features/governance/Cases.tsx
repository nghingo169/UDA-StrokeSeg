import { Dialog } from "../shared/Dialog";
import { createPortal } from "react-dom";
import { useMemo, useRef, useState } from "react";
import { reassignFallback } from "../../services/workspaceApi";
import { type Department, type Study, status, reader, signed, duration } from "./department";
import { Heading, Badge, Facts } from "./Parts";
import { ReaderSelect, ReassignmentPanel, type ReassignmentDraft } from "./ReassignmentFields";
import { VirtualizedTable } from "../shared/VirtualizedTable";
import "./department-cases.css";

const filters = ["All", "Overdue", "Unassigned", "Awaiting review"];
const matches = (s: Study, filter: string) =>
  filter === "All" ||
  (filter === "Overdue" ? s.progress === "overdue" && !signed(s) : status(s) === filter);

export function Cases({
  route,
  go,
  cases,
  data,
  reload,
  notify,
  incomplete,
}: Department & { incomplete: boolean }) {
  const [filter, setFilter] = useState(route.filter || "All"),
    [query, setQuery] = useState(route.reader || ""),
    [id, setId] = useState(route.id);
  const counts = useMemo(
    () => new Map(filters.map((value) => [value, cases.filter((s) => matches(s, value)).length])),
    [cases],
  );
  const rows = useMemo(() => cases.filter(
    (s) =>
      matches(s, filter) &&
      [s.id, s.patient, reader(s)].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  ), [cases, filter, query]);
  const selected = rows.find((s) => s.id === id) || rows[0];
  const [assignId, setAssignId] = useState(route.reassign ? route.id : undefined);
  const [draft, setDraft] = useState<ReassignmentDraft>();
  const panelForm = useRef<HTMLFormElement>(null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <div className="hd-center hd-cases">
        <Heading
          tag="Department cases"
          title="Department cases"
          description="Read-only overview of every study in your department."
        />
        <div className="hd-tools" data-ui-region="toolbar">
          <div>
            {filters.map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f} {counts.get(f)}
              </button>
            ))}
          </div>
          <label className="hd-case-search">
            <input
              type="search"
              placeholder="Search study, patient or radiologist"
              aria-label="Search cases"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        {incomplete && <p role="alert">Some study details could not be loaded.</p>}
        <VirtualizedTable
          rows={rows}
          columns={["Study", "Patient", "Radiologist", "Status", "Waiting", ""]}
          className="rad-card hd-table"
          tagName="section"
          label="Department cases"
          tabIndex={0}
          rowKey={(study) => study.id}
          isSelected={(study) => selected === study}
          renderCells={(study) => (
            <>
              <td><strong id={`case-study-${study.id}`}>{study.id}</strong></td>
              <td>{study.patient || "—"} {study.age != null && "· " + study.age + (study.sex?.[0] || "")}</td>
              <td>{reader(study)}</td>
              <td><Badge value={status(study)} /></td>
              <td>{duration(study)}</td>
              <td>
                <button
                  aria-describedby={`case-study-${study.id}`}
                  onClick={() => {
                    setId(study.id);
                    document.getElementById("case-detail")?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  Details
                </button>
              </td>
            </>
          )}
          empty={<p>No matching cases.</p>}
        />
      </div>
      {selected && (
        <aside id="case-detail" className="hd-rail" data-ui-region="detail" aria-label="Case details">
          <small>Case details</small>
          <h2>{selected.id}</h2>
          <Badge value={status(selected)} />
          <section className="rad-card">
            <Facts
              items={{
                Reader: reader(selected),
                Segmentation: selected.segmentation || selected.mask_type,
                QC: selected.qc_status,
                Report:
                  selected.report ||
                  (signed(selected)
                    ? "Signed off"
                    : selected.clinical_note_draft
                      ? "Draft saved"
                      : "—"),
              }}
            />
          </section>
          {!signed(selected) && data.cases.some((s) => s.id === selected.id) && (
            <>
              <ReassignmentPanel
                key={selected.id}
                formRef={panelForm}
                study={selected}
                roster={data.roster}
                onReview={(values) => {
                  setDraft(values);
                  setFailure("");
                  setAssignId(selected.id);
                }}
              />
              {assignId === selected.id && createPortal(
                <Dialog title={"Reassign case " + selected.id} close={() => setAssignId(undefined)}>
                  <form
                    className="cx-panel-fields hd-reassign-dialog"
                    key={selected.id}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget),
                        assignee = String(form.get("reader"));
                      if (!String(form.get("reason")).trim()) {
                        setFailure("Reason for reassignment is required.");
                        return;
                      }
                      setFailure("");
                      setBusy(true);
                      const submittedPanel = panelForm.current;
                      try {
                        await reassignFallback(
                          selected.id,
                          assignee,
                          String(form.get("reason")).trim(),
                        );
                        setDraft(undefined);
                        submittedPanel?.reset();
                        setAssignId(undefined);
                        notify("Reassigned " + selected.id + " to " + assignee);
                        if (route.reassign) go({ page: "Department cases", id: selected.id });
                        reload();
                      } catch {
                        setFailure("Could not reassign this case. Try again.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <strong>Choose another radiologist</strong>
                    <p>Allowed only before sign-off. Drafts and mask revisions are kept.</p>
                    <ReaderSelect study={selected} roster={data.roster} initial={draft} />
                    <textarea
                      defaultValue={draft?.reason}
                      required
                      maxLength={500}
                      name="reason"
                      aria-label="Reason for reassignment"
                      placeholder="Reason for reassignment"
                    />
                    {failure && <p role="alert">{failure}</p>}
                    <footer className="cx-panel-buttons" data-ui-region="footer"><button type="button" onClick={() => setAssignId(undefined)}>
                      Cancel
                    </button>
                    <button disabled={busy} className="rad-primary hd-wide">
                      {busy ? "Reassigning…" : "Reassign case"}
                    </button></footer>
                  </form>
                </Dialog>,
                document.body,
              )}
            </>
          )}
        </aside>
      )}
    </>
  );
}
