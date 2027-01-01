import { createServer } from "vite";
import { launch, settle, read, save, out, geometry } from "./common.ts";
import { open, mount } from "./app.ts";
import { extras } from "../ui-audit.config.ts";
import fs from "node:fs";

// Supplemental evidence only. The frozen PNGs, baseline and gate reports stay untouched.
const dir = out + "/reach";
const screenshot = { animations: "disabled", caret: "hide", timeout: 30000 };
function probe() {
  const q = (s, e = document) => Array.from(e.querySelectorAll(s));
  const box = (e) => e.getBoundingClientRect(),
    css = (e) => getComputedStyle(e);
  const visible = (e) =>
    e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    box(e).width &&
    box(e).height;
  const id = (e) =>
    e.id
      ? "#" + CSS.escape(e.id)
      : e === document.body
        ? "body"
        : (e.parentElement ? id(e.parentElement) + " > " : "") +
          e.localName +
          (e.classList.length ? "." + CSS.escape(e.classList[0]) : "") +
          ":nth-child(" +
          (Array.from(e.parentNode.children).indexOf(e) + 1) +
          ")";
  const rect = (e) => {
    const r = box(e);
    return [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(2));
  };
  const modal = q("dialog[open],[role=dialog]").filter(visible).at(-1);
  const all = q("body *").filter((e) => e instanceof HTMLElement && visible(e));
  const rows = all.filter((e) => !modal || modal.contains(e));
  const overflow = [],
    clipped = [],
    scrolls = [],
    controls = [],
    overlaps = [],
    hypothetical = [];
  const scrollable = (e) =>
    /^(auto|scroll|overlay)$/.test(css(e).overflowY) &&
    e.scrollHeight > e.clientHeight;
  const hitSelector =
    'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex="0"]';
  const targets = [];
  for (const e of rows) {
    const r = box(e),
      s = css(e),
      k = id(e);
    if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(s.overflowX))
      overflow.push([k, e.scrollWidth, e.clientWidth]);
    if (scrollable(e))
      scrolls.push([k, e.scrollHeight, e.clientHeight, e.scrollTop]);
    if (
      /^(hidden|clip)$/.test(s.overflowY) &&
      e.scrollHeight > e.clientHeight &&
      e.clientHeight > 0
    ) {
      const edge = r.top + e.clientTop + e.clientHeight;
      const bad = [];
      for (const c of [e, ...q("*", e)]) {
        if (
          !visible(c) ||
          c.closest("[aria-hidden=true]") ||
          css(c).position === "fixed"
        )
          continue;
        let a = c === e ? e : c.parentElement;
        while (a !== e && !scrollable(a) && css(a).position !== "fixed")
          a = a.parentElement;
        if (a !== e) continue;
        for (const n of c.childNodes)
          if (n.nodeType === 3 && n.textContent.trim()) {
            const range = document.createRange();
            range.selectNodeContents(n);
            const t = range.getBoundingClientRect();
            if (t.height && t.bottom > edge + 1)
              bad.push([id(c), Math.round(t.bottom - edge)]);
          }
        if (c !== e && c.matches(hitSelector) && box(c).bottom > edge + 1)
          bad.push([id(c), Math.round(box(c).bottom - edge)]);
      }
      clipped.push({
        region: k,
        overflow: s.overflowY,
        scroll: e.scrollHeight,
        client: e.clientHeight,
        bad: bad.slice(0, 6),
      });
    }
    if (!e.matches(hitSelector)) continue;
    const after = getComputedStyle(e, "::after"),
      before = getComputedStyle(e, "::before");
    let area = [r.left, r.top, r.right, r.bottom],
      pseudo = false;
    for (const style of [before, after]) {
      if (
        style.content === "none" ||
        style.pointerEvents === "none" ||
        style.position !== "absolute" ||
        s.position === "static"
      )
        continue;
      const inset = [style.left, style.top, style.right, style.bottom].map(
        parseFloat,
      );
      if (!inset.every(Number.isFinite) || !inset.some((x) => x < 0)) continue;
      pseudo = true;
      area = [
        Math.min(area[0], r.left + e.clientLeft + inset[0]),
        Math.min(area[1], r.top + e.clientTop + inset[1]),
        Math.max(area[2], r.left + e.clientLeft + e.clientWidth - inset[2]),
        Math.max(area[3], r.top + e.clientTop + e.clientHeight - inset[3]),
      ];
    }
    const inView =
      r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
    const active =
      !e.matches(":disabled,[aria-disabled=true]") &&
      s.pointerEvents !== "none" &&
      !e.closest("[inert]");
    const hit = [area[2] - area[0], area[3] - area[1]];
    controls.push({
      k,
      rect: rect(e),
      hit,
      pseudo,
      active,
      inView,
      radius: s.borderRadius,
      border: s.borderTopWidth,
    });
    if (!active || !inView) continue;
    const dx = Math.max(0, 44 - hit[0]) / 2,
      dy = Math.max(0, 44 - hit[1]) / 2;
    targets.push({
      e,
      k,
      area,
      larger: [area[0] - dx, area[1] - dy, area[2] + dx, area[3] + dy],
    });
  }
  for (let i = 0; i < targets.length; i++)
    for (const b of targets.slice(i + 1)) {
      const a = targets[i];
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      for (const prop of ["area", "larger"]) {
        const x = a[prop],
          y = b[prop],
          w = Math.min(x[2], y[2], innerWidth) - Math.max(x[0], y[0], 0),
          h = Math.min(x[3], y[3], innerHeight) - Math.max(x[1], y[1], 0);
        if (w > 0 && h > 0)
          (prop === "area" ? overlaps : hypothetical).push([
            a.k,
            b.k,
            +(w * h).toFixed(2),
          ]);
      }
    }
  const panels = all
    .filter((e) =>
      e.matches(
        'aside,[role=complementary],[data-ui-region=detail],[data-ui-region=panel],.rad-shift,.rad-nav nav button,.rad-shift .rad-primary,[class*="rail"],[class*="detail"],[class*="drawer"],[class*="panel"],[class*="dock"],[class*="preview"],[class*="side"]',
      ),
    )
    .map((e) => [
      id(e),
      rect(e),
      css(e).borderRadius,
      css(e).backgroundColor,
      css(e).borderTopColor,
    ]);
  const nav = q(".rad-nav nav button").filter(visible);
  const retry = q("button")
    .filter((e) => visible(e) && /retry/i.test(e.innerText))
    .map(rect);
  return {
    controls,
    clipped,
    scrolls,
    overflow,
    overlaps,
    hypothetical,
    panels,
    retry,
    navRows: new Set(nav.map((e) => box(e).top)).size,
    doc: [
      document.documentElement.scrollWidth,
      innerWidth,
      document.scrollingElement.scrollHeight,
      innerHeight,
    ],
    mri: document.body.innerText
      .split("\n")
      .filter((t) => /missing MRI|loading MRI|no MRI/i.test(t)),
  };
}
function bottom(scrolls) {
  const results = [];
  for (const [selector, sh, ch] of scrolls) {
    const el = document.querySelector(selector);
    if (!el) continue;
    el.scrollTo({ top: el.scrollHeight, behavior: "instant" });
    results.push([selector, sh - ch, el.scrollTop]);
  }
  window.scrollTo({
    top: document.scrollingElement.scrollHeight,
    behavior: "instant",
  });
  return { results, windowY: scrollY };
}
const samples = new Set(read(out + "/step2/sample.json"));
const rows = read(out + "/check.json").sort((a, b) =>
  a.route.localeCompare(b.route),
);
const jobs = new Map();
for (const row of rows) {
  const [role, ...parts] = row.route.split("-"),
    key = parts.join("-"),
    group = [role, row.state, row.viewport, extras[key] ? key : "main"].join(
      "/",
    );
  if (!jobs.has(group)) jobs.set(group, []);
  jobs.get(group).push({ ...row, role, key });
}
const queue = [...jobs.values()].sort(
  (a, b) => Number(b[0].state === "default") - Number(a[0].state === "default"),
);
const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5191,
    strictPort: true,
    open: false,
    watch: null,
  },
  logLevel: "error",
});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin,
  b = await launch(),
  done = [],
  fail = [];
async function worker() {
  while (queue.length) {
    const group = queue.shift();
    let p;
    try {
      for (const r of group) {
        const { role, key, state, viewport, route, shot } = r;
        const [width, height] = viewport.split("x").map(Number),
          base = dir + "/" + route + "/" + viewport + "-" + state;
        if (
          process.argv.includes("--resume") &&
          fs.existsSync(base + ".json")
        ) {
          done.push(base);
          continue;
        }
        try {
          p ??= await mount(b, origin, role, key, state, width === 390);
          await p.setViewportSize({ width, height });
          await open(p, role, key, state);
          await p.mouse.move(0, 0);
          await settle(p);
          const data = await p.evaluate(probe);
          if (width === 1440) data.parity = await geometry(p, 1);
          if (width !== 1280 || samples.has(shot) || state === "default") {
            await p.screenshot({
              ...screenshot,
              path: base + "-full.png",
              fullPage: true,
            });
            data.full = base + "-full.png";
            if (data.scrolls.length || data.doc[2] > height) {
              data.end = await p.evaluate(bottom, data.scrolls);
              await settle(p);
              await p.screenshot({ ...screenshot, path: base + "-bottom.png" });
              data.bottom = base + "-bottom.png";
              await p.evaluate((list) => {
                for (const [s, , , top] of list)
                  document
                    .querySelector(s)
                    ?.scrollTo({ top, behavior: "instant" });
                window.scrollTo(0, 0);
              }, data.scrolls);
            }
          }
          save(base + ".json", data);
          done.push(base);
          if (done.length % 25 === 0) console.log("Captured", done.length);
        } catch (e) {
          console.error(base, e.message.slice(0, 250));
          fail.push(base);
          await p?.close();
          p = null;
        }
      }
    } finally {
      await p?.close();
    }
  }
}
try {
  await Promise.all(Array.from({ length: 4 }, worker));
} finally {
  await b.close();
  await server.close();
}
save(dir + "/index.json", { done, fail });
console.log(done.length, fail.length);
if (fail.length || done.length !== rows.length) process.exitCode = 1;
