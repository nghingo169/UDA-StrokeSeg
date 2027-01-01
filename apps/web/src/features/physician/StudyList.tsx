import { Timeline } from "../shared/ClinicalFeedback";
import { TabChips } from "../shared/ClinicalList";
import { Donut } from "../shared/ClinicalCharts";
import { lazy, Suspense, useMemo, useState } from "react";
import { useVirtualRows } from "../../hooks/useVirtualRows";
import { Icon } from "../shared/WorkspacePrimitives";
import { day, stamp, clock, start, patient, invited, closed, type Desk, type Study } from "./model";
import { VirtualizedTable } from "../shared/VirtualizedTable";

type PatientGroup = [string, Study[]];

const VirtualizedPatientGroups = lazy(() =>
  import("./VirtualizedPatientGroups").then((module) => ({
    default: module.VirtualizedPatientGroups,
  })),
);
const Scan = lazy(() => import("./StudyScan").then((module) => ({ default: module.Scan })));

function OriginalImages({ study }: { study: Study }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide original MRI" : "View original MRI"}
      </button>
      {open && (
        <Suspense fallback={<p role="status">Loading MRI…</p>}>
          <Scan study={study} />
        </Suspense>
      )}
    </>
  );
}

export function ScheduleButton({ desk }: { desk: Desk }) {
  return (
    <button onClick={() => desk.go("My schedule")}>
      <Icon name="calendar" size={16} />
      Open my schedule
    </button>
  );
}

function NextConsultation({ desk }: { desk: Desk }) {
  const next = desk.upcoming[0];
  if (!next) return null;

  const live = next.status === "LIVE";
  return (
    <section>
      <h3>Next on my schedule</h3>
      <div className="ph-row">
        <div>
          <strong>{clock(start(next))} · {next.id}</strong>
          <small>{[next.trigger_reason, live && "Live"].filter(Boolean).join(" · ")}</small>
        </div>
        <button type="button" onClick={() => live ? desk.join(next) : desk.consult(next)}>
          {live ? "Join" : "Open"}
        </button>
      </div>
      <ScheduleButton desk={desk} />
    </section>
  );
}

function Metrics({ desk, home = false, ready }: { desk: Desk; home?: boolean; ready: boolean }) {
  const handled = desk.signed.filter((s) => s.plan);
  const pending = desk.signed.length - handled.length;
  const numbers = [
    home ? desk.signed.length : pending,
    ready ? desk.waiting.length : "—",
    pending,
    home
      ? handled.filter((s) => day(new Date(s.plan!.recorded)) === day(new Date())).length
      : handled.length,
  ];
  return (
    <div className="ph-stats">
      {[
        "Result available",
        "Awaiting reading",
        home ? "Plans to record" : "Need my treatment plan",
        home ? "Handled today" : "Handled",
      ].map((label, i) => (
        <section key={label}>
          <span>{label}</span>
          <strong>{numbers[i]}</strong>
        </section>
      ))}
    </div>
  );
}
export function Home({ desk, queueReady }: { desk: Desk; queueReady: boolean }) {
  const patients = [
    ...new Map([...desk.waiting, ...desk.signed].map((s) => [s.patient || s.id, s])).values(),
  ];
  const scores = patients.flatMap((s) => (s.nihss == null ? [] : [s.nihss]));
  const today = desk.upcoming.filter((s) => day(new Date(start(s))) === day(new Date()));
  const replies = desk.signed
    .filter((s) => s.reply_at)
    .sort((a, b) => Date.parse(b.reply_at!) - Date.parse(a.reply_at!))
    .slice(0, 3);
  const sessions = desk.sessions
    .filter((s) => !closed(s) && (!s.invitation_status || invited(s, desk.profile)))
    .slice(0, 2);
  return (
    <div className="ph-body ph-home">
      <header data-ui-region="header">
        <div className="ph-home-heading">
          <small>{desk.profile?.department || "Stroke unit"}</small>
          <div className="ph-home-title-row">
            <h1>Welcome back{desk.profile?.display_name ? ", " + desk.profile.display_name : ""}</h1>
            <div className="ph-home-title-actions">
              <ScheduleButton desk={desk} />
            </div>
          </div>
          <p>Results for the studies you ordered and consultations that need you.</p>
        </div>
      </header>
      <Metrics desk={desk} home ready={queueReady} />
      <div className="ph-columns">
        <div>
          {queueReady && (
            <section>
              <h2>Patient severity</h2>
              <p>NIHSS of your {patients.length} current patients</p>
              <Donut
                label="patients"
                segments={[
                  {
                    label: "Severe · NIHSS 21+",
                    value: scores.filter((n) => n >= 21).length,
                    color: "var(--ds-status-critical)",
                  },
                  {
                    label: "Moderate to severe · 16-20",
                    value: scores.filter((n) => n >= 16 && n <= 20).length,
                  },
                  {
                    label: "Mild to moderate · under 16",
                    value: scores.filter((n) => n < 16).length,
                  },
                  ...(scores.length === patients.length
                    ? []
                    : [
                        {
                          label: "Unavailable",
                          value: patients.length - scores.length,
                          color: "var(--ds-text-secondary)",
                        },
                      ]),
                ]}
              />
            </section>
          )}
          {["Results ready", "Treatment plans to record"].map((title, i) => {
            const rows = (i ? desk.signed.filter((s) => !s.plan) : desk.signed).slice(0, 2);
            return (
              <section key={title}>
                <h2>{title}</h2>
                {!rows.length && <p>{i ? "No plans pending." : "No new results."}</p>}
                {rows.map((s) => (
                  <div className="ph-row" key={s.id}>
                    <div>
                      <strong>{s.id}</strong>
                      <small>
                        {i
                          ? "Signed " + stamp(s.signed) + " · " + (s.signer || "—")
                          : [patient(s), s.territory, s.nihss != null && "NIHSS " + s.nihss]
                              .filter(Boolean)
                              .join(" · ")}
                      </small>
                    </div>
                    {i ? <span className="ph-warn">Plan pending</span> : stamp(s.signed)}
                    <button onClick={() => desk.open(s)}>
                      {i ? "Record plan" : "Open result"}
                    </button>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
        <div>
          <section>
            <h2>Consultations</h2>
            {!sessions.length && <p>No open consultations.</p>}
            {sessions.map((s) => (
              <div className="ph-row" key={s.id}>
                <div>
                  <strong>{s.id}</strong>
                  <small>
                    {invited(s, desk.profile)
                      ? "Invitation pending"
                      : s.status === "LIVE"
                        ? "Live"
                        : s.trigger_reason}
                  </small>
                </div>
                <button
                  onClick={() =>
                    !invited(s, desk.profile) && s.status === "LIVE"
                      ? desk.join(s)
                      : desk.consult(s)
                  }
                >
                  {invited(s, desk.profile) ? "Respond" : s.status === "LIVE" ? "Join" : "Open"}
                </button>
              </div>
            ))}
          </section>

          <Timeline title="Today's timeline">
            {today.map((s) => (
              <div key={s.id} className="ph-row">
                <time>{clock(start(s))}</time>
                <button onClick={() => desk.consult(s)}>{s.id}</button>
              </div>
            ))}
            {!today.length && <p>No consultations scheduled today.</p>}
          </Timeline>
          <section>
            <h2>Feedback to radiologists</h2>
            {!replies.length && <p>No replies yet on the feedback you sent.</p>}
            {replies.map((s) => (
              <button key={s.id} className="ph-link" onClick={() => desk.open(s)}>
                {s.id}
                <small>Reply · {stamp(s.reply_at)}</small>
              </button>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
export function Filters({
  groups,
  active,
  set,
}: {
  groups: Record<string, unknown[]>;
  active: string;
  set: (key: string) => void;
}) {
  return (
    <TabChips
      className="ph-filters"
      label="Filter studies"
      selected={active}
      onChange={set}
      tabs={Object.entries(groups).map(([label, list]) => ({ label, count: list.length }))}
    />
  );
}
function status(s: Study) {
  return !s.released ? "Awaiting reading" : s.plan ? "Handled" : "Result available";
}
function planStatus(s: Study) {
  return (
    <span className={s.plan ? "ph-good" : "ph-pending"}>
      {s.plan ? "Plan recorded" : "Plan pending"}
    </span>
  );
}
export function StudyList({
  desk,
  cases,
  queueReady,
}: {
  desk: Desk;
  cases: boolean;
  queueReady: boolean;
}) {
  const [filter, setFilter] = useState(cases ? "Signed off" : "All");
  const [query, search] = useState("");
  const [id, select] = useState("");
  const [statusId, showStatus] = useState("");
  const { pending, handled, groups } = useMemo<{
    pending: Study[];
    handled: Study[];
    groups: Record<string, Study[]>;
  }>(() => {
    const pending = desk.signed.filter((s) => !s.plan);
    const handled = desk.signed.filter((s) => s.plan);
    const groups: Record<string, Study[]> = cases
      ? { "Signed off": desk.signed, "Plan recorded": handled, "Plan pending": pending }
      : {
          All: [...desk.signed, ...desk.waiting],
          "Awaiting reading": desk.waiting,
          "Result available": pending,
          Handled: handled,
        };
    return {
      pending,
      handled,
      groups,
    };
  }, [cases, desk.signed, desk.waiting]);
  const visible = useMemo(() => groups[filter].filter((s) =>
    [s.id, s.patient, s.signer].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  ), [filter, groups, query]);
  const item = visible.find((s) => s.id === id) || visible[0];
  const groupsList = useMemo(() => {
    const grouped = new Map<string, Study[]>();
    for (const study of visible) {
      const key = study.patient || study.id;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(study);
    }
    return Array.from(grouped);
  }, [visible]);
  const virtualGroups = useVirtualRows(groupsList.length);
  const renderGroup = ([key, studies]: PatientGroup) => (
    <section key={key}>
      <div className="ph-group">
        <strong>{studies[0].patient ? patient(studies[0]) : "Patient details pending"}</strong>{" "}
        {studies.length} {studies.length === 1 ? "study" : "studies"} {studies[0].territory}
      </div>
      {studies.map((study) => (
        <div className="ph-row" key={study.id} data-selected={item === study}>
          <button className="ph-link" onClick={() => choose(study)}>
            {study.id}
          </button>
          <div>
            {[
              study.received && "Received " + stamp(study.received),
              study.nihss != null && "NIHSS " + study.nihss,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <span className={study.released ? "ph-good" : "ph-pending"}>{status(study)}</span>
          <button onClick={() => {
            if (study.released) return desk.open(study);
            window.scrollTo(0, 0);
            showStatus(study.id);
          }}>
            {study.released ? "Open result" : "View status"}
          </button>
        </div>
      ))}
    </section>
  );
  const step = item?.plan ? 2 : item?.released ? 1 : 0;
  function choose(s: Study) {
    select(s.id);
    if (matchMedia("(max-width: 1100px)").matches)
      document.querySelector(".ph-side")?.scrollIntoView();
  }
  const awaiting = !cases && desk.waiting.find((s) => s.id === statusId);
  if (awaiting)
    return (
      <div className="ph-body">
        <header>
          <div>
            <small>Patient worklist › Study status</small>
            <h1>{awaiting.id}</h1>
            <p>{patient(awaiting)}</p>
          </div>
          <span className="ph-pending">Awaiting reading</span>
        </header>
        <section>
          <h2>Result availability</h2>
          <ol className="ph-progress">
            <li aria-current="step">
              <strong>1 · Awaiting reading</strong>
              <p>Study received</p>
            </li>
            <li>
              <strong>2 · Result available</strong>
              <p>Opens after the radiologist signs off</p>
            </li>
            <li>
              <strong>3 · Handled</strong>
              <p>After you record a treatment plan</p>
            </li>
          </ol>
        </section>
        <div className="clinical-pair">
          <section>
            <h2>Study</h2>
            {Object.entries({
              Received: stamp(awaiting.received),
              "Quality check": awaiting.qc_status,
              Segmentation: awaiting.inference_status,
            }).map(([key, value]) => (
              <div key={key} className="ph-row">
                {key}
                <strong>{value || "—"}</strong>
              </div>
            ))}
          </section>
          <section>
            <h2>Result not available yet</h2>
            <p>
              The MRI and report appear here once the assigned radiologist signs off. You will see
              it in Results ready on Home.
            </p>
            <button onClick={() => showStatus("")}>Back to patient worklist</button>
          </section>
        </div>
      </div>
    );
  return (
    <div className="ph-layout">
      <div className="ph-body">
        <header>
          <div>
            <small>{cases ? "Cases" : "Stroke unit"}</small>
            <h1>{cases ? "Cases" : "Patient worklist"}</h1>
            <p>
              {cases
                ? "Signed-off studies and the treatment decisions you recorded."
                : "Available studies, grouped by patient."}
            </p>
          </div>
          {!cases && (
            <button onClick={() => desk.go("My schedule")}>
              <Icon name="calendar" size={16} />
              My schedule
            </button>
          )}
        </header>
        {!cases && <Metrics desk={desk} ready={queueReady} />}
        <div className="ph-bar">
          <Filters groups={groups} active={filter} set={setFilter} />
          <div className="ph-search">
            <Icon name="search" size={16} />
            <label className="workspace-field">
              <input
                type="search"
                placeholder="Search patient or study"
                aria-label="Search patient or study"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
        </div>
        {!item ? (
          <section role="status">No matching studies.</section>
        ) : cases ? (
          <VirtualizedTable
            rows={visible}
            columns={["Study", "Patient", "Signed off", "Radiologist", "Treatment decision", ""]}
            className="ph-table"
            tagName="section"
            label="Signed-off studies"
            rowKey={(study) => study.id}
            isSelected={(study) => study === item}
            onRowClick={(study) => choose(study)}
            renderCells={(study) => (
              <>
                <td>
                  <button
                    className="ph-link"
                    onClick={(event) => {
                      event.stopPropagation();
                      choose(study);
                    }}
                  >
                    {study.id}
                  </button>
                </td>
                <td>{patient(study)}</td>
                <td>{stamp(study.signed)}</td>
                <td>{study.signer}</td>
                <td>{planStatus(study)}</td>
                <td>
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      desk.open(study);
                    }}
                  >
                    Open result
                  </button>
                </td>
              </>
            )}
          />
        ) : (
          <div
            className="ph-study-groups"
            ref={virtualGroups.setContainer}
            role="region"
            aria-label="Patient studies"
            onKeyDownCapture={virtualGroups.onKeyDownCapture}
          >
            {virtualGroups.virtualized ? (
              <Suspense fallback={<p role="status">Loading patient groups…</p>}>
                <VirtualizedPatientGroups
                  groups={groupsList}
                  renderGroup={renderGroup}
                  scrollParent={virtualGroups.scrollParent}
                />
              </Suspense>
            ) : (
              groupsList.map((group, index) => (
                <div
                  className="ph-study-group"
                  data-index={index}
                  data-virtual-index={index}
                  key={group[0]}
                >
                  {renderGroup(group)}
                </div>
              ))
            )}
          </div>
        )}
      </div>
      <aside className="ph-side">
        {item && (
          <>
            <small>{cases ? "Recorded decision" : "Result availability"}</small>
            <h2>{item.id}</h2>
            {cases ? (
              <>
                {planStatus(item)}
                <section>
                  <h3>Clinical assessment</h3>
                  <p>{item.plan?.assessment || "No assessment recorded."}</p>
                </section>
                <section>
                  <h3>Treatment plan</h3>
                  <p>{item.plan?.treatment || "Plan pending"}</p>
                  {item.plan && (
                    <div className="ph-row">
                      Recorded
                      <span>
                        {stamp(item.plan.recorded)} · {item.plan.author}
                      </span>
                    </div>
                  )}
                </section>
                <div className="ph-actions">
                  <button className="ph-primary" onClick={() => desk.open(item)}>
                    {item.plan ? "Edit decision" : "Record plan"}
                  </button>
                  <button onClick={() => desk.create(item)}>
                    <Icon name="plus" size={16} />
                    Request consultation
                  </button>
                </div>
                <p>A consultation can be created from any signed-off case.</p>
              </>
            ) : (
              <>
                <p>{patient(item)}</p>
                <section>
                  {[
                    "Awaiting reading",
                    "Result available after sign-off",
                    "Handled after treatment plan",
                  ].map((label, i) => (
                    <div className="ph-row" key={label}>
                      {label}
                      <span className={i < step ? "ph-good" : "ph-tag"}>
                        {i < step ? "Done" : i === step ? "Current" : "Next"}
                      </span>
                    </div>
                  ))}
                </section>
                <p>
                  The signed result opens after sign-off. A study moves to Handled once you record a
                  treatment plan.
                </p>
                {item.released ? (
                  <button className="ph-primary" onClick={() => desk.open(item)}>
                    Open result
                  </button>
                ) : (
                  <>
                    {item.originals_available && <OriginalImages key={item.id} study={item} />}
                    {(item.priority ?? item.status) === "Critical" && (
                      <button onClick={() => desk.create(item)}>
                        <Icon name="plus" /> Request consultation
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
        {!cases && <NextConsultation desk={desk} />}
      </aside>
    </div>
  );
}
