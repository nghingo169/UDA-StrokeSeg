import { useEffect, useState } from "react";
import { Action, Sync } from "./Actions";
import { readEvents, stamp, clock, type Props } from "./data";
import { Badge, Facts, Grid, Icon, Screen, Search } from "./ui";

export function Accounts({ data: d, item }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [accountId, select] = useState(
    item ?? d.accounts.find((a) => a.status === "Missing a role")?.id,
  );
  const rows = d.accounts.filter(
    (a) =>
      (filter === "All" || filter === a.status) &&
      (a.name + " " + a.email).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const a = rows.find((a) => a.id === accountId) ?? rows[0];

  return (
    <Screen
      label="Hospital directory"
      title="Accounts"
      description="Identity and job title come from HRM. Roles are assigned here."
      actions={<Sync configured={d.configured} primary />}
      side={
        <>
          <small>Account details</small>
          {a && (
            <>
              <div className="it-person">
                <b>
                  {a.name
                    .replace(/^Dr\. /, "")
                    .split(" ")
                    .map((s) => s[0])
                    .slice(0, 2)}
                </b>
                <div>
                  <strong>{a.name}</strong>
                  <p>
                    {a.department} · {a.email}
                  </p>
                </div>
              </div>
              <Facts
                rows={[
                  ["Role", a.role],
                  ["Job title (HRM)", a.title],
                  ["Status", a.status],
                  ...(a.unprovisioned ? [["Sign-in", "Initial password required"]] : []),
                  ["Last sign-in", a.login ?? a.activity?.[0]?.[1]],
                ]}
              />
              {a.id && !a.self && (
                <Action
                  label="Manage access"
                  path={"/admin/accounts/" + a.id}
                  description={"Change access for " + a.name + " (" + a.email + ")."}
                  fields={[
                    ...(a.unprovisioned
                      ? [
                          {
                            key: "initial_password",
                            type: "password",
                            label: "Initial password (optional, 12+ characters)",
                            optional: true,
                          },
                        ]
                      : []),
                    {
                      key: "role",
                      label: "Role",
                      options: ["Unassigned", "radiologist", "physician", "hod", "it"],
                      value: a.roleCode,
                    },
                    {
                      key: "access",
                      label: "Account",
                      options: ["Active", "Locked"],
                      value: a.status === "Locked" ? "Locked" : "Active",
                    },
                  ]}
                  body={(v) => ({
                    role: v.role === "Unassigned" ? null : v.role,
                    initial_password: v.initial_password || undefined,
                    active: v.access === "Active",
                  })}
                />
              )}
            </>
          )}
          <Facts
            title="HRM synchronization"
            rows={[
              ["Last sync", stamp(d.hrm?.at)],
              ["New accounts", d.hrm?.created],
              ["Updated", d.hrm?.updated],
              ["Errors", d.hrm?.at ? 0 : null],
            ]}
          >
            <div className="it-wide">
              <Sync configured={d.configured} />
            </div>
          </Facts>
          {a && <Facts title="Recent activity" rows={a.activity ?? [["No activity available."]]} />}
        </>
      }
    >
      <div className="it-actions">
        {[
          "All",
          "Missing a role",
          ...new Set([
            "Locked",
            ...d.accounts.map((x) => x.status).filter((s) => s === "Inactive"),
          ]),
        ].map((f) => (
          <button
            className="it-filter"
            aria-pressed={filter === f}
            key={f}
            onClick={() => setFilter(f)}
          >
            {f} {f === "All" ? d.accounts.length : d.accounts.filter((x) => x.status === f).length}
          </button>
        ))}
        <Search value={query} set={setQuery} placeholder="Search name or email" />
      </div>
      <Grid
        columns={["Name", "Department", "Role", "Status", "Last active"]}
        rows={rows.map((x) => [x.name, x.department, x.role, <Badge>{x.status}</Badge>, x.last])}
        selected={rows.indexOf(a)}
        onSelect={(i) => select(rows[i].id)}
        empty="No matching accounts."
      />
    </Screen>
  );
}
export function Audit({ data: d }: Props) {
  const [query, setQuery] = useState("");
  const [user, setUser] = useState("");
  const [event, setEvent] = useState("");
  const [day, setDay] = useState(false);
  const [chosen, select] = useState(d.events[0]);
  const [events, setEvents] = useState(d.events);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);
  useEffect(() => {
    let active = true;
    void readEvents()
      .then((batch) => {
        if (!active) return;
        setEvents(batch);
        select(batch[0]);
        setMore(batch.length === 200);
      })
      .catch(() => {
        if (active) setError("Unable to load audit records. Try again.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function page(resource: string, append = false) {
    setBusy(true);
    setError("");
    try {
      const batch = await readEvents(append ? events[events.length - 1]?.id : "", resource);
      setMore(batch.length === 200);
      setEvents(append ? [...events, ...batch] : batch);
      if (!append) {
        setTarget(resource);
        setQuery("");
        setEvent("");
        setUser("");
        setDay(false);
        select(batch[0]);
      }
    } catch {
      setError("Unable to load audit records. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const rows = events.filter(
    (e) =>
      (!day || Date.parse(e.time) >= Date.now() - 86400000) &&
      (!user || e.user === user) &&
      (!event || e.event === event) &&
      (e.user + " " + e.target).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const e = rows.includes(chosen) ? chosen : rows[0];
  return (
    <Screen
      title="Audit log"
      label="Audit log"
      description="Read-only record of system events and user activity."
      actions={
        <button aria-pressed={day} onClick={() => setDay(!day)}>
          <Icon name="calendar" />
          {day ? "Last 24 hours" : "All dates"}
        </button>
      }
      side={
        <>
          <small>Event details</small>
          {e ? (
            <>
              <h2>{e.event}</h2>
              <Facts
                rows={[
                  ["Time", new Date(e.time).toLocaleString()],
                  ["User", e.user],
                  ...e.details.slice(0, 1),
                  ["Target", e.target],
                  ...e.details.slice(1),
                ]}
              />
              {!target && e.isStudy && (
                <button
                  onClick={() => {
                    void page(e.target);
                  }}
                >
                  Open read-only case history
                </button>
              )}
            </>
          ) : (
            <p>No event selected.</p>
          )}
        </>
      }
    >
      <div className="it-actions">
        <Search value={query} set={setQuery} placeholder="Search user or study" />
        {(["user", "event"] as const).map((k) => (
          <label className="workspace-field" key={k}>
            <select
              aria-label={"All " + k + "s"}
              value={k === "user" ? user : event}
              onChange={(ev) => (k === "user" ? setUser : setEvent)(ev.target.value)}
            >
              <option value="">All {k}s</option>
              {Array.from(new Set(events.map((x) => x[k]))).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {target && (
        <button disabled={busy} onClick={() => page("")}>
          All events · Clear {target}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {error && <button disabled={busy} onClick={() => void page(target)}>Retry loading audit events</button>}
      <Grid
        fill
        columns={["Time", "User", "Event", "Target"]}
        rows={rows.map((x) => [clock(x.time), x.user, x.event, x.target])}
        selected={rows.indexOf(e)}
        onSelect={(i) => select(rows[i])}
        empty={busy ? "Loading audit events…" : "No matching events."}
      />
      {more && (
        <button disabled={busy} onClick={() => page(target, true)}>
          Load older events
        </button>
      )}
    </Screen>
  );
}
