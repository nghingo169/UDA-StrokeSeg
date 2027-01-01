import { useEffect, useState } from "react";
import { Icon, StationBar, displayCell } from "@/features/shared/WorkspacePrimitives";
import { listDirectoryUsers } from "@/services/workspaceApi";
import type { DirectoryUser } from "@/types/account.types";

export function LiveReviewerRosterView({
  service,
}: {
  service: { tone: string; label: string; detail: string };
}) {
  const [people, setPeople] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void listDirectoryUsers()
      .then((records) => {
        if (active) setPeople(records);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load the hospital directory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reviewers = people.filter((person) => /radiolog/i.test(displayCell(person.role, "")));
  const visible = reviewers.filter((person) =>
    [person.display_name, person.username, person.employee_id, person.department]
      .map((value) => displayCell(value, ""))
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <StationBar
        title="Reviewer directory"
        context="Active radiologist accounts from the connected hospital directory. Shift schedules and assignment eligibility are not exposed by this API."
        service={service}
      />
      <section className="panel subpage-panel">
        <div className="subpage-tools">
          <label className="search-field">
            <Icon name="search" size={17} />
            <input
              aria-label="Search reviewers"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or employee ID..."
            />
          </label>
          {!loading && !error && <span>{visible.length} radiologists</span>}
          <button
            type="button"
            className="secondary-button"
            disabled={loading}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <Icon name="refresh" size={15} /> Refresh
          </button>
        </div>
        {loading ? (
          <div className="subpage-empty" role="status">Loading hospital directory…</div>
        ) : error ? (
          <div className="subpage-empty" role="alert">
            <strong>Could not load the hospital directory</strong>
            <span>{error}</span>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="subpage-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Reviewer</th>
                  <th scope="col">Employee ID</th>
                  <th scope="col">Department</th>
                  <th scope="col">Directory status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((person) => (
                  <tr key={displayCell(person.id, displayCell(person.username))}>
                    <td className="primary-cell">{displayCell(person.display_name, displayCell(person.username))}</td>
                    <td className="data-figure">{displayCell(person.employee_id)}</td>
                    <td>{displayCell(person.department)}</td>
                    <td>{person.is_active === true ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && (
              <div className="subpage-empty">
                <strong>{reviewers.length ? "No matching reviewers" : "No radiologists in the directory"}</strong>
                <span>{reviewers.length ? "Try another search." : "The API returned no active radiologist accounts."}</span>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
