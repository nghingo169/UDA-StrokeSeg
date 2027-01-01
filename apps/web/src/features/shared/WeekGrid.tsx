import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./week-grid.css";

export type WeekEvent = {
  id: string;
  start: Date;
  end?: Date;
  label: string;
  accessibleLabel?: string;
  detail: ReactNode;
  selected: boolean;
  select: (button: HTMLButtonElement) => void;
};
export function WeekGrid({
  monday,
  events,
  selectedDate,
  onDay,
  layout = "standard",
}: {
  monday: Date;
  events: WeekEvent[];
  selectedDate?: Date;
  onDay?: (date: Date) => void;
  layout?: "standard" | "timetable";
}) {
  const grid = useRef<HTMLDivElement>(null);
  const dates = useRef<HTMLDivElement>(null);
  const hours = useRef<HTMLDivElement>(null);
  const timetable = layout === "timetable";
  // Ignore scroll events caused by mirroring the main viewport, including
  // offsets clamped by native scrollbar gutters at the end of the week.
  const mirrored = useRef({ left: 0, top: 0 });
  const alignAxes = () => {
    const scroller = grid.current;
    if (!scroller) return;
    if (dates.current) {
      dates.current.scrollLeft = scroller.scrollLeft;
      mirrored.current.left = dates.current.scrollLeft;
    }
    if (hours.current) {
      hours.current.scrollTop = scroller.scrollTop;
      mirrored.current.top = hours.current.scrollTop;
    }
  };
  const days = Array.from(
    { length: 7 },
    (_, i) =>
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i),
  );
  const today = new Date();
  const slots = days.map((d) =>
    events
      .filter((e) => e.start.toDateString() === d.toDateString())
      .sort((a, b) => +a.start - +b.start),
  );
  const first = Math.min(8, ...slots.flat().map((e) => e.start.getHours()));
  const last = Math.min(
    24,
    Math.max(
      14,
      ...slots
        .flat()
        .map((e) =>
          Math.ceil(
            e.start.getHours() +
              e.start.getMinutes() / 60 +
              Math.max(1, ((e.end?.getTime() ?? 0) - +e.start) / 3600000),
          ),
        ),
    ),
  );

  // Reuse a lane only after its previous event has finished. A chain of
  // partial overlaps must keep the same column boundaries throughout.
  const hourHeight = timetable ? 56 : 80;
  const columns = slots.map((items) => {
    const ends: number[] = [];
    const entries = items.map((event) => {
      const top =
        (event.start.getHours() - first + event.start.getMinutes() / 60) * hourHeight;
      const height = Math.max(
        50,
        (event.end ? ((+event.end - +event.start) / 3600000) * hourHeight : hourHeight) - 4,
      );
      const available = ends.findIndex((end) => end <= top);
      const lane = available < 0 ? ends.length : available;
      ends[lane] = top + height;
      return { event, top, height, lane };
    });
    return { entries, lanes: Math.max(1, ends.length) };
  });
  // For concurrent consultations, keep the time and identifier readable
  // by listing each day's sessions in chronological order.
  const agenda = timetable && columns.some(({ lanes }) => lanes > 1);
  const selected = events.find((e) => e.selected)?.id;
  useLayoutEffect(() => {
    const container = grid.current;
    const active = container?.querySelector<HTMLElement>(
      ".week-entry[aria-pressed=true]",
    );
    if (container && active) {
      const bounds = container.getBoundingClientRect();
      const event = (active.closest(".week-slot") ?? active).getBoundingClientRect();
      const clock = container.querySelector(".week-date")?.getBoundingClientRect()
        ?? { width: 0, height: 0 };
      if (event.top < bounds.top + clock.height || event.bottom > bounds.bottom)
        container.scrollTop += event.top - bounds.top - clock.height;
      if (event.left < bounds.left + clock.width || event.right > bounds.right)
        container.scrollLeft += event.left - bounds.left - clock.width;
    }
    if (timetable) alignAxes();
  }, [selected, monday.toDateString(), timetable, agenda]);
  const compactDay = (i: number) =>
    timetable && !columns[i].entries.length && days[i].toDateString() !== today.toDateString();
  const headings = days.map((d, i) => {
    const heading = (
      <>
        {d.toLocaleDateString("en-GB", { weekday: "short" })}{" "}
        {d.getDate()}
        {d.toDateString() === today.toDateString() ? " · today" : ""}
      </>
    );
    const current = d.toDateString() === today.toDateString();
    const dateClass = compactDay(i) ? "week-date week-free" : "week-date";
    const content = timetable ? (
      <span>
        {d.toLocaleDateString("en-GB", { weekday: "short" })}{" "}
        {d.getDate()}{current && " · today"}
      </span>
    ) : heading;
    return onDay ? (
      <button
        key={i}
        className={dateClass}
        aria-current={current ? "date" : undefined}
        aria-pressed={selectedDate?.toDateString() === d.toDateString()}
        onClick={() => onDay(d)}
      >
        {content}
      </button>
    ) : (
      <div key={i} className={dateClass} aria-current={current ? "date" : undefined}>
        {content}
      </div>
    );
  });
  const hourSlots = Array.from({ length: last - first }, (_, i) => first + i);
  const times = (
    <div className="week-times" ref={hours} tabIndex={timetable ? -1 : undefined}
      onScroll={timetable ? (event) => {
        const top = event.currentTarget.scrollTop;
        if (grid.current && top !== mirrored.current.top) grid.current.scrollTop = top;
      } : undefined}>
      {hourSlots.map((hour) => (
        <div className="week-hour" key={hour}>
          {String(hour).padStart(2, "0")}:00
        </div>
      ))}
    </div>
  );
  const clockLabel = <div className="week-date week-clock">Local time</div>;
  const calendar = (
    <div
      ref={grid}
      className="week-scroll"
      data-ui-scroll=""
      role="region"
      aria-label="My schedule"
      tabIndex={0}
      onScroll={timetable ? alignAxes : undefined}
    >
      <div className="week-table">
        {!timetable && <>{clockLabel}{headings}{times}</>}
        {columns.map(({ entries, lanes }, i) => (
          <div
            className={compactDay(i) ? "week-day week-free" : "week-day"}
            key={i}
            style={{ "--event-lanes": agenda ? 1 : lanes } as React.CSSProperties}
          >
            {timetable && !agenda && hourSlots.map((hour) => (
              <div key={hour} className="week-hour" aria-hidden="true" />
            ))}
            {entries.map(({ event: e, top, height, lane }) => {
              const width = 100 / lanes;
              const position = {
                "--event-start": top + "px",
                "--event-duration": height + "px",
                "--event-offset": width * lane + "%",
                "--event-share": width + "%",
              } as React.CSSProperties;
              const button = (
                <button
                  className="week-entry"
                  key={e.id}
                  title={e.accessibleLabel ?? e.label}
                  aria-label={e.accessibleLabel}
                  aria-pressed={e.selected}
                  onClick={(event) => e.select(event.currentTarget)}
                  style={timetable ? undefined : position}
                >
                  <strong>{e.label}</strong>
                  <span>{e.detail}</span>
                </button>
              );
              return timetable ? (
                <div className="week-slot" key={e.id} style={agenda ? undefined : position}>{button}</div>
              ) : button;
            })}
          </div>
        ))}
      </div>
    </div>
  );
  if (!timetable) return calendar;
  return (
    <section
      className={agenda ? "week-timetable week-by-day" : "week-timetable"}
      style={{ "--hour-height": hourHeight + "px" } as React.CSSProperties}
      aria-label="Weekly consultations"
    >
      {!agenda && <div className="week-axis">{clockLabel}{times}</div>}
      <div className="week-agenda">
        <div className="week-headings" ref={dates} tabIndex={-1}
          onScroll={(event) => {
            const left = event.currentTarget.scrollLeft;
            if (grid.current && left !== mirrored.current.left) grid.current.scrollLeft = left;
          }}>
          {headings}
        </div>
        {calendar}
      </div>
    </section>
  );
}
