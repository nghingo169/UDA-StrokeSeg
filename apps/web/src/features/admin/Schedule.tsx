import { WeekGrid } from "../shared/WeekGrid";
import { useState } from "react";
import type { Props, Task } from "./data";
import { Facts, Screen, Badge } from "./ui";
import { Action } from "./Actions";
import { stamp } from "./data";
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const hour = (n: number) => String(n).padStart(2, "0") + ":00";
const range = (t: Task & { hour: number }) => hour(t.hour) + "–" + hour(t.hour + t.length);
export function Schedule({ data: d, name, go }: Props) {
  const [offset, set] = useState(0);
  const [index, select] = useState(0);
  const today = new Date();
  const date = (day: number) =>
    new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - ((today.getDay() + 6) % 7) + offset * 7 + day,
    );
  const tasks = d.tasks
    .filter((t) => new Date(t.start) >= date(0) && new Date(t.start) < date(7))
    .map((t) => {
      const start = new Date(t.start);
      return { ...t, day: (start.getDay() + 6) % 7, hour: start.getHours() };
    });
  const days = [...weekdays, "Sat", "Sun"];
  const upcoming = d.tasks.filter(
    (t) => t.status === "Planned" && Date.parse(t.start) >= Date.now(),
  );
  const t = tasks[index] ?? tasks[0];
  const jump = (task: Task) => {
    const start = new Date(task.start);
    const monday = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() - ((start.getDay() + 6) % 7),
    );
    set(offset + Math.round((monday.getTime() - date(0).getTime()) / 604800000));
    select(d.tasks.filter((a) => new Date(a.start) >= monday && new Date(a.start) < start).length);
  };
  const defaultDate = date(0);
  defaultDate.setHours(9);
  const local = new Date(defaultDate.getTime() - defaultDate.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  return (
    <Screen
      label={
        "Week of " +
        date(0).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      }
      title="My schedule"
      description="Planned maintenance windows and system tasks."
      actions={
        <>
          <Action
            label="Plan task"
            primary
            path="/admin/schedule"
            fields={[
              { key: "name", label: "Task name" },
              {
                key: "start",
                label: "Local start time",
                type: "datetime-local",
                value: local,
                step: 3600,
              },
              { key: "length", label: "Hours", type: "number", min: 1, max: 12, value: "1" },
            ]}
            body={(v) => {
              const start = new Date(v.start);
              if (start.getHours() + Number(v.length) > 24)
                throw new Error("Split overnight tasks at midnight.");
              return { ...v, start: start.toISOString(), length: Number(v.length) };
            }}
          />
          <button onClick={() => set(0)}>Today</button>
          <button onClick={() => set(offset - 1)}>Previous week</button>
          <button onClick={() => set(offset + 1)}>Next week</button>
        </>
      }
      side={
        <>
          <small>Selected</small>
          {t ? (
            <>
              <h2>{t.name}</h2>
              <Badge>{t.status}</Badge>
              <Facts
                rows={[
                  [
                    "When",
                    days[t.day] +
                      " " +
                      date(t.day).toLocaleDateString("en-GB", { month: "short", day: "numeric" }) +
                      " · " +
                      range(t),
                  ],
                  ["Type", "Planned maintenance"],
                  ["Owner", name + " · you"],
                ]}
              />
              {t.id && t.status === "Planned" && (
                <div className="it-actions">
                  {["Completed", "Cancelled"].map((s) => (
                    <Action
                      key={s}
                      label={s === "Completed" ? "Complete task" : "Cancel task"}
                      description={t.name + " · " + stamp(t.start)}
                      path={"/admin/schedule/" + t.id + "/" + s}
                    />
                  ))}
                </div>
              )}
              <button
                className="it-primary"
                onClick={() =>
                  go(/model|readiness/i.test(t.name) ? "Model versions" : "Quarantine & backups")
                }
              >
                {/model|readiness/i.test(t.name)
                  ? "Open model versions"
                  : "Open quarantine & backups"}
              </button>
            </>
          ) : (
            <p>No task selected.</p>
          )}
          <section className="it-box">
            <h2>Upcoming</h2>
            {upcoming.map((task) => (
              <button
                key={task.id}
                className="it-row"
                onClick={() => {
                  jump(task);
                }}
              >
                <div>
                  <strong>
                    {stamp(task.start)} · {task.name}
                  </strong>
                  <p>Planned maintenance</p>
                </div>
              </button>
            ))}
            {!upcoming.length && <p>No upcoming maintenance.</p>}
          </section>
        </>
      }
    >
      <WeekGrid
        monday={date(0)}
        events={tasks.map((task, i) => ({
          id: task.id ?? String(i),
          start: new Date(task.start),
          end: new Date(Date.parse(task.start) + task.length * 3600000),
          label: task.name,
          detail: range(task) + " · " + task.status,
          selected: task === t,
          select: () => select(i),
        }))}
      />
    </Screen>
  );
}
