import { useEffect, useState } from "react";
import { request, listModels } from "../../services/workspaceApi";
type Model = {
  version_id: string;
  name: string;
  version: string;
  architecture: string;
  deployment_status: string;
  ready: boolean;
  approved: boolean;
  hyperparameters: { checkpoint_sha256: string; dice?: number };
};
export function ModelReview() {
  const [models, setModels] = useState<Model[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    listModels<Model>()
      .then((rows) => {
        if (active)
          setModels(
            rows.filter((m) => m.ready && !["ACTIVE", "DEPLOYED"].includes(m.deployment_status)),
          );
      })
      .catch(() => {
        if (active) setStatus("Unable to load model approvals.");
      });
    return () => {
      active = false;
    };
  }, [revision]);
  async function decide(m: Model, approve: boolean, note: string) {
    setBusy(true);
    try {
      await request("/governance/clinical-gate", {
        method: "POST",
        body: JSON.stringify({ version: m.version_id, approve, note }),
      });
      setStatus("Decision recorded for " + m.version);
      refresh((v) => v + 1);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Unable to record decision.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel account-panel">
      <h2>Clinical model approval</h2>
      <button
        className="secondary-button"
        onClick={() => {
          setStatus("");
          refresh((v) => v + 1);
        }}
      >
        Refresh models
      </button>
      <p role="status">
        {status || (!models.length ? "No inactive versions with a passed technical check." : "")}
      </p>
      {models.map((m) => (
        <form
          key={m.version_id}
          onSubmit={(e) => {
            e.preventDefault();
            void decide(m, !m.approved, String(new FormData(e.currentTarget).get("note")));
          }}
        >
          <h3>
            {m.name} · {m.version}
          </h3>
          <p>
            {m.architecture} · Validation Dice {m.hyperparameters.dice ?? "—"}
          </p>
          <p style={{ overflowWrap: "anywhere" }}>SHA-256 {m.hyperparameters.checkpoint_sha256}</p>
          <label>
            Clinical review rationale <input name="note" required maxLength={400} />
          </label>
          <button className="secondary-button" disabled={busy}>
            {m.approved ? "Revoke approval" : "Approve for deployment"}
          </button>
        </form>
      ))}
    </section>
  );
}
