import { LeaveEditor } from "./LeaveEditor";
import { changeLeave } from "./governanceApi";
import { useState } from "react";
import { Icon } from "../shared/WorkspacePrimitives";
import { type Leave, type Department, type Doctor, type Tab, date, reader, status } from "./department";
import { Person, Badge, Facts, Metric } from "./Parts";

const tabs = ["Manage doctors", "Organization chart", "Leave requests"] as const;
function exportRoster(rows: Doctor[]) {
  const csv = [
    ["Doctor", "Role", "Specialty", "Open cases", "Median read", "Status"],
    ...rows.map((d) => [d.name, d.role, d.specialty, d.openCases, d.median, d.status]),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[=+@-]/, "'$&")
              .replace(/"/g, '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "department.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Doctors({ data, route, go, name, cases, reload, notify }: Department) {
  const tab: Tab = route.tab || "Manage doctors",
    org = tab === tabs[1],
    leave = tab === tabs[2];
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [id, setId] = useState(route.id);
  const group = (d: Doctor) => d.specialty || d.role || "Radiology";
  const groups = Array.from(new Set(data.roster.map(group)));
  const requests = data.leave || [];
  const rows = data.roster.flatMap((d) =>
    (leave ? requests.filter((l) => l.staffId === d.staffId) : [undefined]).map((l) => ({
      d,
      l,
      key: l?.id || d.staffId,
    })),
  );
  const filtered = rows.filter(
    ({ d, l }) =>
      (!filter || (l?.status || d.status) === filter) &&
      [d.name, d.email, d.role, d.specialty, l?.kind]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const selected = filtered.find((r) => r.key === id) || filtered[0],
    doctor = selected?.d,
    request = selected?.l;
  const assigned = cases.filter((s) => reader(s) === doctor?.name);
  const review = () => go({ page: "Department cases", reader: doctor?.name });
  const select = (key: string) => {
    setId(key);
    document.getElementById("doctor-detail")?.scrollIntoView({ block: "nearest" });
  };
  const action = (
    <button className="rad-primary" onClick={() => go({ page: "Assignment policy" })}>
      <Icon name="sliders" />
      Assignment policy
    </button>
  );
  const coverage = doctor ? data.roster.filter((d) => group(d) === group(doctor)) : [];
  const [editing, edit] = useState<Leave | "new">();
  const [busy, wait] = useState(false);
  const working = coverage.filter(
    (d) =>
      !requests.some(
        (l) =>
          l.staffId === d.staffId &&
          request &&
          l.id !== request.id &&
          l.status === "Approved" &&
          l.from <= request.to &&
          l.to >= request.from,
      ),
  ).length;
  function decisions(item: Leave) {
    const decide = async (status: "Approved" | "Rejected") => {
      const who = data.roster.find((d) => d.staffId === item.staffId)?.name;
      if (
        !window.confirm(
          (status === "Approved" ? "Approve" : "Reject") +
            " leave for " +
            who +
            " from " +
            date(item.from) +
            " to " +
            date(item.to) +
            "?",
        )
      )
        return;
      wait(true);
      try {
        await changeLeave(item, { status });
        notify("Leave " + status.toLowerCase());
        reload();
      } catch (err) {
        notify(err instanceof Error ? err.message : "Leave update failed.");
        wait(false);
      }
    };
    return (
      <div className="hd-actions">
        {item.status === "Pending" ? (
          <>
            <button disabled={busy} onClick={() => decide("Approved")}>
              Approve
            </button>
            <button disabled={busy} onClick={() => decide("Rejected")}>
              Reject
            </button>
          </>
        ) : (
          <button disabled={busy} onClick={() => edit(item)}>
            Edit
          </button>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="hd-center">
        <header className="hd-tools">
          <div className="hd-title">
            <Icon name="people" />
            <div>
              <h1>Doctors</h1>
              <p>Manage the doctors in your department</p>
            </div>
          </div>
          <div>
            <button onClick={() => exportRoster(filtered.map((r) => r.d))}>
              <Icon name="file" />
              Export
            </button>
            {action}
          </div>
        </header>
        <nav className="hd-tabs">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-current={t === tab ? "page" : undefined}
              onClick={() => go({ page: "Doctors", tab: t })}
            >
              <Icon name={i === 0 ? "people" : i === 1 ? "layers" : "calendar"} />
              {t}
            </button>
          ))}
        </nav>
        <div className="hd-tools">
          <h2>{tab}</h2>
          {leave && (
            <button
              className="rad-primary"
              disabled={busy || !data.roster.length}
              onClick={() => edit("new")}
            >
              New request
            </button>
          )}
          {editing && (
            <LeaveEditor
              item={editing === "new" ? undefined : editing}
              close={() => edit(undefined)}
              data={data}
              reload={reload}
              notify={notify}
            />
          )}
          {org ? (
            <p>Structure and job titles come from HRM.</p>
          ) : (
            <div>
              <label className="workspace-field">
                <input
                  type="search"
                  placeholder="Search keyword…"
                  aria-label="Search doctors"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="workspace-field">
                <select
                  value={filter}
                  aria-label="Filter by status"
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">Filter</option>
                  {Array.from(new Set(rows.map((r) => r.l?.status || r.d.status))).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>
        {org ? (
          <section className="rad-card hd-tree">
            <Person name={name} detail="Head of department" />
            <div
              className="hd-org-groups" style={{"--group-count": Math.max(groups.length, 1)} as React.CSSProperties}
            >
              {groups.map((g) => {
                const team = data.roster
                  .filter((d) => group(d) === g)
                  .sort((a, b) => Number(!!b.lead) - Number(!!a.lead));
                return (
                  <section key={g}>
                    <h3>
                      {g} · {team.length} doctors
                    </h3>
                    {team.map((d) => (
                      <div className="hd-member" key={d.staffId}>
                        <Person name={d.name} detail={(d.lead ? "Lead · " : "") + d.openCases + " open"} />
                        <button aria-label={`View ${d.name}`} onClick={() => go({ page: "Doctors", id: d.staffId })}>View</button>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="rad-card hd-table">
            <table>
              <thead>
                <tr>
                  {(leave
                    ? ["Doctor", "Leave type", "Leave from", "Leave to", "Days", "Open cases", "Status", ""]
                    : ["Doctor", "Role", "Specialty", "Open cases", "Median read", "Status", ""]
                  ).map((t) => (
                    <th key={t}>
                      {["Leave from", "Leave to", "Open cases", "Median read"].includes(t) ? (
                        <span>{t}</span>
                      ) : (
                        t
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ d, l, key }) => (
                  <tr key={key} aria-selected={selected.key === key}>
                    <td>
                      <button className="hd-plain" onClick={() => select(key)}>
                        <Person name={d.name} detail={l ? d.role : d.email} />
                      </button>
                    </td>
                    {l ? (
                      <>
                        <td>
                          <Badge value={l.kind} />
                        </td>
                        <td>{date(l.from)}</td>
                        <td>{date(l.to)}</td>
                        <td>{Math.round((Date.parse(l.to) - Date.parse(l.from)) / 86400000) + 1}</td>
                      </>
                    ) : (
                      <>
                        <td>{d.role || "Radiologist"}</td>
                        <td>
                          <Badge value={group(d)} />
                        </td>
                      </>
                    )}
                    <td>{d.openCases}</td>
                    {!l && <td>{d.median != null ? d.median + " min" : "—"}</td>}
                    <td>
                      <Badge value={l?.status || d.status} />
                    </td>
                    <td>{l ? decisions(l) : <button onClick={() => select(key)}>See details</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <p>{leave && !data.leave ? "No leave records." : "No matches."}</p>}
          </section>
        )}
      </div>
      {!org && (
        <aside className="hd-rail" id="doctor-detail">
          <small>{leave ? "Coverage impact" : "Doctor details"}</small>
          {doctor ? (
            <>
              <Person
                name={doctor.name}
                detail={[
                  group(doctor),
                  request ? date(request.from).split(" ")[0] + "–" + date(request.to) : doctor.role,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
              {request ? (
                <>
                  <section className="rad-card">
                    <h2>During this leave</h2>
                    <Facts
                      items={{
                        Available:
                          working +
                          " of " +
                          coverage.length +
                          " → " +
                          Math.max(0, working - 1) +
                          " of " +
                          coverage.length,
                        "Open cases to cover": doctor.openCases,
                        "Overlapping leave":
                          requests.filter(
                            (l) =>
                              l.id !== request.id &&
                              l.status === "Approved" &&
                              l.from <= request.to &&
                              l.to >= request.from &&
                              coverage.some((d) => d.staffId === l.staffId),
                          ).length || "None",
                      }}
                    />
                  </section>
                  <p>
                    Doctors on leave are skipped by the assignment policy. Open cases are not reassigned
                    automatically, so reassign them before the leave starts.
                  </p>
                  {decisions(request)}
                  <button onClick={review}>Review open cases</button>
                </>
              ) : (
                <>
                  <div className="hd-pair">
                    <Metric label="Open cases" value={doctor.openCases} />
                    <Metric
                      label="Median read"
                      value={doctor.median != null ? doctor.median + " min" : "—"}
                    />
                  </div>
                  <section className="rad-card">
                    <h2>Profile</h2>
                    <Facts
                      items={{
                        Email: doctor.email,
                        "Job title (HRM)": doctor.title,
                        Status: doctor.status,
                        "Next leave":
                          data.leave?.find(
                            (l) =>
                              l.staffId === doctor.staffId &&
                              l.status === "Approved" &&
                              l.to >= new Date().toLocaleDateString("sv-SE"),
                          )?.from ?? (data.leave ? "None booked" : "—"),
                      }}
                    />
                  </section>
                  <section className="rad-card">
                    <h2>Assigned cases</h2>
                    {assigned.slice(0, 3).map((s) => (
                      <div className="rad-row" key={s.id}>
                        <strong>{s.id}</strong>
                        <Badge value={status(s)} />
                      </div>
                    ))}
                    {!assigned.length && <p>No assigned cases.</p>}
                  </section>
                  <button className="rad-primary" onClick={review}>
                    See assigned cases
                  </button>
                  <p>Identity and job title come from HRM. Roles are set by IT.</p>
                </>
              )}
            </>
          ) : (
            <p>Select a {leave ? "leave request" : "doctor"} to see details.</p>
          )}
        </aside>
      )}
    </>
  );
}
