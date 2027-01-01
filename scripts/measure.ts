// Executed inside an app page or an individual design frame.
export function measure({ l, regions, scroll, colors, before, keyboard, originalRules = false, captureFieldHits = false }) {
  const q = (s, root = document) =>
    Array.from(root.querySelectorAll(s)) as HTMLElement[];
  const box = (e) => e.getBoundingClientRect(),
    css = (e) => getComputedStyle(e);
  const visible = (e) =>
    e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !e.closest('[data-ui-ignore]:not([data-ui-ignore=""])');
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
  const issues = [],
    gaps = [],
    rects = [],
    regionsNow = {};
  const add = (rule, e, n, severity = "ERROR") =>
    issues.push({
      rule,
      selector: typeof e === "string" ? e : id(e),
      numbers: n,
      severity,
    });
  const W = document.documentElement.clientWidth,
    H = innerHeight,
    t = l.tolerance;
  // Keep the evidence in this document for one inspection. Replacing a field
  // or its label invalidates the evidence even if the selector is identical.
  const fieldKey = Symbol.for("ui-audit.before-dialog-fields");
  const priorFields = !captureFieldHits && !originalRules && before
    ? Reflect.get(document, fieldKey) : undefined;
  if (!originalRules) Reflect.deleteProperty(document, fieldKey);
  const fieldGeometry = (r,b) =>
    [W,H,r.left,r.top,r.right,r.bottom,b.left,b.top,b.right,b.bottom];
  // A missing input type defaults to text. Use the same eligible fields
  // when collecting pre-dialog evidence and when probing the live page.
  const labeledField =
    "label > :is(input[type=search],input[type=text],input:not([type]),input[type=password],select)";
  if (captureFieldHits) {
    const fields = new WeakMap();
    for (const field of q(labeledField).filter(visible)) {
      const r = box(field), label = field.parentElement;
      const area = hitArea(field,r);
      if (area.bottom-area.top >= l.touch && r.width >= l.touch)
        fields.set(field,{ label, geometry:fieldGeometry(r,box(label)), area });
    }
    Reflect.set(document,fieldKey,fields);
    return;
  }
  if (document.documentElement.scrollWidth > W)
    add("document-overflow", "html", [document.documentElement.scrollWidth, W]);
  for (const [name, s] of Object.entries(regions))
    for (const e of q(s)) if (!e.dataset.uiRegion) e.dataset.uiRegion = name;
  const modal = q(regions.dialog).filter(visible).at(-1);
  for (const e of q("[data-ui-region]").filter(visible)) {
    const r = box(e),
      k = e.dataset.uiRegion,
      a = [r.x, r.y, r.width, r.height];
    regionsNow[k] = a;
    if (before?.[k] && (modal || regionsNow.panel)) {
      const d = a.map((v, i) => v - before[k][i]);
      if (k === "content" && q("[data-ui-docked]").length) d[2] += l.rail;
      if (d.some((v) => Math.abs(v) > 0.01)) add("layout-shift", e, d);
    }
  }
  const interactive =
    'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex="0"]';
  const card = '.card,[class$="-card"],[data-ui-card]',
    controls =
      "input:not([type=checkbox],[type=radio],[type=hidden],[type=range]),select,button";
  const nodes = q("[data-ui-region],[data-ui-region] *,body *").filter(
    (e) =>
      !e.matches(
        "script,style,link,svg *,option,br,noscript,defs,meta,title",
      ) && visible(e),
  );
  const probe = document.createElement("span");
  document.body.append(probe);
  const palette = new Set(["rgba(0, 0, 0, 0)", "transparent"]);
  for (const c of colors) {
    if (c.startsWith("#")) {
      const hex =
        c.length === 4
          ? c
              .slice(1)
              .split("")
              .map((v) => v + v)
              .join("")
          : c.slice(1);
      palette.add(
        "rgb(" +
          hex
            .match(/../g)
            .map((v) => parseInt(v, 16))
            .join(", ") +
          ")",
      );
    } else {
      probe.style.transition = "none";
      probe.style.color = c;
      palette.add(css(probe).color);
    }
  }
  probe.remove();
  const overlay = "[role=tooltip],[popover],[role=menu],[data-ui-overlay]";
  const hits = [],
    fixed = [],
    clusters = new Map();
  const intersect = (a, b) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const view = { left: 0, top: 0, right: W, bottom: H };
  // Keep archived measurements intact. Clip only visibility-based comparisons.
  const visibleRect=(e,r,text=false)=>{
    if(originalRules)return r;
    let {left,top,right,bottom}=r;
    const topLayer=e.closest("dialog:modal,[popover]:popover-open");
    for(let a=text?e:e.parentElement;a&&a!==topLayer?.parentElement;a=a.parentElement){
      const style=css(a), b=box(a);
      if(style.overflowX!=="visible"){left=Math.max(left,b.left+a.clientLeft);right=Math.min(right,b.left+a.clientLeft+a.clientWidth)}
      if(style.overflowY!=="visible"){top=Math.max(top,b.top+a.clientTop);bottom=Math.min(bottom,b.top+a.clientTop+a.clientHeight)}
    }
    return {left:Math.max(0,left),top:Math.max(0,top),right:Math.min(W,right),bottom:Math.min(H,bottom)}
  };
  const areas=new Map();
  function hitArea(e,r){
    const area={left:r.left,top:r.top,right:r.right,bottom:r.bottom};
    // A native field can delegate its vertical hit padding to a wrapping label.
    // Count only the field's own width, and only strips that receive the pointer.
    const label=e.parentElement;
    if(e.matches(labeledField) && label instanceof HTMLLabelElement &&
       label.control===e && label.childElementCount===1 &&
       !e.matches(":disabled,[aria-disabled=true]") && !e.closest("[inert]") &&
       css(e).pointerEvents!=="none" && css(label).pointerEvents!=="none"){
      const b=box(label);
      if(b.left<=r.left && b.right>=r.right && b.top<=r.top && b.bottom>=r.bottom){
        // Native modal backdrops intercept elementFromPoint by design. Only
        // reuse verified strips for the same stationary background field.
        const saved = priorFields?.get(e);
        if(saved && saved.label===label && modal?.matches("dialog:modal") &&
           !modal.contains(e) && fieldGeometry(r,b).every((n,i)=>n===saved.geometry[i]))
          return saved.area;
        const extra=Math.max(0,l.touch-r.height)/2;
        const top=Math.max(b.top,r.top-extra), bottom=Math.min(b.bottom,r.bottom+extra);
        const receives=(start,end)=>{
          for(let y=start; y<end; y+=1){
            for(const x of [r.left+1,(r.left+r.right)/2,r.right-1]){
              const hit=document.elementFromPoint(x,(y+Math.min(y+1,end))/2);
              if(hit!==label && hit!==e)return false;
            }
          }
          return true;
        };
        if(receives(top,r.top))area.top=top;
        if(receives(r.bottom,bottom))area.bottom=bottom;
      }
      return area;
    }
    if(css(e).position==="static")return area;
    for(const part of ["::after","::before"]){
      const s=getComputedStyle(e,part);
      if(s.position!=="absolute"||s.pointerEvents==="none"||s.content==="none"||s.display==="none"||s.visibility==="hidden")continue;
      const [x,y,w,h]=[s.left,s.top,s.width,s.height].map(parseFloat);
      if(![x,y,w,h].every(Number.isFinite))continue;
      const left=r.left+e.clientLeft+x,top=r.top+e.clientTop+y;
      if(left>r.right||top>r.bottom||left+w<r.left||top+h<r.top)continue;
      if(w>=r.width-2){area.top=Math.min(area.top,top);area.bottom=Math.max(area.bottom,top+h)}
      if(h>=r.height-2){area.left=Math.min(area.left,left);area.right=Math.max(area.right,left+w)}
    }
    return area
  }
  const lost=new Set();
  const checkReach=(e,r)=>{
    if(originalRules||(modal?.matches("dialog:modal")&&!modal.contains(e))||e.closest(".sr-only,[aria-hidden=true]")||css(e).position==="fixed")return;
    let start=r.top,end=r.bottom;
    for(let a=e;a;a=a.parentElement){
      const style=css(a), top=box(a).top+a.clientTop, bottom=top+a.clientHeight;
      if(/^(auto|scroll|overlay)$/.test(style.overflowY)&&a.scrollHeight>a.clientHeight)
        {start=Math.max(start,top);end=Math.min(end,bottom)}
      if(/^(hidden|clip)$/.test(style.overflowY)&&a.scrollHeight>a.clientHeight&&(end>bottom+t||start<top-t)&&!lost.has(a)){
        lost.add(a); add("unreachable-y",a,[a.scrollHeight,a.clientHeight,Math.max(top-start,end-bottom)])
      }
      if(style.position==="fixed"||a.matches("dialog:modal"))break;
    }
  };
  for (const e of nodes) {
    const r = box(e),
      s = css(e),
      act = e.matches(interactive),
      txt = Array.from(e.childNodes).some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
    if (!r.width || !r.height) {
      if (act || txt || e.matches("img,svg"))
        add("zero-size", e, [r.width, r.height]);
      continue;
    }
    if(!originalRules && (act||txt)){
      if(act) checkReach(e,r);
      if(txt)for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){
        const range=document.createRange();range.selectNodeContents(n);checkReach(e,range.getBoundingClientRect())
      }
    }
    const sel = id(e);
    rects.push([sel, r.x, r.y, r.width, r.height]);
    if (s.position === "fixed" || s.position === "sticky") fixed.push(e);
    let x = true,
      y = true,
      clip = false;
    for (
      let a = e.parentElement;
      a && a !== document.body;
      a = a.parentElement
    ) {
      const ar = box(a),
        as = css(a);
      for (const axis of ["X", "Y"]) {
        const horizontal = axis === "X",
          ov = as["overflow" + axis];
        if (!(horizontal ? x : y) || ov === "visible") continue;
        const lo = horizontal ? r.left : r.top,
          hi = horizontal ? r.right : r.bottom,
          min = horizontal ? ar.left : ar.top,
          max = horizontal ? ar.right : ar.bottom;
        if (
          (lo < min - t || hi > max + t) &&
          !a.matches(scroll) &&
          !["auto", "scroll"].includes(ov) &&
          !(as.textOverflow === "ellipsis" || a.title)
        ) {
          add("container-clip-" + axis, e, [lo, hi, min, max]);
          clip = true;
        }
        if (horizontal) x = false;
        else y = false;
      }
      if (!x && !y) break;
    }
    if (
      (x && (r.left < -t || r.right > W + t)) ||
      (y &&
        (r.top < -t ||
          (r.bottom > H + t &&
            (document.documentElement.scrollHeight <= H ||
              s.position === "fixed" ||
              css(document.body).overflowY === "hidden"))))
    )
      add("viewport", e, [r.left, r.top, r.right, r.bottom, W, H]);
    if (
      (txt || act) &&
      s.overflowX === "hidden" &&
      e.scrollWidth > e.clientWidth + t &&
      s.textOverflow !== "ellipsis" &&
      !e.title
    )
      add("text-clip", e, [e.scrollWidth, e.clientWidth]);
    if (
      (act || txt) &&
      !clip &&
      intersect(r, view) &&
      (!modal || modal.contains(e))
    ) {
      if (act) hits.push({ e, r:visibleRect(e,r), act });
      else
        for (const n of e.childNodes)
          if (n.nodeType === 3 && n.textContent.trim()) {
            const range = document.createRange();
            range.selectNode(n);
            for (const b of range.getClientRects()) hits.push({ e, r:visibleRect(e,b,true), act });
          }
    }
    const children = Array.from(e.children).filter(
      (c) =>
        visible(c) &&
        box(c).width &&
        box(c).height &&
        !["absolute", "fixed"].includes(css(c).position),
    );
    if (
      (e.matches(card) ||
        e.dataset.uiRegion === "content" ||
        e.matches("[data-ui-padding]")) &&
      children.length
    ) {
      const need = e.matches(card)
        ? l.card
        : e.dataset.uiPadding === "none"
          ? 0
          : e.dataset.uiRegion === "content"
          ? l.page
          : l.edge;
      const bs = children
        .filter(
          (c) =>
            !["mri", "topbar", "sidebar"].includes(
              c.getAttribute("data-ui-region"),
            ),
        )
        .map(box);
      if (bs.length) {
        const edges = [
          Math.min(...bs.map((b) => b.left)) - r.left,
          r.right - Math.max(...bs.map((b) => b.right)),
          Math.min(...bs.map((b) => b.top)) - r.top,
          r.bottom - Math.max(...bs.map((b) => b.bottom)),
        ];
        if (
          edges.some(
            (v, i) =>
              v < need - 0.01 && !(i === 3 && e.scrollHeight > e.clientHeight),
          )
        )
          add("edge", e, [...edges, need]);
        if (need === l.page && Math.abs(edges[0] - edges[1]) > t)
          add("padding-balance", e, edges, "WARN");
      }
    }
    if (/flex|grid/.test(s.display) && children.length > 1) {
      const grid = s.display.includes("grid"),
        col = s.flexDirection.startsWith("column"),
        bs = children.map(box);
      const group = { selector: sel, X: [], Y: [] };
      gaps.push(group);
      for (const axis of ["X", "Y"]) {
        const h = axis === "X",
          start = h ? "left" : "top",
          end = h ? "right" : "bottom",
          cross = h ? "top" : "left",
          far = h ? "bottom" : "right";
        const ordered = [...bs].sort((a, b) => a[start] - b[start]);
        const main = !grid && h !== col;
        for (let i = 0; i < ordered.length; i++) {
          const a = ordered[i],
            b = ordered
              .slice(i + 1)
              .find(
                (b) =>
                  Math.min(a[far], b[far]) - Math.max(a[cross], b[cross]) > t,
              );
          if (!b) continue;
          const gap = b[start] - a[end];
          group[axis].push(gap);
          if (main && s.flexWrap === "nowrap") {
            const align = s.alignItems,
              delta = align.includes("end")
                ? b[far] - a[far]
                : align === "center"
                  ? (b[far] + b[cross] - a[far] - a[cross]) / 2
                  : b[cross] - a[cross];
            if (Math.abs(delta) > t && align !== "baseline")
              add("alignment-" + axis, e, [delta, t]);
          }
        }
        const gs = group[axis];
        if (
          gs.length &&
          (!main || !s.justifyContent.startsWith("space-")) &&
          !children.some(
            (c) =>
              c.matches("[data-ui-spacer],.rad-nav-bottom") ||
              css(c).flexGrow !== "0",
          )
        ) {
          if (Math.max(...gs) - Math.min(...gs) > t)
            add("uneven-" + axis, e, gs);
          if (
            gs.some((v) => ![0, ...l.space].some((n) => Math.abs(n - v) <= t))
          )
            add("scale-" + axis, e, gs);
        }
      }
      const widths = s.gridTemplateColumns.split(" ").map(parseFloat);
      if (
        grid &&
        widths.length > 1 &&
        Math.max(...widths) - Math.min(...widths) <= t &&
        children.every((c) => !css(c).gridColumn.includes("span"))
      ) {
        const ws = bs.map((b) => b.width);
        if (Math.max(...ws) - Math.min(...ws) > t) add("grid-width", e, ws);
      }
      clusters.set(e, group);
    }
    if (txt || act) {
      if (
        !/^["']?Be Vietnam Pro["']?,?/i.test(s.fontFamily) ||
        !document.fonts.check(s.fontSize + ' "Be Vietnam Pro"')
      )
        add("family", e, [s.fontFamily, parseFloat(s.fontSize)]);
      if (
        !l.font.includes(parseFloat(s.fontSize)) ||
        !l.weight.includes(+s.fontWeight)
      )
        add("type", e, [parseFloat(s.fontSize), +s.fontWeight]);
      if (
        txt &&
        /\b(?:[A-Z]{2,}-\d+|\d+:\d+|\d+(?:\.\d+)?\s?m[lL])\b|^\d+$/.test(
          e.innerText?.trim(),
        ) &&
        (!/tabular-nums/.test(s.fontVariantNumeric) ||
          !/slashed-zero/.test(s.fontVariantNumeric))
      )
        add("numerals", e, [
          +s.fontVariantNumeric.includes("tabular"),
          +s.fontVariantNumeric.includes("slashed"),
        ]);
    }
    if (!e.matches("img,canvas,video"))
      for (const prop of [
        "color",
        "backgroundColor",
        ...["Left", "Right", "Top", "Bottom"]
          .filter((k) => parseFloat(s["border" + k + "Width"]))
          .map((k) => "border" + k + "Color"),
      ])
        if (!palette.has(s[prop]))
          add(
            "token-" + prop,
            e,
            s[prop].match(/[\d.]+/g)?.map(Number) ?? [s[prop]],
          );
    if (
      e.matches(controls) &&
      (!originalRules || !e.closest("nav")) &&
      (r.height !==
        (matchMedia("(pointer: coarse)").matches || (!originalRules && W<=390) ? l.touch : l.control) ||
        parseFloat(s.borderRadius) !== l.radius ||
        parseFloat(s.borderTopWidth) !== l.border)
    )
      add("control", e, [
        r.height,
        parseFloat(s.borderRadius),
        parseFloat(s.borderTopWidth),
      ]);
    if(act && (originalRules?matchMedia("(pointer: coarse)").matches:true)){
      const a=originalRules?r:hitArea(e,r),width=a.right-a.left,height=a.bottom-a.top;
      if(Math.min(width,height)<l.touch)add("target",e,[width,height,l.touch]);
      if(!originalRules&&!e.matches(":disabled,[aria-disabled=true]")&&s.pointerEvents!=="none")areas.set(e,visibleRect(e,a))
    }
    if (
      e.matches(card + ", [data-ui-region=panel],[data-ui-region=dialog]" + (originalRules?"":",.rad-nav .rad-shift,.clinical-panel,[data-ui-region=detail]")) &&
      parseFloat(s.borderRadius) !== l.panel
    )
      add("radius", e, [parseFloat(s.borderRadius), l.panel]);
    if (
      e.matches('.chip,.dot,[class$="-chip"],[class$="-dot"]') &&
      !(
        e.textContent.trim() ||
        e.getAttribute("aria-label") ||
        e.getAttribute("aria-labelledby") ||
        e.parentElement.innerText?.trim()
      )
    )
      add("status", e, [0]);
  }
  for (const [el, g] of clusters)
    for (const child of el.children)
      if (clusters.has(child))
        for (const axis of ["X", "Y"]) {
          const outer = Math.min(...g[axis]),
            inner = Math.max(...clusters.get(child)[axis]);
          if (outer < inner - t)
            add("inverted-" + axis, el, [outer, inner], "WARN");
        }
  for (const a of hits.filter((v) => v.act))
    for (const b of hits) {
      if (
        (b.act && a.e.compareDocumentPosition(b.e) & 2) ||
        a.e.contains(b.e) ||
        b.e.contains(a.e) ||
        a.e.closest(overlay) !== b.e.closest(overlay)
      )
        continue;
      const area = intersect(a.r, b.r);
      if(areas.has(a.e)&&areas.has(b.e)){
        const shared=intersect(areas.get(a.e),areas.get(b.e));
        if(shared>area)add("hit-overlap",id(a.e)+" / "+id(b.e),[shared,area])
      }
      if (area > 0) add("overlap", id(a.e) + " / " + id(b.e), [area]);
    }
  for (const f of fixed)
    for (const b of hits)
      if (!f.contains(b.e) && !b.e.contains(f) && !modal) {
        const a = box(f),
          area = intersect(a, b.r),
          free = document.documentElement.scrollHeight - H;
        if (
          area &&
          free < Math.min(b.r.bottom - a.top, a.bottom - b.r.top) &&
          f.contains(
            document.elementFromPoint(
              Math.max(0, a.left, b.r.left) + 0.5,
              Math.max(0, a.top, b.r.top) + 0.5,
            ),
          )
        )
          add("covered", b.e, [area, free]);
      }
  if (modal) {
    const r = box(modal),
      edges = [r.left, W - r.right, r.top, H - r.bottom];
    if (Math.min(...edges) < l.dialog) add("dialog-edge", modal, edges);
    if (
      !modal.matches(".desk-drawer,[data-ui-drawer]") &&
      (Math.abs(edges[0] - edges[1]) > 2 * t ||
        Math.abs(edges[2] - edges[3]) > 2 * t)
    )
      add("dialog-center", modal, edges);
    if (
      ![document.body, document.documentElement].some(
        (e) =>
          ["hidden", "clip"].includes(css(e).overflowY) ||
          css(e).position === "fixed",
      )
    )
      add("scroll-lock", modal, [0]);
    const back = modal.parentElement,
      b = box(back);
    if (
      b.left > 0 ||
      b.top > 0 ||
      b.right < W ||
      b.bottom < H ||
      (back === document.body && !modal.matches(":modal"))
    )
      add("backdrop", back, [b.x, b.y, b.width, b.height, W, H]);
    if (
      modal.scrollHeight > modal.clientHeight &&
      !/auto|scroll/.test(css(modal).overflowY)
    )
      add("dialog-scroll", modal, [modal.scrollHeight, modal.clientHeight]);
    for (const a of q(
      "footer button,.desk-footer button,button[type=submit]",
      modal,
    ))
      if (box(a).bottom > Math.min(H, r.bottom) || box(a).top < r.top)
        add("footer", a, [box(a).top, box(a).bottom, H, r.bottom]);
    if (!modal.contains(document.activeElement)) add("focus-entry", modal, [0]);
  }
  for (const e of q("[data-ui-region=panel]").filter(visible)) {
    const r = box(e);
    const stacked=(e.matches(".desk-panel") && W<1100)||(e.matches(".consult-rail")&&(W<=1000||H<=600));
    const parent=e.parentElement;
    const expected=stacked?parent.clientWidth-parseFloat(css(parent).paddingLeft)-parseFloat(css(parent).paddingRight):l.rail;
    if (originalRules) {
      if (r.width !== l.rail) add("panel-width", e, [r.width, l.rail]);
    } else if(Math.abs(r.width-expected)>t)add("panel-width",e,[r.width,expected]);
    if (![e, ...q("*", e)].some((c) => /auto|scroll/.test(css(c).overflowY)))
      add("panel-scroll", e, [e.scrollHeight, e.clientHeight]);
    for (const bar of q(regions.toolbar))
      if ((originalRules || !e.contains(bar)) && intersect(r, box(bar)))
        add("panel-toolbar", e, [intersect(r, box(bar))]);
  }
  return { issues, gaps, rects, regions: regionsNow };
}
