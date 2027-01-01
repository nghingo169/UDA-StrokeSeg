import { deltas } from "./ui-parity.ts";
import { out, read, save } from "./common.ts";
const fresh = read(out + "/reach/app-map.json"),
  boards = read(out + "/reach/boards.json"),
  sanity = read(out + "/sanity.json");
const categories = {
  Sidebar: ["sidebar"],
  Padding: ["content"],
  Panels: ["panel", "detail"],
  Order: ["order"],
  Columns: ["columns"],
  Captions: ["tabs", "buttons"],
};
const failed = (list, keys) =>
  list.filter((x) => x.severity === "ERROR" && keys.includes(x.k || x.field));
const records = boards.map(({ route, parity: board }) => {
  const [name, state = "default"] = route.split(":"),
    s = sanity.find((x) => x.route === route);
  const original = read(s.report).parity,
    app = read(out + "/" + name + "/1440x900-" + state + ".json").parity;
  const before = deltas(original, app);
  // Freeze all unrelated copy and state. Apply newly matched elements without adopting transient state changes.
  if (/^radiologist-(reading-station|sign-off)$/.test(route)) {
    for (const k of ["header", "panel"]) app.result[k] = fresh[route].result[k];
    app.structure.order = fresh[route].structure.order;
  }
  const replay = fresh[route];
  if (/^(hod|it|physician)-/.test(route)) {
    if (
      !app.result.toolbar &&
      replay.result.toolbar &&
      replay.structure.order.includes("toolbar") &&
      !app.structure.order.includes("toolbar")
    ) {
      app.result.toolbar = replay.result.toolbar;
      app.structure.order = replay.structure.order;
    }
    if (
      replay.structure.tabs.length > app.structure.tabs.length &&
      app.structure.tabs.every((t) => replay.structure.tabs.includes(t))
    )
      app.structure.tabs = replay.structure.tabs;
  }
  const after = deltas(board, app),
    latest = deltas(board, fresh[route]);
  const flaws = Object.entries(s.counts)
    .filter(([k]) => /clip|scale-/.test(k))
    .map(([k, n]) => k.slice(6) + " ×" + n);
  return { route, before, after, latest, board, app, flaws };
});
const fmt = (x) =>
  x === undefined ? "∅" : JSON.stringify(x).replaceAll("|", "∣");
const count = (key, keys) =>
  records.filter((r) => failed(r[key], keys).length).length;
const all = Object.values(categories).flat();
let md =
  "# Structural parity · PR1 on hold\n\n60 frozen 1440×900 pairs. Each count is a union of boards. A board can fail several categories. Dimensions in CSS pixels, rects in x,y,width,height order. Sidebar 248, original tolerance 4. No pixel or color gate. Fresh replay is separate because mock timing changes captions and empty views. The archived parity.json is unchanged.\n\n| Category | Original | Mapping only | Fresh | Example | App | Board | Diagnosis |\n|---|---:|---:|---:|---|---|---|---|\n";
const samples = [
  ["hod-minutes", "sidebar", "c · full workspace replaces portal"],
  [
    "radiologist-request",
    "content",
    "a · inner dialog wrapper measured instead of outer gutter",
  ],
  [
    "physician-consultation",
    "panel",
    "c · desk 400 vs 380, distinct from meeting",
  ],
  ["it-home", "order", "a · content wrapper before nested heading"],
  ["it-ops", "columns", "c · extra Action"],
  [
    "physician-home",
    "buttons",
    "c · dynamic consultation ID exposed as action",
  ],
];
for (const [i, [cat, keys]] of Object.entries(categories).entries()) {
  const [id, k, why] = samples[i],
    r = records.find((x) => x.route === id);
  const value = (o) =>
    k === "order" || k === "columns" || k === "buttons"
      ? fmt(o.structure[k]) +
        " " +
        fmt(
          o.result[
            k === "order" ? "header" : k === "columns" ? "content" : "action"
          ]?.box,
        )
      : fmt(o.result[k]?.box) +
        (k === "content" ? " padding " + o.result[k]?.padding : "");
  md +=
    "| " +
    [
      cat,
      count("before", keys),
      count("after", keys),
      count("latest", keys),
      id,
      value(r.app),
      value(r.board),
      why,
    ].join(" | ") +
    " |\n";
}
md +=
  "| Any | " +
  ["before", "after", "latest"].map((k) => count(k, all)).join(" | ") +
  " | | | | |\n";
md +=
  "\nThe old last-card fallback captured the Handled today KPI on physician-home. The replacement matches a table sibling following the consultation search field or worklist toolbar. Worklist now compares 360 with 360. The generic .tb matched patient rows. Only identifiable controls or meeting tabs now anchor toolbars. Signed and Plan recorded on Home were status chips. Retain chip groups with an active option and retain .ut links. Reading station and sign-off now include the studio header and clinical rail (424.08 vs 400). Add missing HoD tabs, pressed filters in HoD and physician toolbars and IT account filters. All original button selectors remain. No tolerance changes. The 4 additional fresh padding flags appeared on physician, HoD and radiologist consultation and the radiologist empty state. A nested data-ui-region takes precedence over fallback selectors. A JSON-only edit cannot override that precedence. Review its host before changing markup. Count suffixes such as Pending219 on board tabs are still literal in extraction. Do not drop captions to compensate.\n\n## Route evidence\n\na = selector or state mismatch, b = board issue, c = rendered difference. Remaining labels are provisional, especially when fixture states differ. An entry in the mapping column means a measured comparison changed, including newly exposed failures. Board defects are listed independently. A scale or clipping flag alone does not explain a missing column or caption. No category was waived on that basis.\n\n| Board | Original failures | Mapping inputs changed | Remaining verdicts | Sketch deviations (b) |\n|---|---|---|---|---|\n";
for (const r of records) {
  const names = (l) => failed(l, all).map((x) => x.k || x.field);
  const changed = all.filter(
    (k) =>
      fmt(r.before.filter((x) => (x.k || x.field) === k)) !==
      fmt(r.after.filter((x) => (x.k || x.field) === k)),
  );
  const state = /invitation|notifications|hod-(join|details|awaiting)/.test(
    r.route,
  );
  const verdict = (k) =>
    state
      ? "a · state mismatch"
      : k === "content" && !/minutes/.test(r.route)
        ? "a wrapper"
        : k === "order"
          ? "a · DOM anchor (provisional)"
          : k === "tabs"
            ? r.board.structure.tabs.some((t) => /\D\d+$/.test(t))
              ? "a · attached count, check copy"
              : "c · tab set (provisional)"
            : "c";
  md +=
    "| " +
    [
      r.route,
      names(r.before).join(", "),
      changed.join(", "),
      names(r.after)
        .map((k) => k + " " + verdict(k))
        .join(", "),
      r.flaws.join(", "),
    ].join(" | ") +
    " |\n";
}
md +=
  "\n## Exact remaining comparisons\n\nValues are app then sketch. Missing means the selector did not resolve. Captions and columns use existing set semantics. Order uses DOM anchors.\n";
for (const r of records) {
  md += "\n### " + r.route + "\n\n";
  for (const c of failed(r.after, all)) {
    const v = (o) =>
      c.k
        ? fmt(o.result[c.k]?.box) +
          (c.k === "content" ? " padding " + o.result.content?.padding : "")
        : fmt(o.structure[c.field]);
    md +=
      "- " + (c.k || c.field) + " — " + v(r.app) + " vs " + v(r.board) + "\n";
  }
}
save("docs/ui-parity-triage.md", md);
save(out + "/reach/parity-triage.json", records);
console.log(md.split("\n").slice(6, 13).join("\n"));
