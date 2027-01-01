import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "../shared/Dialog";
import { request } from "../../services/workspaceApi";
export const AdminRefresh = createContext<null | ((message: string) => void)>(null);
type Values = Record<string, string>;
type Field = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  value?: string;
  optional?: boolean;
  min?: number;
  max?: number;
  step?: number;
};
type Options = {
  label: string;
  path: string;
  description?: string;
  fields?: Field[];
  body?: (values: Values) => unknown;
  primary?: boolean;
  children?: ReactNode;
  disabled?: boolean;
  onSuccess?: () => void;
};
export function Action({
  label,
  path,
  description,
  fields = [],
  body,
  primary,
  children,
  disabled,
  onSuccess,
}: Options) {
  const refresh = useContext(AdminRefresh);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  async function submit(form: HTMLFormElement) {
    if (!refresh || busy) return;
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(form)) as Values;
      const result = await request<{ message?: string; status?: string }>(path, {
        method: "POST",
        body: JSON.stringify(body?.(values)),
      });
      setOpen(false);
      onSuccess?.();
      refresh(result.message ?? result.status ?? "Request accepted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={primary ? "it-primary" : ""}
        disabled={!refresh || disabled}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {children ?? label}
      </button>
      {open && createPortal(
        <Dialog title={label} busy={busy} close={() => setOpen(false)}>
          <form className="it-action-form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(e.currentTarget);
            }}
          >
            {description && <p>{description}</p>}
            {fields.map((f) => (
              <label key={f.key}>
                {f.label}
                {f.options ? (
                  <select name={f.key} defaultValue={f.value}>
                    {f.options.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea name={f.key} required={!f.optional} rows={7} />
                ) : (
                  <input
                    name={f.key}
                    required={!f.optional}
                    type={f.type ?? "text"}
                    autoComplete={f.type === "password" ? "new-password" : undefined}
                    minLength={f.type === "password" ? 12 : undefined}
                    defaultValue={f.value}
                    min={f.min}
                    max={f.max}
                    step={f.step}
                  />
                )}
              </label>
            ))}
            {error && (
              <p role="alert" className="bad">
                {error}
              </p>
            )}
            <div className="it-actions">
              <button type="button" disabled={busy} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className="it-primary" type="submit" disabled={busy}>
                {busy ? "Working…" : label}
              </button>
            </div>
          </form>
        </Dialog>,
        document.body,
      )}
    </>
  );
}
export function Sync({
  primary = false,
  configured = false,
}: {
  primary?: boolean;
  configured?: boolean;
}) {
  return (
    <Action
      label={primary ? "Sync from HRM" : "Sync now"}
      path="/auth/hrm/sync"
      primary={primary}
      description={
        configured
          ? "Leave blank to use the configured hospital export."
          : "Paste a JSON array exported by HRM. Include employee_id, username, full_name, email, department and job_title. New accounts have no role."
      }
      fields={[{ key: "employees", label: "HRM export", type: "textarea", optional: configured }]}
      body={(v) => (v.employees.trim() ? { employees: JSON.parse(v.employees) } : undefined)}
    />
  );
}
