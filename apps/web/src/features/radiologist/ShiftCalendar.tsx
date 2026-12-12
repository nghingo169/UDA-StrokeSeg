import { useEffect, useState } from "react";
import { fetchCurrentUser, listConsultation } from "../../services/workspaceApi";
import { ConsultationStatusLabel, type Consultationession } from "../../types/consultation.types";

type EventCategory = "consultation" | "critical";

type CalendarEvent = {
  id: string;
  category: EventCategory;
  badge: string;
  title: string;
  dateIso: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  caseId: string;
  people: { id: string; initials: string; name: string; role: string }[];
  meetingNote: string;
};

const START_HOUR = 7;
const END_HOUR = 21;
const ROW_HEIGHT = 56;

function cloneDate(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number) {
  const next = cloneDate(d);
  next.setDate(next.getDate() + n);
  return next;
}

function startOfWeek(d: Date) {
  const next = cloneDate(d);
  const day = next.getDay();
  const delta = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + delta);
  return next;
}

function toIso(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatWeekRange(cursor: Date) {
  const s = startOfWeek(cursor);
  const e = addDays(s, 6);
  if (s.getMonth() === e.getMonth()) {
    return `${s.getDate()}–${e.getDate()} ${s.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`;
  }
  const left = s.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const right = e.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${left} – ${right}`;
}

function minutesSinceStart(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return Math.max(0, ((h || START_HOUR) - START_HOUR) * 60 + (m || 0));
}

export function RadiologistScheduleView({
  onBack,
  onOpenConsultation,
}: {
  onBack: () => void;
  onOpenConsultation: (id: string) => void;
}) {
  const today = new Date();
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [account, setAccount] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);


  const [layers, setLayers] = useState<Record<EventCategory, boolean>>({
    consultation: true,
    critical: true,
  });

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i));
  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const fullMonthCells = Array.from({ length: 42 }, (_, i) => addDays(startOfWeek(monthStart), i));
  // Tự động hiển thị 5 hoặc 6 hàng tùy tháng để không cắt mất ngày cuối tháng
  const monthGrid =
    fullMonthCells[35].getMonth() === cursor.getMonth() ? fullMonthCells : fullMonthCells.slice(0, 35);
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

  const personalEvents = events.filter((event) => layers[event.category]);
  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchCurrentUser<{ id: string; display_name: string; employee_id: string }>(),
      listConsultation<Consultationession>(),
    ]).then(([user, sessions]) => {
      if (!active) return;
      setAccount([user.display_name, user.employee_id].filter(Boolean).join(" / "));
      const time = (value: Date) => value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      setEvents(sessions.flatMap((session): CalendarEvent[] => {
        if (!session.members.some((member) => member.user_id === user.id ||
            (user.employee_id && member.employee_id === user.employee_id))) return [];
        const start = session.started_at ?? session.scheduled_at;
        const end = session.ended_at ?? session.scheduled_end_at;
        if (!start || !end) return [];
        const from = new Date(start);
        const until = new Date(end);
        if (Number.isNaN(from.getTime()) || Number.isNaN(until.getTime()) || until <= from) return [];
        return [{
          id: session.id,
          category: session.study_priority === "Critical" ? "critical" : "consultation",
          badge: ConsultationStatusLabel(session.status),
          title: "Consultation " + session.study_id,
          dateIso: toIso(from),
          startTime: time(from),
          endTime: time(until),
          caseId: session.study_id,
          people: session.members.map((member) => ({
            id: member.user_id, initials: member.initials, name: member.display_name, role: member.role_in_session,
          })),
          meetingNote: session.trigger_reason,
        }];
      }));
    }).catch(() => {
      if (active) setScheduleError("Could not load the consultation calendar.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const toggleLayer = (key: EventCategory) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className={`gcal-schedule-shell${activeEvent ? " has-drawer" : ""}`}>
      {/* Header Bar */}
      <header className="gcal-topbar">
        <div className="gcal-topbar-left">
          <h1>My schedule</h1>
          <button
            type="button"
            className="gcal-pill-btn"
            onClick={() => {
              setCursor(new Date());
              setSelectedDate(new Date());
            }}
          >
            Today
          </button>
          <div className="gcal-nav-arrows">
            <button
              type="button"
              className="gcal-circle-btn"
              onClick={() =>
                setCursor((c) =>
                  viewMode === "week" ? addDays(c, -7) : new Date(c.getFullYear(), c.getMonth() - 1, 1),
                )
              }
              aria-label={`Previous ${viewMode}`}
            >
              ‹
            </button>
            <button
              type="button"
              className="gcal-circle-btn"
              onClick={() =>
                setCursor((c) =>
                  viewMode === "week" ? addDays(c, 7) : new Date(c.getFullYear(), c.getMonth() + 1, 1),
                )
              }
              aria-label={`Next ${viewMode}`}
            >
              ›
            </button>
          </div>
          <span className="gcal-range-title data-figure">
            {viewMode === "week"
              ? formatWeekRange(cursor)
              : cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </span>
        </div>

        <div className="gcal-topbar-right">
          {account && <span className="gcal-user-badge">{account}</span>}

          <div className="gcal-segmented" role="group" aria-label="Calendar view">
            <button
              type="button"
              aria-pressed={viewMode === "week"}
              className={viewMode === "week" ? "active" : ""}
              onClick={() => setViewMode("week")}
            >
              Week
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "month"}
              className={viewMode === "month" ? "active" : ""}
              onClick={() => setViewMode("month")}
            >
              Month
            </button>
          </div>
        </div>
      </header>

      {loading && <p role="status">Loading consultations…</p>}
      {scheduleError && <p role="alert">{scheduleError}</p>}

      <div className="gcal-workspace">
        {/* Left Sidebar */}
        <aside className="gcal-left-col">
          <section className="gcal-panel mini-cal-box">
            <div className="mini-cal-header">
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
                aria-label="Previous month"
              >
                ‹
              </button>
              <strong>{cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
                aria-label="Next month"
              >
                ›
              </button>
            </div>
            <div className="mini-cal-matrix">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <span key={i} className="mini-dow">
                  {d}
                </span>
              ))}
              {monthGrid.map((d) => {
                const isToday = sameDay(d, today);
                const isSel = sameDay(d, selectedDate);
                const isOut = d.getMonth() !== cursor.getMonth();
                return (
                  <button
                    key={toIso(d)}
                    type="button"
                    aria-pressed={isSel}
                    aria-label={d.toLocaleDateString("en-GB", { dateStyle: "full" })}
                    className={`mini-day data-figure${isToday ? " is-today" : ""}${isSel ? " is-selected" : ""}${isOut ? " is-out" : ""}`}
                    onClick={() => {
                      setSelectedDate(cloneDate(d));
                      setCursor(cloneDate(d));
                    }}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="gcal-panel calendars-box">
            <h2>Calendar filters</h2>
            <ul className="cal-filter-list">
              <li>
                <button
                  type="button"
                  aria-pressed={layers.consultation}
                  className={layers.consultation ? "on" : ""}
                  onClick={() => toggleLayer("consultation")}
                >
                  <i className="swatch consultation" />
                  <span>My consultations</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  aria-pressed={layers.critical}
                  className={layers.critical ? "on" : ""}
                  onClick={() => toggleLayer("critical")}
                >
                  <i className="swatch critical" />
                  <span>Critical consultations</span>
                </button>
              </li>
            </ul>
          </section>
        </aside>

        {/* Center Calendar Grid */}
        <section className="gcal-panel gcal-main-grid" aria-label={`${viewMode === "week" ? "Weekly" : "Monthly"} consultation calendar`}>
          {viewMode === "week" ? (
            <>
              <div className="gcal-week-head">
                <div className="gcal-gutter">Local time</div>
                {weekDays.map((d) => {
                  const isToday = sameDay(d, today);
                  return (
                    <button
                      key={toIso(d)}
                      type="button"
                      aria-pressed={sameDay(d, selectedDate)}
                      aria-label={d.toLocaleDateString("en-GB", { dateStyle: "full" })}
                      className={`gcal-day-head${isToday ? " is-today" : ""}`}
                      onClick={() => setSelectedDate(cloneDate(d))}
                    >
                      <span>{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                      <strong className="data-figure">{d.getDate()}</strong>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Hourly Grid */}
              <div className="gcal-hours-viewport">
                <div className="gcal-hours-canvas" style={{ height: `${hours.length * ROW_HEIGHT}px` }}>
                  {hours.map((h) => (
                    <div key={h} className="gcal-hour-line" style={{ height: `${ROW_HEIGHT}px` }}>
                      <span className="gcal-hour-label data-figure">{String(h).padStart(2, "0")}:00</span>
                      {weekDays.map((d) => (
                        <div key={`${toIso(d)}-${h}`} className="gcal-hour-slot" />
                      ))}
                    </div>
                  ))}

                  <div className="gcal-events-overlay">
                    {weekDays.map((d, idx) => {
                      const iso = toIso(d);
                      const dayEvents = personalEvents.filter((ev) => ev.dateIso === iso);
                      return (
                        <div key={iso} className="gcal-day-col-events" style={{ gridColumn: idx + 2 }}>
                          {dayEvents.map((ev) => {
                            const startMin = minutesSinceStart(ev.startTime);
                            const endMin = minutesSinceStart(ev.endTime);
                            const topPx = (startMin / 60) * ROW_HEIGHT + 2;
                            const heightPx = Math.max(42, ((endMin - startMin) / 60) * ROW_HEIGHT - 4);
                            const isSelected = activeEvent?.id === ev.id;

                            return (
                              <button
                                key={ev.id}
                                type="button"
                                aria-pressed={isSelected}
                                aria-label={`${ev.title}, ${ev.startTime}–${ev.endTime}`}
                                className={`gcal-event-pill cat-${ev.category}${isSelected ? " is-selected" : ""}`}
                                style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                                onClick={() => setActiveEvent(isSelected ? null : ev)}
                              >
                                <span className="data-figure">{ev.startTime}</span>
                                <strong className="data-figure">{ev.caseId}</strong>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Monthly Grid View (Syncs with Week & Detail Drawer) */
            <div className="gcal-month-view">
              <div className="gcal-month-head">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="gcal-month-body">
                {monthGrid.map((d) => {
                  const iso = toIso(d);
                  const dayEvents = personalEvents.filter((ev) => ev.dateIso === iso);
                  const isToday = sameDay(d, today);
                  const isSel = sameDay(d, selectedDate);
                  const isOut = d.getMonth() !== cursor.getMonth();

                  return (
                    <div
                      key={iso}
                      className={`gcal-month-cell${isOut ? " is-out" : ""}${isSel ? " is-selected" : ""}`}
                    >
                      <button type="button" onClick={() => setSelectedDate(cloneDate(d))}
                        aria-pressed={isSel}
                        aria-label={d.toLocaleDateString("en-GB", { dateStyle: "full" })}
                        className={`month-date-num data-figure${isToday ? " is-today" : ""}`}>
                        {d.getDate()}
                      </button>
                      <div className="month-cell-events">
                        {dayEvents.map((ev) => {
                          const isSelected = activeEvent?.id === ev.id;
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              aria-pressed={isSelected}
                              aria-label={`${ev.title}, ${ev.startTime}–${ev.endTime}`}
                              className={`month-event-chip cat-${ev.category}${isSelected ? " is-selected" : ""}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(cloneDate(d));
                                setActiveEvent(isSelected ? null : ev);
                              }}
                            >
                              <span className="data-figure">{ev.startTime} {ev.caseId}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right Slide-in Detail Drawer (Opens only on click) */}
        {activeEvent && (
          <aside className="gcal-panel gcal-detail-drawer" aria-label="Event details">
            <div className="drawer-top-row">
              <span className={`drawer-category-pill cat-${activeEvent.category}`}>
                {activeEvent.badge}
              </span>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setActiveEvent(null)}
                aria-label="Close event details"
              >
                ✕
              </button>
            </div>

            <h2 className="drawer-event-title">{activeEvent.title}</h2>

            <dl className="drawer-meta-table">
              <div className="drawer-meta-row">
                <dt>DATE</dt>
                <dd>
                  {parseIso(activeEvent.dateIso).toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </dd>
              </div>

              <div className="drawer-meta-row">
                <dt>TIME</dt>
                <dd className="data-figure">
                  {activeEvent.startTime} – {activeEvent.endTime}
                </dd>
              </div>

              <div className="drawer-meta-row">
                <dt>CASE</dt>
                <dd>
                  <span className="data-figure">{activeEvent.caseId}</span> · anonymized ID
                </dd>
              </div>

              <div className="drawer-meta-row">
                <dt>PEOPLE</dt>
                <dd className="drawer-people-avatars">
                  {activeEvent.people.map((p) => (
                    <span key={p.id} className="person-avatar-chip" title={`${p.name} (${p.role})`}>
                      {p.initials}
                    </span>
                  ))}
                </dd>
              </div>

              <div className="drawer-meta-row">
                <dt>MEETING</dt>
                <dd>{activeEvent.meetingNote}</dd>
              </div>
            </dl>

            <div className="drawer-bottom-area">
              <button
                type="button"
                className="drawer-btn-primary"
                onClick={() => onOpenConsultation(activeEvent.id)}
              >
                Open consultation
              </button>

              <button type="button" className="drawer-btn-secondary" onClick={onBack}>
                Back to worklist
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
