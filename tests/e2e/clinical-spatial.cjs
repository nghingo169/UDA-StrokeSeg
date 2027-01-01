const assert = require("node:assert/strict");
module.exports = async function measure(page, name, width) {
  const inspect = async (mode) => {
    const data = await page.evaluate(() => {
      const root =
        document.querySelector("[role=dialog],dialog[open]") || document.querySelector(".meeting");
      const visible = (e) => e.getClientRects().length && e.clientWidth && e.clientHeight;
      const controls = [...root.querySelectorAll("button,input,textarea,select,summary")].filter(
        visible,
      );
      const overlaps = [];
      for (const [i, a] of controls.entries())
        for (const b of controls.slice(i + 1)) {
          const x = a.getBoundingClientRect(),
            y = b.getBoundingClientRect();
          if (
            [a, b].every((e) => {
              const r = e.getBoundingClientRect();
              return document
                .elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
                .includes(e);
            }) &&
            !a.contains(b) &&
            !b.contains(a) &&
            Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 &&
            Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1
          )
            overlaps.push([a.innerText, b.innerText]);
        }
      const boxes = {};
      for (const selector of [
        ".sketch-live-bar",
        ".cx-image-area",
        ".consult-rail-nav",
        ".meeting-chat form",
        ".cx-dock",
        "[role=dialog],dialog[open]",
      ]) {
        const el = document.querySelector(selector);
        if (!el) continue;
        const r = el.getBoundingClientRect(),
          s = getComputedStyle(el);
        boxes[selector] = [r.top, r.bottom, r.width, s.gap, s.padding, s.overflow, s.zIndex];
      }
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        boxes,
        overlaps,
        fonts: [
          ...new Set(
            [document.body, root, ...controls].map(
              (e) => getComputedStyle(e).fontFamily.split(",")[0],
            ),
          ),
        ],
        clips: [...root.querySelectorAll("h1,dd,button,label,.cx-chip")]
          .filter((e) => visible(e) && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className),
      };
    });
    console.log(JSON.stringify({ name, width, mode, ...data }));
    assert(data.overflow <= 0);
    assert.deepEqual(data.clips, []);
    assert.deepEqual(data.overlaps, []);
    assert.deepEqual(data.fonts, ['"Be Vietnam Pro"']);
    if (width === 1440 && mode === "normal") {
      const session = await page.context().newCDPSession(page);
      try {
        await session.send("DOM.enable");
        await session.send("CSS.enable");
        const { root } = await session.send("DOM.getDocument");
        for (const selector of name === "finalize"
          ? ["#consensus-finalize-title", ".consensus-finalize-modal button"]
          : [".meeting-meta dd", ".station-fullscreen-button"]) {
          const { nodeId } = await session.send("DOM.querySelector", {
            nodeId: root.nodeId,
            selector,
          });
          const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId });
          console.log(
            selector,
            fonts.map((f) => f.familyName),
          );
          assert(
            fonts.length > 0 && fonts.every((f) => f.familyName.startsWith("Be Vietnam Pro")),
            selector,
          );
        }
      } finally {
        await session.detach();
      }
    }
  };
  await inspect("normal");
  if (name === "Chat") {
    const header = page.locator(".sketch-live-bar h1");
    const old = await header.textContent();
    await header.evaluate((e) => (e.textContent = "STU-" + "0123456789".repeat(7)));
    await inspect("long");
    await header.evaluate((e, s) => (e.textContent = s), old);
    if (width >= 1280) {
      const toggle = page.locator(".station-fullscreen-button");
      await toggle.click();
      await inspect("focus");
      await toggle.click();
      await page.locator(".consult-rail-nav").waitFor();
    }
  }
};
