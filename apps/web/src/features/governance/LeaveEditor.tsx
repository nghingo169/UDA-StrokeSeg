import { useRef, useEffect, useState } from "react";
import type { Department, Leave } from "./department";
import { recordLeave, changeLeave } from "./governanceApi";

export function LeaveEditor({
  data,
  reload,
  notify,
  close,
  item,
}: { close: () => void; item?: Leave } & Pick<Department, "data" | "notify" | "reload">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, fail] = useState(""),
    [pending, wait] = useState(false),
    [from, start] = useState(item?.from || "");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="hd-leave"
      onCancel={(e) => {
        if (pending) e.preventDefault();
        else close();
      }}
      aria-labelledby="leave-title"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const dates = { from, to: String(values.get("to")), kind: String(values.get("kind")) };
          wait(true);
          fail("");
          try {
            if (item) await changeLeave(item, { dates });
            else await recordLeave(String(values.get("doctor")), dates);
            notify(item ? "Leave updated" : "Leave request recorded");
            close();
            reload();
          } catch (error) {
            fail(error instanceof Error ? error.message : "Could not save leave.");
            wait(false);
          }
        }}
      >
        <h2 id="leave-title">{item ? "Edit leave" : "New leave request"}</h2>
        <label>
          Doctor
          <select name="doctor" required defaultValue={item?.staffId || ""} disabled={!!item}>
            <option value="">Choose a doctor</option>
            {data.roster.map((d) => (
              <option key={d.staffId} value={d.staffId}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Leave type
          <select name="kind" defaultValue={item?.kind}>
            {["Annual leave", "Sick leave", "Conference", "Other"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Leave from
          <input type="date" required value={from} onChange={(e) => start(e.target.value)} />
        </label>
        <label>
          Leave to
          <input type="date" required name="to" min={from} defaultValue={item?.to} />
        </label>
        {item?.status === "Approved" && <p>Saving changes updates approved coverage immediately.</p>}
        {error && <p role="alert">{error}</p>}
        <div className="hd-actions">
          <button type="button" disabled={pending} onClick={close}>
            Cancel
          </button>
          <button className="rad-primary" disabled={pending}>
            {pending ? "Saving…" : "Save leave"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
