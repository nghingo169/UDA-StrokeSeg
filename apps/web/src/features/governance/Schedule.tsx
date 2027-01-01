import { WeekGrid } from "../shared/WeekGrid";
import { CornerstoneMaskViewer } from "../shared/WorkspacePrimitives";
import { Suspense, useState } from "react";
import { type Department, chair, start, clock, date } from "./department";
import { Heading, Facts, Badge } from "./Parts";
import { ConsultationStatusLabel } from "../../types/consultation.types";
function day(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
const weekday = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short" });
export function Schedule({ rooms, name, join, loading }: Omit<Department, "data"> & { loading: boolean }) {
  const [preview, show] = useState(false),
    [slice, moveSlice] = useState(0),
    [depth, resize] = useState(1);
  const [offset, move] = useState(0),
    [id, select] = useState("");
  const now = new Date(),
    monday = day(now, offset * 7 - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const week = rooms.filter((s) => start(s) >= monday && start(s) < day(monday, 7));
  const selected = week.find((s) => s.id === id) || week[0];
  const when =
    selected &&
    weekday(start(selected)) +
      " " +
      date(start(selected).toLocaleDateString("sv-SE")).slice(0, -5) +
      " · " +
      clock(start(selected)) +
      (selected.scheduled_end_at ? "–" + clock(new Date(selected.scheduled_end_at)) : "");
  if (preview && selected)
    return (
      <div className="hd-center">
        <Heading tag={selected.id} title={selected.study_id} description="Read-only MRI study">
          <button onClick={() => show(false)}>Back to my schedule</button>
        </Heading>
        <div className="hd-mri">
          <Suspense fallback={<p>Loading MRI…</p>}>
            <CornerstoneMaskViewer
              studyId={selected.study_id}
              consultationId={selected.id}
              volumeMl={0}
              side="Undetermined"
              territory="-"
              clusters={0}
              tool="Select"
              showMask={false}
              showHeatmap={false}
              overlayOpacity={80}
              layout="triple"
              activeSequence={0}
              slice={slice}
              onSliceChange={moveSlice}
              onDepthChange={resize}
              onMaskChange={() => {}}
              onHistoryChange={() => {}}
            />
          </Suspense>
        </div>
        <label>
          Slice {slice + 1} / {depth}
          <input
            type="range"
            min={0}
            max={depth - 1}
            value={slice}
            onChange={(e) => moveSlice(Number(e.target.value))}
          />
        </label>
      </div>
    );
  return (
    <>
      <div className="hd-center">
        <Heading
          tag={"Week of " + date(monday.toLocaleDateString("sv-SE"))}
          title="My schedule"
          description="Consultations you chair or are invited to."
        >
          <div className="rad-head-actions" data-ui-region="toolbar" role="group" aria-label="Week navigation">
            <button onClick={() => move(0)}>Today</button>
            <button onClick={() => move(offset - 1)}>Previous week</button>
            <button onClick={() => move(offset + 1)}>Next week</button>
          </div>
        </Heading>
        {loading ? <p role="status">Loading consultations…</p> : <WeekGrid
          layout="timetable"
          monday={monday}
          events={week.map((s) => ({
            id: s.id,
            start: start(s),
            end: s.scheduled_end_at ? new Date(s.scheduled_end_at) : undefined,
            label: s.id,
            detail: clock(start(s)) + " · " + (chair(s) === name ? "Chair" : "Invited"),
            selected: selected === s,
            select: () => select(s.id),
          }))}
        />}
      </div>
      {!loading && <aside className="hd-rail hd-schedule-detail" data-ui-region="detail">
        <small>Selected</small>
        {selected ? (
          <>
            <h2>{selected.id}</h2>
            <Badge value={ConsultationStatusLabel(selected.status)} />
            <section className="rad-card">
              <Facts
                items={{
                  When: when,
                  Chair:
                    (chair(selected) || "Unassigned") + (chair(selected) === name ? " · you" : ""),
                  Participants: selected.members.length,
                }}
              />
            </section>
            <div className="hd-actions">
              <button className="rad-primary" onClick={() => join(selected)}>
                Join consultation
              </button>
              <button
                onClick={() => {
                  moveSlice(0);
                  show(true);
                }}
              >
                Open MRI study
              </button>
            </div>
          </>
        ) : (
          <p>No consultations scheduled this week.</p>
        )}
        <section className="rad-card hd-upcoming">
          <h2>Upcoming</h2>
          {week.map((s) => (
            <div className="hd-appointment" key={s.id}>
              <button
                type="button"
                aria-pressed={selected === s}
                aria-describedby={`hd-reason-${s.id}`}
                onClick={() => select(s.id)}
              >
                {weekday(start(s))} {clock(start(s))} · {s.id}
              </button>
              <small id={`hd-reason-${s.id}`}>
                {chair(s) === name ? "Chair · " + s.trigger_reason : "Invitation pending"}
              </small>
            </div>
          ))}
        </section>
      </aside>}
    </>
  );
}
