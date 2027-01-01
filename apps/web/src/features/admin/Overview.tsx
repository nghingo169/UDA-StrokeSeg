import { Donut, LineChart } from "../shared/ClinicalCharts";
import { useRef, useState } from "react";
import { Action } from "./Actions";
import { stamp, seconds, attention, enabled, type Props, type Job } from "./data";
import { Facts, Grid, Icon, Metric, Screen } from "./ui";

export function Home({ data: d, name, go }: Props) {
  const missing = d.accounts.filter((a) => a.status === "Missing a role").length;
  const active = d.versions.find(enabled);
  const next = d.tasks.find((t) => t.status === "Planned" && Date.parse(t.start) >= Date.now());
  const latest = d.backups?.[0];
  return (
    <Screen
      label="System – All services"
      titleAction={
        <button onClick={() => go("My schedule")}>
          <Icon name="calendar" /> Open my schedule
        </button>
      }
      title={"Welcome back, " + name}
      description="System health, failed jobs and accounts that need attention."
    >
      <div className="it-metrics">
        {[
          [d.failed, "Failed segmentation", "bad"],
          [d.queued, "Studies in queue", ""],
          [d.errors.includes("Accounts") ? null : missing, "Accounts missing a role", "warn"],
          [
            stamp(latest?.time),
            latest?.simulated ? "Last simulated backup" : "Last backup",
            latest?.simulated ? "" : "good",
          ],
        ].map(([n, label, tone]) => (
          <div className="it-box" key={label}>
            <div className={"it-value " + tone}>{n ?? "—"}</div>
            <p>{label}</p>
          </div>
        ))}
      </div>
      <div className="it-columns">
        <div>
          <section className="it-box">
            <h2>Failed jobs</h2>
            {d.jobs.slice(0, 3).map((j) => (
              <div key={j.key ?? j.id} className="it-row">
                <div>
                  <strong>{j.id}</strong>
                  <p>{j.reason}</p>
                </div>
                <span className="bad">{j.time}</span>
                <button onClick={() => go("Ops dashboard", j.key ?? j.id)}>Details</button>
              </div>
            ))}
            {!d.jobs.length && (
              <p>{d.failed === 0 ? "No failed jobs." : "Individual job details unavailable."}</p>
            )}
          </section>
          <section className="it-box">
            <h2>Accounts needing attention</h2>
            {d.accounts
              .filter(attention)
              .slice(0, 3)
              .map((a) => (
                <div key={a.id ?? a.email} className="it-row">
                  <div>
                    <strong>{a.name}</strong>
                    <p>{[a.department, a.title].filter(Boolean).join(" – ")}</p>
                  </div>
                  <span className={a.status === "Missing a role" ? "warn" : "bad"}>{a.status}</span>
                  <button onClick={() => go("Accounts", a.id)}>Details</button>
                </div>
              ))}
            {!d.accounts.some(attention) && (
              <p>
                {d.errors.includes("Accounts")
                  ? "Directory unavailable."
                  : "No accounts need attention."}
              </p>
            )}
          </section>
        </div>
        <div>
          <section className="it-box">
            <h2>Segmentation service</h2>
            <div className="it-row">
              <div>
                <strong>{d.stats?.service}</strong>
                <p>
                  Active model {active?.name ?? "—"} – {d.queued ?? "—"} jobs queued
                </p>
              </div>
              <button onClick={() => go("Ops dashboard")}>Open</button>
            </div>
          </section>
          <section className="it-box">
            <h2>Quarantine &amp; backups</h2>
            <div className="it-row">
              <div>
                <strong>
                  {d.errors.includes("Quarantine") ? "—" : d.held.length} studies quarantined
                </strong>
                <p>Reprocess after fixing the cause</p>
              </div>
              <button onClick={() => go("Quarantine & backups")}>Open</button>
            </div>
          </section>
        </div>
      </div>
    </Screen>
  );
}

export function Operations({ data: d, go, item }: Props) {
  const [job, setJob] = useState<Job | undefined>(d.jobs.find((j) => (j.key ?? j.id) === item));
  const list = useRef<HTMLDivElement>(null);
  return (
    <Screen
      label="System – All recorded tasks"
      title="Ops dashboard"
      description="Failures and resource load first, usage below."
      actions={
        <>
          <button onClick={() => go("My schedule")}>
            <Icon name="calendar" />
            My schedule
          </button>
        </>
      }
      side={
        job && (
          <Facts
            title={job.id}
            rows={[
              ["Reason", job.reason],
              ["Failed", job.time],
            ]}
          >
            {job.key && (
              <Action
                path={"/admin/jobs/" + job.key + "/retry"}
                label="Retry job"
                description={"Queue " + job.id + " with the active model?"}
              />
            )}{" "}
            <button onClick={() => setJob(undefined)}>Close</button>
          </Facts>
        )
      }
    >
      <div className="it-metrics">
        <Metric label="Studies in queue" value={d.queued} />
        <Metric label="Failed segmentation" value={d.failed} />
        <Metric label="Median queue wait" value={d.stats?.wait!=null&&d.stats.wait>=60?Math.round(d.stats.wait/60)+" min":seconds(d.stats?.wait)} />
        <Metric
          label="Suggestions edited"
          value={d.stats?.edited == null ? "—" : d.stats.edited + "%"}
        />
      </div>
      <div className="clinical-pair dashboard-row">
        <section>
          <h2>System load</h2>
          <LineChart
            samples={d.stats?.load ?? []}
            label="GPU memory and worker utilization over 24 hours"
            legend={["GPU memory", "Worker utilization"]}
          />
        </section>
        <section>
          <h2>Segmentation outcomes</h2>
          <Donut
            center={d.stats?.outcomeTotal}
            label="last 24 hours"
            segments={d.stats?.outcomes ?? []}
          />
        </section>
      </div>
      <div className="clinical-pair dashboard-row">
        <div className="it-fill" ref={list} tabIndex={-1}>
          <Grid
            fill
            title="Failed jobs"
            columns={["Study", "Reason", "Failed", "Action"]}
            rows={d.jobs.map((j) => [
              j.id,
              <span className="it-failure-reason">{j.reason}</span>,
              j.time,
              <button onClick={() => setJob(j)}>Details</button>,
            ])}
            empty={d.failed === 0 ? "No failed jobs." : "Individual job details unavailable."}
          />
        </div>
        <section>
          <h2>Service status</h2>
          <Facts
            rows={[
              ["Service", d.stats?.service],
              ["Active model", d.versions.find(enabled)?.name],
              ["Worker queue", d.queued],
              ["Median inference time", seconds(d.stats?.duration)],
            ]}
          />
          <h2>Resource and SLA alerts</h2>
          <Facts
            rows={[
              ["GPU memory", d.stats?.gpu == null ? "No GPU sample" : d.stats.gpu + "% used"],
              ["Median queue wait", seconds(d.stats?.wait)],
              ["PACS intake", d.stats?.pacs],
            ]}
          />
          <Facts
            title="Infrastructure"
            rows={[
              ...Object.entries(d.health ?? {}),
              ["Stored studies", d.studies],
              ["Storage", d.storage],
            ]}
          />
        </section>
      </div>{" "}
    </Screen>
  );
}
