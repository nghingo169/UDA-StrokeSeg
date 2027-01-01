import assert from "node:assert/strict";
import { launch, args, out, read } from "./common.ts";
import { measure } from "./measure.ts";
import { pixels, deltas } from "./ui-parity.ts";
import {selectionValue} from "./ui-tools/lint.mjs";
import {geometry} from "./common.ts";
import fs from "node:fs";
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent(`<style>
 body{margin:0;color:#f2f4f1;background:#161719}
 .cluster{display:flex;gap:10px}
 button{width:64px;height:40px}
 .cut{width:14px;overflow:hidden;white-space:nowrap}
 .cover{position:absolute;top:4px;left:10px}
 </style>
 <div class="cluster"><button>A</button><button>B</button></div>
 <button class="cover">C</button><div class="cut">Clipped content</div>`);
  const a = await p.evaluate(measure, args);
  for (const rule of ["scale-X", "overlap", "text-clip"])
    assert(
      a.issues.some((i) => i.rule === rule),
      rule,
    );
  await p.setContent('<main id="full-bleed" data-ui-region="content" data-ui-padding="none"><div style="width:100%;height:80px"></div></main>');
  const fullBleed = await p.evaluate(measure, args);
  assert(!fullBleed.issues.some((i) => i.rule === "edge" && i.selector === "#full-bleed"));
  await p.setContent('<main id="full-bleed" data-ui-region="content" data-ui-padding="none"><div style="width:calc(100% + 4px);height:80px"></div></main>');
  const fullBleedOverflow = await p.evaluate(measure, args);
  assert(fullBleedOverflow.issues.some((i) => i.rule === "edge" && i.selector === "#full-bleed"));
  assert(
    !a.issues.some(
      (i) =>
        i.rule.startsWith("token-") &&
        ["242,244,241", "22,23,25"].includes(String(i.numbers)),
    ),
  );
  await p.setContent(
    '<div class="ov"><button style="position:absolute">A</button><div class="dialog"><button style="position:absolute">B</button></div></div>',
  );
  const d = await p.evaluate(measure, args);
  assert(!d.issues.some((i) => i.rule === "overlap"));
  assert(d.issues.some((i) => i.rule === "dialog-edge"));
  for(const v of ["var(--missing)", "color-mix(in srgb, var(--ds-action-bg) 20%, var(--ds-canvas))", "var(--ds-selection-fill, red)", "red"])assert(!selectionValue(v));
  assert(selectionValue("var(--ds-selection-fill)"));
  assert(selectionValue("var(--ds-selection-edge)"));
  {
    const { readFileSync } = await import("node:fs");
    const previousViewport = p.viewportSize();
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.setContent(`<div class="radiologist-portal">
      <aside id="test-sidebar" class="rad-nav" data-ui-region="sidebar">
        <div class="rad-brand">Workspace</div>
        <nav><button id="test-active" class="active">Home</button><button>Cases</button></nav>
        <div class="rad-nav-bottom">
          <div id="test-shift" class="rad-shift"><strong>One case</strong><p>Due today</p><button id="test-review" class="rad-primary">Review</button></div>
          <button>Settings</button><button>Help</button>
        </div>
      </aside>
    </div>`);
    for (const file of ["styles/design-tokens.css", "features/radiologist/radiologist-portal.css"]) {
      await p.addStyleTag({ content: readFileSync("apps/web/src/" + file, "utf8") });
    }
    const selection = await p.evaluate(() => {
      const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
      return [style(".active").backgroundColor, style(".active").borderTopColor,
        style(".rad-shift").backgroundColor, style(".rad-shift").borderTopColor,
        style(".rad-shift .rad-primary").borderTopLeftRadius];
    });
    assert.deepEqual(selection, ["rgb(36, 51, 62)", "rgb(84, 131, 161)",
      "rgb(36, 51, 62)", "rgb(84, 131, 161)", "6px"]);
    const groupGaps = await p.locator("#test-sidebar").evaluate(sidebar => {
      const [brand, nav, bottom] = Array.from(sidebar.children, child => child.getBoundingClientRect());
      return [nav.top - brand.bottom, bottom.top - nav.bottom];
    });
    assert(groupGaps.every(gap => gap >= 8), JSON.stringify(groupGaps));
    for (const originalRules of [false, true]) {
      const sidebar = await p.evaluate(measure, { ...args, originalRules });
      assert.deepEqual(sidebar.issues.filter(i =>
        (i.rule === "control" && i.selector === "#test-review") ||
        (/^token-/.test(i.rule) && ["#test-active", "#test-shift"].includes(i.selector)) ||
        (i.rule === "inverted-Y" && i.selector === "#test-sidebar")
      ), []);
    }
    await p.addStyleTag({ content: "#test-review { border-radius: 999px }" });
    const invalidReview = await p.evaluate(measure, args);
    assert(invalidReview.issues.some(i => i.rule === "control" && i.selector === "#test-review"));
    if (previousViewport) await p.setViewportSize(previousViewport);
  }
  await p.setContent('<main id="main-content" style="padding:32px"><section class="it-body"><header><h1>Home</h1></header><div class="it-metrics" data-ui-region="content">Count</div></section></main><div class="tb"><div class="tab">Pending<span>219</span></div></div>');
  const layout=await geometry(p,1);
  assert.equal(layout.result.content.padding,32);
  assert.deepEqual(layout.structure.order,["header","content"]);
  assert.deepEqual((await geometry(p,0)).structure.tabs,["Pending"]);
  await p.setContent('<div id="clip" style="height:20px;overflow:clip"><div style="height:90px"></div><button>Lost</button></div><div style="height:20px;overflow:auto"><div style="height:90px"></div><button>Reachable</button></div>');
  const clipped=await p.evaluate(measure,args);
  assert.deepEqual(clipped.issues.filter(i=>i.rule==="unreachable-y").map(i=>i.selector),["#clip"]);
  await p.setContent('<div style="overflow:auto;width:30px"><button style="margin-left:100px">Hidden</button></div><button style="position:absolute;left:108px;top:8px">Visible</button>');
  assert((await p.evaluate(measure,{...args,originalRules:true})).issues.some(i=>i.rule==="overlap"));
  assert(!(await p.evaluate(measure,args)).issues.some(i=>i.rule==="overlap"));
  await p.setContent('<style>button{position:relative;display:block;width:64px;height:40px;border:1px solid}button::after{content:"";position:absolute;inset:-3px -1px}</style><button>A</button><button>B</button>');
  const slop = await p.evaluate(measure,args);
  assert(!slop.issues.some(i=>i.rule==="target"));
  assert(slop.issues.some(i=>i.rule==="hit-overlap"));
  await p.addStyleTag({content:"button+button{margin-top:4px}"});
  assert(!(await p.evaluate(measure,args)).issues.some(i=>i.rule==="hit-overlap"));
  assert(await p.evaluate(()=>Array.from(document.querySelectorAll("button")).every(button=>{
    const rect=button.getBoundingClientRect();
    return [rect.top-1,rect.bottom+1].every(y=>document.elementFromPoint(rect.left+10,y)===button);
  })), "The extension must route pointer events to its own button");
  await p.addStyleTag({content:"button::after{pointer-events:none}"});
  assert.equal((await p.evaluate(measure,args)).issues.filter(i=>i.rule==="target").length,2);
  await p.setContent(`<style>
    /* Keep the last half-pixel probe inside its label even when Chromium
       rounds it up. The audit caps the credited padding at 2px per side. */
    label {display:grid;width:160px;padding-block:2px 4px}
    input,select {height:40px;box-sizing:border-box;width:100%}
  </style>
  <label><input type="search"></label>
  <label><select><option>Reader</option></select></label>`);
  const fieldTargets = async () => (await p.evaluate(measure,args)).issues.filter(i=>i.rule==="target");
  assert.deepEqual(await fieldTargets(), []);
  // A 40px field with only 2px above it must still fail the 44px target.
  const shortLabel = await p.addStyleTag({content:"label:first-of-type{padding-bottom:0}"});
  const undersized = await fieldTargets();
  assert.equal(undersized.length, 1);
  assert.deepEqual(undersized[0].numbers, [160, 42, 44]);
  await shortLabel.evaluate(style => style.remove());
  assert.deepEqual(await fieldTargets(), []);
  const searchBounds = await p.locator("input").boundingBox();
  assert(searchBounds);
  await p.mouse.click(searchBounds.x+10,searchBounds.y-1);
  assert(await p.locator("input").evaluate(e=>document.activeElement===e));
  await p.keyboard.press("Tab");
  assert(await p.locator("select").evaluate(e=>document.activeElement===e));
  await p.mouse.click(searchBounds.x+10, searchBounds.y+searchBounds.height+1);
  assert(await p.locator("input").evaluate(e=>document.activeElement===e),
    "Clicking the bottom label padding must focus the search field");
  await p.keyboard.press("Tab");
  assert(await p.locator("select").evaluate(e=>document.activeElement===e));
  // A standalone modal audit cannot infer whether the obscured fields were clickable.
  await p.evaluate(()=>{
    const dialog=document.createElement("dialog");
    dialog.setAttribute("data-ui-region","dialog");
    dialog.textContent="Confirm";
    document.body.append(dialog);
    dialog.showModal();
  });
  assert.equal((await fieldTargets()).length,2);
  await p.locator("dialog").evaluate(d=>{ d.close(); d.remove(); });
  const inspectWithDialog = async (change: "none" | "move" | "replace") => {
    await p.evaluate(measure,{...args,captureFieldHits:true});
    await p.evaluate(mode=>{
      const label=document.querySelector("label")!;
      if(mode==="move") label.style.transform="translateX(4px)";
      if(mode==="replace") label.replaceWith(label.cloneNode(true));
      const dialog=document.createElement("dialog");
      dialog.setAttribute("data-ui-region","dialog");
      dialog.innerHTML='<button>Confirm</button>';
      document.body.append(dialog);
      dialog.showModal();
    },change);
    const result=await p.evaluate(measure,{...args,before:{}});
    await p.locator("dialog").evaluate(d=>{ d.close(); d.remove(); });
    await p.locator("label").first().evaluate(e=>e.style.removeProperty("transform"));
    return result.issues.filter(i=>i.rule==="target" && /input|select/.test(i.selector)).length;
  };
  assert.equal(await inspectWithDialog("none"),0);
  assert.equal(await inspectWithDialog("move"),1);
  assert.equal(await inspectWithDialog("replace"),1);
  await p.locator("label").first().evaluate(e=>e.setAttribute("for","missing"));
  assert.equal((await fieldTargets()).length,1);
  // An independent overlay intercepts the top strip even with a valid association.
  await p.evaluate(()=>{
    const b=document.querySelector("select")!.getBoundingClientRect();
    const cover=document.createElement("div");
    cover.id="field-hit-cover";
    Object.assign(cover.style,{position:"fixed",top:(b.top-2)+"px",left:b.left+"px",width:b.width+"px",height:"2px"});
    document.body.append(cover);
  });
  assert.equal((await fieldTargets()).length,2);
  assert.equal(await inspectWithDialog("none"),2);
  await p.locator("#field-hit-cover").evaluate(e=>e.remove());
  await p.addStyleTag({content:"label:last-of-type{pointer-events:none}select{pointer-events:auto}"});
  assert.equal((await fieldTargets()).length,2);
  for (const type of ['type="text"', 'type="password"', '']) {
    await p.setContent(`<style>
      label {display:grid;width:160px;gap:4px;padding-bottom:4px}
      input {box-sizing:border-box;width:100%;height:40px;border:1px solid;border-radius:6px}
    </style><label>Field<input ${type}></label>`);
    const field = p.locator("input");
    const bounds = await field.boundingBox();
    assert(bounds);
    assert.deepEqual(await fieldTargets(), []);
    for (const y of [bounds.y - 1, bounds.y + bounds.height + 1]) {
      await field.evaluate(e => e.blur());
      await p.mouse.click(bounds.x + bounds.width / 2, y);
      assert(await field.evaluate(e => document.activeElement === e), type || "implicit text");
    }
    assert.equal(await inspectWithDialog("none"), 0);
    assert.equal(await inspectWithDialog("move"), 1);
    assert.equal(await inspectWithDialog("replace"), 1);
    // A covered strip must not count, including when a dialog later hides it.
    await p.evaluate(() => {
      const r = document.querySelector("input")!.getBoundingClientRect();
      const cover = document.createElement("div");
      Object.assign(cover.style, {
        position: "fixed", top: r.bottom + "px", left: r.left + "px",
        width: r.width + "px", height: "4px",
      });
      document.body.append(cover);
    });
    assert.deepEqual((await fieldTargets()).map(i => i.numbers), [[160, 42, 44]]);
    assert.equal(await inspectWithDialog("none"), 1);
    await p.locator("label").evaluate(e => e.setAttribute("for", "missing"));
    assert.deepEqual((await fieldTargets()).map(i => i.numbers), [[160, 40, 44]]);
  }
  await p.setContent('<!doctype html><style>html{overflow:hidden}</style><div style="height:1100px"></div><button>Background</button><dialog><button autofocus>Close</button><div id="inside" style="height:20px;overflow:hidden"><div style="height:55px"></div><button>Hidden</button></div></dialog>');
  await p.locator("dialog").evaluate(d=>d.showModal());
  assert.deepEqual((await p.evaluate(measure,args)).issues.filter(i=>i.rule==="unreachable-y").map(i=>i.selector),["#inside"]);
  await p.locator("dialog").evaluate(d=>d.close());
  assert((await p.evaluate(measure,args)).issues.some(i=>i.rule==="unreachable-y"));
  const sample = (x) => ({
    structure:{columns:[],tabs:[],buttons:[],order:[]},result: {
      content: { box: [x, 0, 100, 100], padding: 24+x, gaps: [x], children: [] },
    },
  });
  assert(!deltas(sample(0), sample(4)).some((c) => c.severity === "ERROR"));
  assert(deltas(sample(0), sample(5)).some((c) => c.severity === "ERROR"));
  assert(!deltas(sample(0),sample(3)).some(c=>c.severity==="ERROR"));
  const path = out + "/tests/synthetic";
  await p.screenshot({ path: path + ".png" });
  pixels(path + ".png", path + ".png", path);
  for (const suffix of ["-pair.png", "-diff.png"])
    assert(fs.statSync(path + suffix).size > 0);
  console.log(
    "Synthetic geometry, token, overlay, parity tolerance and PNG checks passed",
  );
} finally {
  await browser.close();
}
