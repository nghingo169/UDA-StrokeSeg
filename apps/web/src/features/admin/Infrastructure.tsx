import { useState } from "react";
import { useStudies, inferencePending } from "../../hooks/useStudies";
import { Action } from "./Actions";
import { backupStatus, stamp, enabled, type Props } from "./data";
import { Badge, Facts, Grid, Icon, Metric, Screen } from "./ui";

export function StudyInference({ active }: { active?: Props["data"]["versions"][number] }) {
  const { studies, loading, error, reload } = useStudies(false, true, true);
  const [selected, select] = useState("");
  const study = studies.find((s) => s.id === selected);
  const pending = inferencePending(study?.inference_status);
  const comparison = study?.inference_comparison;
  const signed = !!study?.signed || study?.report_version != null;
  return <section className="it-box" aria-label="Study inference">
    <h2>Study inference</h2>
    <div className="it-actions">
      <select aria-label="Study for inference" value={selected} disabled={loading || !studies.length}
        style={{ maxWidth: "100%" }} onChange={(event) => select(event.target.value)}>
        <option value="">{loading ? "Loading studies…" : studies.length ? "Select study ID" : "No studies"}</option>
        {studies.map((s) => <option value={s.id} key={s.id}>{s.id} · {s.inference_status ?? s.case_state ?? "No task"}</option>)}
      </select>
      <Action label="Queue inference" primary disabled={!active?.id || !study || pending || signed || study.mask_type === "HUMAN_REVISION"}
        path={"/studies/" + encodeURIComponent(selected) + "/inference"}
        description={"Run " + active?.name + " on " + selected + " using DWI, ADC and FLAIR?"}
        body={() => ({ model_version_id: active?.id })} onSuccess={reload} />
      <button type="button" onClick={reload} disabled={loading}>Refresh studies</button>
    </div>
    {error ? <p role="alert">{error}</p> : <p role="status">
      {active ? "Enabled model · " + active.name : "Enable a model to queue inference."}
      {study && <> · {study.inference_status ?? "No inference recorded"} {study.inference_mode}
        {study.inference_checkpoint && <span title={study.inference_checkpoint}> · SHA-256 {study.inference_checkpoint.slice(0, 12)}…</span>}
        {pending && " · Refreshing every 5 seconds"}
        {signed && " · Signed report"}
        {comparison && " · Comparison only · " + comparison.volume_ml.toFixed(2) + " mL · " + comparison.clusters + " clusters"}
      </>}
    </p>}
  </section>;
}

export function Models({ data: d }: Props) {
  const [index, select] = useState(0);
  const m = d.versions[index];

  const active = d.versions.find(enabled);
  const inactive = d.versions.filter((m) => /^(inactive|imported)$/i.test(m.status));
  return (
    <Screen
      label="Model versions"
      title="Model versions"
      description="Run a readiness check before enabling a version."
      actions={
        <Action
          primary
          label="Import version"
          path="/admin/models"
          description="Register a checkpoint already staged on the server. Required inputs are DWI, ADC and FLAIR."
          fields={[
            { key: "name", label: "Model name" },
            { key: "version", label: "Version tag" },
            { key: "architecture", label: "Architecture" },
            { key: "filename", label: "Checkpoint filename" },
            { key: "sha256", label: "Expected SHA-256" },
            {
              key: "dice",
              label: "Validation Dice (optional)",
              type: "number",
              min: 0,
              max: 1,
              step: 0.00001,
              optional: true,
            },
          ]}
          body={(v) => ({ ...v, dice: v.dice ? Number(v.dice) : null })}
        >
          <Icon name="layers" />
          Import version
        </Action>
      }
      side={
        <>
          <small>Version details</small>
          {m && (
            <>
              <h2>{m.name}</h2>
              <Facts
                rows={[
                  ["Architecture", m.architecture],
                  ["Inputs", m.inputs?.join(", ")],
                  ["Source version", m.source],
                  ["Adaptation", m.method],
                  ["Baseline Dice", m.baseline],
                  ["Adapted Dice", m.adapted],
                ]}
              />
              <Facts
                title="Lifecycle"
                rows={[
                  ["Checkpoint SHA-256", m.checksum],
                  ["Version ID", m.id],
                  ["Readiness check", m.ready ? "Passed" : "Not run"],
                ]}
              />
              <div className="it-actions">
                {!enabled(m) && (
                  <Action
                    label="Run readiness check"
                    path="/model-registry/technical-gate"
                    body={() => ({ version: m.id })}
                    description={
                      "Recheck " +
                      m.name +
                      " against the staged file and required inputs."
                    }
                  />
                )}
                <Action
                  primary
                  disabled={!enabled(m) && !m.ready}
                  path={"/admin/models/" + m.id}
                  label={enabled(m) ? "Disable" : "Enable"}
                  fields={enabled(m) ? [{ key: "reason", label: "Reason" }] : []}
                  description={
                    enabled(m)
                      ? "Disable " + m.name + "?"
                      : "Enable " + m.name + " and deactivate the previous version?"
                  }
                  body={(v) => ({
                    action: enabled(m) ? "disable" : "enable",
                    reason: v.reason ?? "",
                  })}
                />
              </div>
              <p>
                {
                  "Enable requires a passed readiness check. Disabling requires a reason."
                }
              </p>
            </>
          )}
        </>
      }
    >
      <div className="it-metrics">
        <Metric label="Enabled version" value={active?.name} />
        <Metric
          label="Inactive versions"
          value={inactive.length}
          note={inactive[0]?.name.split(" · ")[0]}
        />
        <Metric label="Registered versions" value={d.versions.length} />
      </div>

      <Grid
        columns={["Version", "Deployment", "Validation Dice", "Imported"]}
        rows={d.versions.map((v) => [
          v.name,
          <Badge>{v.status}</Badge>,
          v.dice ?? "—",
          v.date ?? "—",
        ])}
        selected={index}
        onSelect={select}
      />
    </Screen>
  );
}

export function Quarantine({ data: d }: Props) {
  const [selected, setSelected] = useState("");
  const backup = d.backups?.find((b) => b.id === selected) ?? d.backups?.[0];

  return (
    <Screen
      label="Infrastructure"
      title="Quarantine & backups"
      description="Studies held back from review, and the state of your backups."
      actions={
        <Action
          primary
          label="Back up now"
          path="/admin/backups"
          description="Archive the application database schema and its records. External image files are stored separately."
        />
      }
      side={
        <>
          <h2>Backups</h2>
          <section className="it-box">
            <p>Last backup</p>
            <div className="it-value">{stamp(d.backups?.[0]?.time)}</div>
            <Badge>{backupStatus(d.backups?.[0])}</Badge>
          </section>
          <Facts
            rows={[
              ["Schedule", "On demand"],
              ["Retention", "No automatic deletion"],
              ["Last integrity check", stamp(backup?.verified ?? undefined)],
            ]}
          />
          <Facts
            title="History"
            rows={
              d.backups?.length
                ? d.backups.map((b) => [
                    <button aria-pressed={backup?.id === b.id} onClick={() => setSelected(b.id)}>
                      {stamp(b.time)}
                    </button>,
                    <Badge>{backupStatus(b)}</Badge>,
                  ])
                : [["No backups yet."]]
            }
          />
          <div className="it-actions">
            <Action
              label="Verify integrity"
              disabled={!backup || backup.simulated}
              path={"/admin/backups/" + backup?.id + "/verify"}
              description={"Verify " + stamp(backup?.time) + " against its stored checksum?"}
            />
            <Action
              label="Request recovery"
              disabled={!backup?.verified || backup.simulated}
              path={"/admin/backups/" + backup?.id + "/request-recovery"}
              description={
                "Request recovery of " +
                stamp(backup?.time) +
                " on the recovery host? This records a request for an operator."
              }
            />
          </div>
          <p>Verify an archive before requesting recovery. Operators restore it over SSH.</p>
        </>
      }
    >
      <Grid
        fill
        title="Quarantined studies"
        columns={["Study", "Reason", "Quarantined", "Action"]}
        rows={d.held.map((q) => [
          q.id,
          q.reason,
          new Date(q.time).toLocaleString(),
          q.status === "QUEUED" || q.status === "RUNNING" ? (
            <Badge>{q.status}</Badge>
          ) : (
            <Action
              path={"/admin/quarantine/" + q.key + "/reprocess"}
              label="Reprocess"
              description={"Recheck " + q.id + " and queue inference if its inputs pass?"}
            />
          ),
        ])}
      >
        <p>Reprocessing checks stored inputs. The study stays held until inference succeeds.</p>
      </Grid>
      <Facts
        title="PACS & sites"
        rows={[
          ["PACS intake", <Badge>{d.stats?.pacs ?? "—"}</Badge>],
          ["Manual handoff", "Study intake"],
        ]}
      />
    </Screen>
  );
}
