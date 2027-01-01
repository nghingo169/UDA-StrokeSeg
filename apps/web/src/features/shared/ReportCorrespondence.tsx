import { useState, useEffect } from "react";
import { request } from "@/services/workspaceApi";
import "./report-correspondence.css";

type Message = {
  message_id: string;
  physician_id: string;
  author: string;
  kind: "private" | "feedback" | "reply";
  body: string;
  created_at: string;
};
type Props = {
  studyId: string;
  version?: number | string | null;
  signer?: boolean;
  onDirty?: (dirty: boolean) => void;
};

export function ReportCorrespondence(props: Props) {
  return <Thread key={props.studyId + ":" + props.version} {...props} />;
}

function Thread({ studyId, version, signer = false, onDirty }: Props) {
  const path = "/reports/" + encodeURIComponent(studyId) + "/versions/" + version + "/messages";
  const [rows, setRows] = useState<Message[]>([]);
  const [draft, edit] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [revision, reload] = useState(0);
  const [ready, setReady] = useState(false);
  const dirty = Object.values(draft).some(Boolean);
  useEffect(() => {
    onDirty?.(dirty);
    return () => onDirty?.(false);
  }, [dirty, onDirty]);
  useEffect(() => {
    if (!version) return;
    let active = true;
    request<Message[]>(path)
      .then((data) => {
        if (active) {
          setRows(data);
          setReady(true);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setReady(false);
        }
      });
    return () => {
      active = false;
    };
  }, [path, version, revision]);
  async function send(key: string, kind: Message["kind"]) {
    setBusy(key);
    setError("");
    try {
      const result = await request<Message>(path, {
        method: "POST",
        body: JSON.stringify({
          kind,
          body: draft[key].trim(),
          physician_id: signer ? key : undefined,
        }),
      });
      setRows((old) => [...old, result]);
      edit((old) => ({ ...old, [key]: "" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send message.");
    } finally {
      setBusy("");
    }
  }
  function composer(
    key: string,
    kind: Message["kind"],
    label: string,
    placeholder: string,
    action: string,
  ) {
    return (
      <section className="report-thread">
        <h3>{label}</h3>
        <textarea
          aria-label={label}
          value={draft[key] || ""}
          maxLength={4000}
          disabled={!ready || !!busy}
          placeholder={placeholder}
          onChange={(e) => edit({ ...draft, [key]: e.target.value })}
        />
        <button disabled={!ready || !!busy || !draft[key]?.trim()} onClick={() => send(key, kind)}>
          {busy === key ? "Sending…" : action}
        </button>
      </section>
    );
  }
  if (!version) return <p>Correspondence requires a signed report version.</p>;
  return (
    <>
      {!signer &&
        composer(
          "private",
          "private",
          "Private comment",
          "Visible to the report author only",
          "Send private comment",
        )}
      {!signer &&
        composer(
          "feedback",
          "feedback",
          "Feedback to the radiologist",
          "Write feedback on this result",
          "Send feedback",
        )}
      <section className="report-thread">
        <h3>{signer ? "Physician correspondence" : "Correspondence"}</h3>
        {error ? (
          <p role="alert">{error}</p>
        ) : !ready ? (
          <p>Loading messages…</p>
        ) : !rows.length ? (
          <p>No messages yet.</p>
        ) : null}
        {Array.from(new Set(rows.map((r) => r.physician_id))).map((id) => {
          const messages = rows.filter((r) => r.physician_id === id);
          return (
            <div key={id}>
              {messages.map((m) => (
                <article key={m.message_id}>
                  <strong>{m.author}</strong>
                  <small>
                    {m.kind === "private"
                      ? "Private comment"
                      : m.kind === "reply"
                        ? "Reply"
                        : "Feedback"}{" "}
                    · {new Date(m.created_at).toLocaleString()}
                  </small>
                  <p>{m.body}</p>
                </article>
              ))}
              {signer &&
                composer(
                  id,
                  "reply",
                  "Reply to " + messages[0].author,
                  "Visible only to this physician",
                  "Send reply",
                )}
            </div>
          );
        })}
        <button
          disabled={!!busy}
          onClick={() => {
            setReady(false);
            reload((n) => n + 1);
          }}
        >
          Refresh messages
        </button>
      </section>
    </>
  );
}
