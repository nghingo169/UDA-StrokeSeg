import "./ui-env.mjs";
import { guardBrowser } from "./ui-network.ts";
import fs from "node:fs";
import { createRequire } from "node:module";
import { limits, regions, scroll } from "../ui-audit.config.ts";
import { measure } from "./measure.ts";
export const requireTest = createRequire(
  new URL("../tests/e2e/package.json", import.meta.url),
);
export const launch = async () =>
  guardBrowser(await requireTest("playwright").chromium.launch(
    process.env.CI && process.platform !== "win32" ? {} : { channel: "chrome" },
  ));
import { out } from "./ui-scope.ts";
export { out };
export const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
export const map = read("ui-parity.json");
export function save(path, data) {
  fs.mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  fs.writeFileSync(
    path,
    typeof data === "string" || Buffer.isBuffer(data)
      ? data
      : JSON.stringify(data),
  );
}
const colors = fs
  .readFileSync("apps/web/src/styles/design-tokens.css", "utf8")
  .match(/#[a-f\d]{3,8}\b|rgba?\([^)]*\)/gi);
export const args = { l: limits, regions, scroll, colors };
export async function settle(p) {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
  });
}
export async function inspect(p, frame, before = null, trigger = null) {
  const data = await frame.evaluate(measure, { ...args, before });
  // Preserve the current audit and independently compare the original PR1 rules.
  const original = frame === p && process.argv[1]?.endsWith("ui-check.ts")
    ? await frame.evaluate(measure, { ...args, before, originalRules: true })
    : null;
  const measured = data.issues.length;
  const modal = frame.locator(regions.dialog).filter({ visible: true }).last();
  const dialog = await modal.count();
  const add = (rule, selector, numbers) =>
    data.issues.push({ rule, selector, numbers, severity: "ERROR" });
  const count = await frame
    .locator(
      'button:visible,a[href]:visible,input:visible,textarea:visible,select:visible,summary:visible,[tabindex="0"]:visible',
    )
    .count();
  const seen = new Set();
  for (let i = 0; i < count + 3; i++) {
    await p.keyboard.press("Tab");
    const f = await frame.evaluate((s) => {
      const a = document.activeElement as HTMLElement,
        c = getComputedStyle(a);
      // Locate classless fields without logging their contents.
      const fieldContext = a.matches("textarea,input") && !a.className
        ? [a.closest('[role="tabpanel"]')?.id, a.parentElement?.className, a.getAttribute("aria-label")]
            .filter(Boolean).join(" / ").replace(/[\t\r\n]/g, " ")
        : "";
      return [
        Array.from(document.querySelectorAll("*")).indexOf(a),
        fieldContext ? a.tagName + " in " + fieldContext : a.tagName + "." + a.className,
        !!a.closest(s),
        parseFloat(c.outlineWidth),
        c.outlineStyle,
        c.boxShadow,
        c.outlineColor,
        a === document.body,
      ];
    }, regions.dialog);
    if (dialog && !f[2]) {
      add("focus-trap", f[1], [i]);
      break;
    }
    if (f[7]) continue;
    if (seen.has(f[0])) break;
    seen.add(f[0]);
    if (
      (!f[3] || f[4] === "none" || f[6] === "rgba(0, 0, 0, 0)") &&
      f[5] === "none"
    )
      add("focus-ring", f[1], [f[0], f[3]]);
  }
  data.tabStops = seen.size;
  if (dialog) {
    await p.keyboard.press("Escape");
    await settle(frame);
    if (await modal.count()) add("escape", "dialog", [1]);
    if (
      trigger &&
      !(await trigger
        .evaluate((e) => document.activeElement === e)
        .catch(() => false))
    )
      add("focus-return", "trigger", [0]);
  }
  if (original) data.originalIssues = [...original.issues, ...data.issues.slice(measured)];
  return data;
}
export function record(route, viewport, state, data, shot, base = out) {
  const path =
    base + "/" + route.replace(":", "-") + "/" + viewport + "-" + state;
  const counts = {};
  for (const i of data.issues) {
    const k = i.severity + " " + i.rule;
    counts[k] = (counts[k] || 0) + 1;
  }
  save(path + ".json", data);
  save(
    path + ".tsv",
    [
      "route\tviewport\tstate\trule\tselector\tmeasured\tseverity",
      ...data.issues.map((i) =>
        [
          route,
          viewport,
          state,
          i.rule,
          i.selector,
          JSON.stringify(i.numbers),
          i.severity,
        ].join("\t"),
      ),
    ].join("\n"),
  );
  const errors = data.issues.filter((i) => i.severity === "ERROR").length;
  return {
    route,
    viewport,
    state,
    counts,
    errors,
    warnings: data.issues.length - errors,
    shot,
    report: path + ".json",
  };
}
export function failed(e) {
  return {
    issues: [
      {
        rule: "capture",
        severity: "ERROR",
        selector: String(e).split("\n").slice(0, 3).join(" "),
        numbers: [0],
      },
    ],
  };
}
export async function geometry(frame, index) {
  return frame.evaluate(
    ({ selectors, index, structure }) => {
      const result = {};const regions=[];
      for (const [key, pair] of Object.entries(selectors)) {
        const el =
          (index === 1 && key==="content" && document.querySelector(structure.contentRoot)) || document.querySelector('[data-ui-region="' + key + '"]') ||
          document.querySelector(pair[index]);
        if (!el) continue;
        const { x, y, width, height } = el.getBoundingClientRect();
        if(structure.order.includes(key))regions.push([key,el]); const children = Array.from(el.children)
          .slice(0, 3)
          .map((c) => c.getBoundingClientRect());
        result[key] = {
          box: [x, y, width, height],
          children: children.map((b) => [b.x, b.y, b.width, b.height]),
          gaps: children
            .slice(1)
            .flatMap((b, i) => [
              b.x - children[i].right,
              b.y - children[i].bottom,
            ]),
          padding: parseFloat(getComputedStyle(el).paddingLeft),
        };
      }
      const names=selector=>Array.from(document.querySelectorAll(selector)).filter(e=>e.checkVisibility()&&e.getBoundingClientRect().width&&!e.closest(".sb,.rad-nav")).map(e=>{
  const copy=e.cloneNode(true);
  if(index===0 && selector===structure.tabs && e.matches(structure.countedTabs)){const last=copy.lastElementChild;if(last&&/^\d+$/.test(last.textContent.trim()))last.remove()}
  copy.querySelectorAll('.num,.rad-nav-count,[data-count],svg').forEach(c=>c.remove());
  return (copy.textContent.trim()||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').replace(/\s+\(?\d+\)?$/,'')
 }).filter(Boolean);
      const order=regions.map(([k,e])=>[k,k==='content'?(e.querySelector(structure.contentAnchor)||e.querySelector('table,[role=table],.card,article,section')||e):e]).sort((a,b)=>a[1]===b[1]?0:a[1].compareDocumentPosition(b[1])&4?-1:1).map(r=>r[0])
      return {structure:{columns:names(structure.columns),tabs:names(structure.tabs),buttons:names(structure.buttons),order},
        result,
        copy: Array.from(
          document.querySelectorAll(
            "h1,h2,h3,label,[role=tab],button,.btn,.tab",
          ),
        )
          .filter((e) => e.checkVisibility())
          .map((e) => e.textContent.trim())
          .filter(Boolean),
      };
    },
    { selectors: map.selectors, index, structure:map.structure },
  );
}
