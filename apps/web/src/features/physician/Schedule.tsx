import { WeekGrid } from "../shared/WeekGrid";
import { useState } from "react";
import { start, clock, chair, member, closed, stamp, type Desk } from "./model";
import { SessionActions, Badge } from "./Consultations";
function offset(date: Date, n: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
export function Schedule({ desk }: { desk: Desk }) {
  const [week, set] = useState(0),
    [id, select] = useState("");
  const now = new Date(),
    monday = offset(now, 7 * week - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const events = desk.sessions
    .filter((s) => !s.invitation_status && member(s, desk.profile) && s.status !== "CANCELLED")
    .map((s) => ({ s, d: new Date(start(s)) }))
    .filter(({ d }) => d >= monday && d < offset(monday, 7))
    .sort((a, b) => +a.d - +b.d);
  const s = (events.find((x) => x.s.id === id) || events.find((x) => !closed(x.s)) || events[0])?.s;

  return (
    <div className="ph-layout ph-schedule">
      <div className="ph-body">
        <header data-ui-region="header">
          <div>
            <small>
              Week of{" "}
              {monday.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </small>
            <h1>My schedule</h1>
            <p>Upcoming consultations you are part of.</p>
          </div>
          <div className="ph-actions" data-ui-region="toolbar" role="group" aria-label="Week navigation">
            <button onClick={() => set(0)}>Today</button>
            <button onClick={() => set(week - 1)}>Previous week</button>
            <button onClick={() => set(week + 1)}>Next week</button>
          </div>
        </header>
        <WeekGrid
          layout="timetable"
          monday={monday}
          events={events.map(({ s: event, d }) => ({
            id: event.id,
            start: d,
            end: event.scheduled_end_at ? new Date(event.scheduled_end_at) : undefined,
            label: event.id,
            detail: clock(start(event)) + " " + (event.status === "LIVE" ? "Live" : ""),
            selected: event === s,
            select: () => select(event.id),
          }))}
        />
      </div>
      <aside className="ph-side" data-ui-region="detail">
        <small>Selected</small>
        {s ? (
          <>
            <h2>{s.id}</h2>
            <Badge desk={desk} s={s} />
            <section>
              <div className="ph-row">
                When
                <span>
                  {stamp(start(s))}
                  {s.scheduled_end_at && "–" + clock(s.scheduled_end_at)}
                </span>
              </div>
              <div className="ph-row">
                Chair<span>{chair(s)}</span>
              </div>
              <div className="ph-row">
                Your role
                <span>
                  {s.secretary_id && s.secretary_id === desk.profile?.id
                    ? "Secretary"
                    : member(s, desk.profile)?.role_in_session}
                </span>
              </div>
            </section>
            <SessionActions desk={desk} s={s} />
          </>
        ) : (
          <p>No consultations scheduled this week.</p>
        )}
        <section className="ph-upcoming">
          <h3>Upcoming</h3>
          {!desk.upcoming.length && <p>No upcoming consultations.</p>}
          {desk.upcoming.map((x) => (
            <div className="ph-appointment" key={x.id}>
              <button
                type="button"
                aria-describedby={x.trigger_reason ? `ph-reason-${x.id}` : undefined}
                onClick={() => desk.consult(x)}
              >
                {stamp(start(x))} · {x.id}
              </button>
              {x.trigger_reason && <small id={`ph-reason-${x.id}`}>{x.trigger_reason}</small>}
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}
