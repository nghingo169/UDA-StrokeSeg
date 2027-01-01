import { BarChart, Donut, StatCard } from "../shared/ClinicalCharts";
import { Icon } from "../shared/WorkspacePrimitives";
import {
  type Department,
  type Study,
  signed,
  status,
  reader,
  duration,
  chair,
  clock,
  start,
  date,
} from "./department";
import { Heading, Metric, Load } from "./Parts";

export function OverviewScreen({
  data,
  cases,
  go,
  name,
  route,
  join,
  overdue,
  rooms,
  consultationStatus,
  retryConsultations,
  range,
  setRange,
}: Department & {
  overdue: Study[];
  consultationStatus: "loading" | "error" | "empty" | "success";
  retryConsultations: () => void;
  range: string;
  setRange: (v: string) => void;
}) {
  const dashboard = route.page === "Dashboard",
    m = data.metrics;
  const stats = [
    ["Open cases", m.active_cases],
    ["Overdue", overdue.length],
    [
      "Waiting for reassignment",
      m.unassigned ?? data.cases.filter((s) => reader(s) === "Not assigned").length,
    ],
    ["Median turnaround", m.median != null ? m.median + " min" : "—"],
  ] as const;
  const doctors = data.roster
    .filter((d) => !d.role || d.role === "Radiologist")
    .sort((a, b) => b.openCases - a.openCases);
  const schedule = () => go({ page: "My schedule" });
  const next = rooms[0];
  const description =
    next &&
    [
      chair(next) === name ? "Chair" : "Invited",
      next.status === "LIVE" ? "Live" : next.status.toLowerCase(),
    ].join(" - ");
  const pending = data.leave?.filter((l) => l.status === "Pending") || [];
  const attention = (
    <section className="rad-card">
      <h2>Overdue cases</h2>
      {overdue.slice(0, 3).map((s) => (
        <div key={s.id} className="rad-row">
          <div>
            <strong>{s.id}</strong>
            <small>
              {dashboard
                ? reader(s) + " · waiting " + duration(s)
                : [reader(s), s.territory, s.nihss != null ? "NIHSS " + s.nihss : ""]
                    .filter(Boolean)
                    .join(" - ")}
            </small>
          </div>
          {!dashboard && <time className="critical">{duration(s)}</time>}
          <button onClick={() => go({ page: "Department cases", reassign:true, id: s.id })}>
            {dashboard || reader(s) !== "Not assigned" ? "Reassign" : "Assign"}
          </button>
        </div>
      ))}
      {!overdue.length && <p>No overdue cases.</p>}
    </section>
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    const matches = (time?: string | null) =>
      !!time && new Date(time).toDateString() === date.toDateString();
    return {
      label: date.toLocaleDateString("en-GB", { weekday: "short" }),
      first: cases.filter((s) => matches(s.received || s.created_at)).length,
      second: cases.filter((s) => matches(s.signed)).length,
    };
  });
  const openCases = cases.filter((s) => !signed(s));
  const counts = new Map<string, number>();
  for (const study of openCases) {
    const label = status(study);
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return (
    <>
      <div className={dashboard ? "hd-center" : "hd-center hd-overview"}>
        <Heading
          tag={dashboard ? "Department" : "Department - Radiology - Today"}
          title={dashboard ? "Department dashboard" : "Welcome back, " + name}
          titleAction={
            !dashboard && (
              <button onClick={schedule}>
                <Icon name="calendar" />
                Open my schedule
              </button>
            )
          }
          description={
            dashboard
              ? "Workload, turnaround and reviewer coverage."
              : "Department workload, overdue cases and reviewer coverage."
          }
        >
          {dashboard && (
            <>
              <label className="workspace-field">
                <select
                  aria-label="Time range"
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                >
                  <option value="all">All time</option>
                  <option value="7d">Last 7 days</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="shift">This shift</option>
                </select>
              </label>
              <button onClick={schedule}>
                <Icon name="calendar" />
                My schedule
              </button>
            </>
          )}
        </Heading>
        <div className={"rad-stats " + (dashboard ? "hd-summary" : "")}>
          {(dashboard ? [0, 1, 3, 2] : [0, 1, 2, 3]).map((i) =>
            dashboard ? (
              i === 2 ? (
                <Metric
                  key={i}
                  label="Reviewers on shift"
                  value={
                    doctors.filter((d) => d.status === "On shift").length + " of " + doctors.length
                  }
                />
              ) : (
                <Metric key={i} label={stats[i][0]} value={stats[i][1]} trend={data.trends?.[i]} />
              )
            ) : (
              <StatCard key={i} value={stats[i][1]} label={stats[i][0]} />
            ),
          )}
        </div>
        {dashboard ? (
          <>
            <div className="clinical-pair dashboard-row">
              <section>
                <h2>Cases received vs signed off</h2>
                <BarChart
                  label="Cases received and signed off per day"
                  legend={["Received", "Signed off"]}
                  samples={cases.length ? days : []}
                />
              </section>
              <section>
                <h2>Open cases by status</h2>
                {m.active_cases !== openCases.length && (
                  <p>
                    Showing {openCases.length} of {m.active_cases} open cases
                  </p>
                )}
                <Donut
                  label="open cases"
                  segments={Array.from(counts, ([label, value]) => ({ label, value }))}
                />
              </section>
            </div>
            <div className="clinical-pair dashboard-row">
              <section>
                <h2>Overdue and escalated cases</h2>
                <div
                  role="region"
                  aria-label="Overdue and escalated cases"
                  tabIndex={0}
                  className="hd-overdue-list"
                >
                  <table>
                    <thead>
                      <tr>
                        <th>Study</th>
                        <th>Radiologist</th>
                        <th>Waiting</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overdue.slice(0, 3).map((s) => (
                        <tr key={s.id}>
                          <td>
                            <button onClick={() => go({ page: "Department cases", id: s.id })}>
                              {s.id}
                            </button>
                          </td>
                          <td>{reader(s)}</td>
                          <td>{duration(s)}</td>
                          <td>
                            {s.progress?.toLowerCase() === "escalated" ? "Escalated" : "Overdue"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!overdue.length && <p>No overdue cases.</p>}
                <button onClick={() => go({ page: "Department cases", filter: "Overdue" })}>
                  View all
                </button>
              </section>
              <section>
                <h2>Reviewer coverage today</h2>
                {doctors.slice(0, 4).map((d) => (
                  <div className="rad-row" key={d.staffId}>
                    <strong>{d.name}</strong>
                    <span>{d.status}</span>
                    <span>{d.openCases} open</span>
                  </div>
                ))}
                {!doctors.length && <p>No data available.</p>}
              </section>
            </div>
          </>
        ) : (
          <div className="rad-home-grid">
            <div>
              {attention}
              <section className="rad-card">
                <h2>Reviewer workload</h2>
                {doctors.slice(0, 3).map((d) => (
                  <div className="rad-row" key={d.staffId}>
                    <div>
                      <strong>{d.name}</strong>
                      <small>{d.specialty || d.status}</small>
                    </div>
                    {d.openCases} open
                    <button onClick={() => go({ page: "Doctors", id: d.staffId })}>
                      See details
                    </button>
                  </div>
                ))}
                {!doctors.length && <p>No reviewers listed.</p>}
              </section>
            </div>
            <div>
              <section className="rad-card">
                <h2>Consultations</h2>
                {next ? (
                  <div className="rad-row">
                    <div>
                      <strong>{next.id}</strong>
                      <small>{description}</small>
                    </div>
                    <button onClick={() => join(next)}>Join</button>
                  </div>
                ) : consultationStatus === "error" ? (
                  <div className="rad-row">
                    <span role="alert">Consultations unavailable.</span>
                    <button onClick={retryConsultations}>Retry</button>
                  </div>
                ) : consultationStatus === "loading" ? (
                  <p role="status">Loading consultations…</p>
                ) : (
                  <p>No active invitations.</p>
                )}
              </section>
              <section className="rad-card">
                <h2>Leave requests</h2>
                {pending.slice(0, 2).map((l) => (
                  <div className="rad-row" key={l.id}>
                    <div>
                      <strong>{data.roster.find((d) => d.staffId === l.staffId)?.name}</strong>
                      <small>
                        {date(l.from).split(" ")[0]}–{date(l.to).slice(0, -5)} - {l.kind}
                      </small>
                    </div>
                    <button
                      onClick={() => go({ page: "Doctors", tab: "Leave requests", id: l.id })}
                    >
                      Review
                    </button>
                  </div>
                ))}
                {!pending.length && (
                  <p>{data.leave ? "No pending requests." : "Leave data unavailable."}</p>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
