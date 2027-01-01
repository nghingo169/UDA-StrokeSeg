import { useState } from "react";
import { activatePolicy, validatePolicy, type Projection } from "./governanceApi";
import type { Department } from "./department";
import { Heading, Load, Facts, Badge } from "./Parts";
const methods = [
  ["By specialty", "Neuroradiology first, then least workload."],
  ["Least workload", "Next study goes to the lightest queue."],
  ["Round robin", "Equal turns across available radiologists."],
];
export function Policy({ data, notify, reload }: Pick<Department, "data" | "notify" | "reload">) {
  const active = data.policy;
  const [method, choose] = useState(active?.method || methods[0][0]);
  const [minutes, setMinutes] = useState(String(active?.minutes ?? 45));
  const [routine, toggle] = useState(active?.routine ?? false);
  const [checked, validate] = useState<Projection>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const doctors = data.roster.filter((d) => d.role === "Radiologist");
  const valid = /^[0-9]+$/.test(minutes) && Number.isSafeInteger(+minutes) && +minutes > 0 && +minutes < data.criticalLimit;
  const draft = { method, minutes: +minutes, routine, revision: active?.revision ?? 0 };
  const clear = () => {
    validate(undefined);
    fail("");
  };
  const submit = async (activate: boolean) => {
    if (
      activate &&
      !window.confirm("Activate " + method + " for new studies with a " + minutes + " minute threshold?")
    )
      return;
    wait(true);
    fail("");
    try {
      if (activate) {
        await activatePolicy(draft);
        notify("Assignment policy activated");
        reload();
      } else validate(await validatePolicy(draft));
    } catch (err) {
      fail(err instanceof Error ? err.message : "Policy update failed.");
      validate(undefined);
    } finally {
      wait(false);
    }
  };
  return (
    <>
      <div className="hd-center">
        <Heading
          tag="Assignment policy"
          title="Assignment & escalation"
          description="Choose how new studies reach radiologists and when late cases escalate."
        />
        <div className="hd-pair">
          <section className="rad-card">
            <h2>Assignment method</h2>
            {methods.map(([label, detail]) => (
              <div className="hd-method" key={label}>
                <button
                  aria-describedby={`method-${label.replace(/ /g, "-")}`}
                  className="hd-choice"
                  disabled={busy}
                  aria-pressed={method === label}
                  onClick={() => {
                    choose(label);
                    clear();
                  }}
                >
                  <strong>{label}</strong>
                  {method === label && <Badge value="Selected" />}
                </button>
                <small id={`method-${label.replace(/ /g, "-")}`}>{detail}</small>
              </div>
            ))}
          </section>
          <section className="rad-card">
            <h2>Escalation threshold</h2>
            <p>Notify the head of department when a critical case is unread for longer than</p>
            <label className="workspace-field">
              <input
                aria-label="Escalation threshold"
                type="text"
                inputMode="numeric"
                pattern="[0-9]+"
                aria-invalid={!valid}
                aria-describedby="threshold-range"
                disabled={busy}
                value={minutes}
                onChange={(e) => {
                  setMinutes(e.target.value);
                  clear();
                }}
              />
            </label>{" "}minutes
            <small id="threshold-range">Enter a whole number from 1 to {data.criticalLimit - 1}.</small>
            <div className="hd-method">
              <p id="routine-label">Also escalate overdue routine cases</p>
              <button
                aria-labelledby="routine-label"
                className="hd-choice"
                disabled={busy}
                aria-pressed={routine}
                onClick={() => {
                  toggle(!routine);
                  clear();
                }}
              >
                Routine escalation
                <Badge value={routine ? "On" : "Off"} />
              </button>
            </div>
          </section>
        </div>
        <section className="rad-card hd-projection">
          <h2>Expected effect on workload</h2>
          <p>
            {checked
              ? "Current open cases plus " + checked.arrivals + " arrivals, based on the last 7 days."
              : "Validate to project the next week using the last 7 days of intake."}
          </p>
          {doctors.map((d) => (
            <Load
              key={d.staffId}
              name={d.name}
              count={d.openCases}
              max={
                Math.max(1, ...doctors.map((d) => d.openCases), ...Object.values(checked?.projection || {})) *
                1.25
              }
              after={checked?.projection[d.staffId]}
            />
          ))}
          <p>Available readers are active radiologists without approved leave. No shift feed is connected.</p>
        </section>
      </div>
      <aside className="hd-rail">
        <h2>Validation</h2>
        <section className="rad-card">
          <Facts
            items={{
              "Available radiologists": (
                <Badge
                  value={checked ? Object.keys(checked.projection).length + " covered" : "Not validated"}
                />
              ),
              ["Threshold below " + data.criticalLimit + " minutes"]: (
                <Badge value={valid ? "Passed" : "Invalid"} />
              ),
            }}
          />
        </section>
        <section className="rad-card">
          <h2>Active policy</h2>
          <p>
            {active
              ? active.method + " · escalate after " + active.minutes + " minutes."
              : "No policy activated."}
          </p>
          {active && <p>Routine escalation {active.routine ? "on" : "off"}.</p>}
          <p>Changes apply to new studies only.</p>
        </section>
        <div className="hd-actions">
          <button disabled={busy || !valid} onClick={() => submit(false)}>
            Validate
          </button>
          <button disabled={busy || !checked} className="rad-primary" onClick={() => submit(true)}>
            Activate policy
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {checked && <p role="status">Validation passed.</p>}
      </aside>
    </>
  );
}
