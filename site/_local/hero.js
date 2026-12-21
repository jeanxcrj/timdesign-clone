// Home hero: optical centering of the headline + live, cursor-reactive crosses.
(() => {
  const HERO = ".framer-1p9e5pj";
  const LAYER = ".framer-9yoopq";
  const SVG = "http://www.w3.org/2000/svg";
  const desktop = matchMedia("(min-width: 1200px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const ARM = 6;              // half-length of a resting cross arm, px
  const INK = "17,17,17";

  let hero, canvas, W = 0, H = 0;   // canvas = the crosses <svg>
  let xs = [], ys = [], crosses = [];
  let mouse = null, raf = 0;

  // ---- headline: center the capitals in each row --------------------------------
  const rows = () => [
    ...document.querySelectorAll(".framer-ni81fz-container > div > div"),
    ...document.querySelectorAll(".framer-14yz983-container > div"),
  ].filter((r) => r.getBoundingClientRect().height > 0);

  function capShift() {
    const rs = rows();
    if (!desktop.matches || !rs.length) return;
    const root = document.documentElement;
    root.style.setProperty("--cap-shift", "0px");
    const row = rs[0];
    const leaf = [...row.querySelectorAll("*")].find((e) =>
      !e.children.length && /\S/.test(e.textContent) && parseFloat(getComputedStyle(e).fontSize) > 30);
    if (!leaf) return;
    const cs = getComputedStyle(leaf);
    const fs = parseFloat(cs.fontSize);
    const m = document.createElement("canvas").getContext("2d");
    m.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const t = m.measureText("H");
    const range = document.createRange();
    range.selectNodeContents(leaf);
    const box = range.getBoundingClientRect();          // content area: baseline - ascent .. baseline + descent
    const baseline = box.top + (box.height - (t.fontBoundingBoxAscent + t.fontBoundingBoxDescent)) / 2 + t.fontBoundingBoxAscent;
    const capMid = baseline - t.actualBoundingBoxAscent / 2;
    const r = row.getBoundingClientRect();
    root.style.setProperty("--cap-shift", `${(r.top + r.height / 2 - capMid).toFixed(2)}px`);
  }

  // ---- crosses -------------------------------------------------------------------
  const uniq = (a) => a.sort((p, q) => p - q).filter((v, i, s) => i === 0 || v - s[i - 1] > 4);

  // The crosses live in Framer's fixed, full-screen layer behind the page.
  function layout() {
    hero = document.querySelector(HERO);
    const layer = document.querySelector(LAYER);
    if (!hero || !layer) return false;
    const lr = layer.getBoundingClientRect();
    const imgs = [...layer.querySelectorAll("img")].filter((i) => i.getBoundingClientRect().width > 0);
    if (!imgs.length) return false;
    const c = imgs.map((i) => { const r = i.getBoundingClientRect(); return [r.left + r.width / 2 - lr.left, r.top + r.height / 2 - lr.top]; });
    xs = uniq(c.map((p) => p[0]));
    if (desktop.matches && rows().length === 5) {
      // rows of crosses on the headline's row boundaries (as seen at the top of the page), repeated down the screen
      const hr = hero.getBoundingClientRect();
      const top = hr.top + scrollY - lr.top, step = hr.height / 5;
      ys = [];
      for (let y = top - step * Math.ceil(top / step); y <= lr.height + step; y += step) ys.push(y);
    } else {
      ys = uniq(c.map((p) => p[1]));
    }
    // drop rows the nav bar or the bottom of the window would cut in half (the layer is fixed)
    const nav = document.querySelector(".framer-1reupu2-container");
    const navBottom = nav ? nav.getBoundingClientRect().bottom - lr.top : 0;
    const pad = ARM * 1.8 + 2;                        // a cross's largest half-size (it grows near the cursor)
    ys = ys.filter((y) => y - pad >= navBottom && y + pad <= innerHeight - lr.top);
    W = lr.width; H = lr.height;
    // a real vector layer: one SVG, one <path> per cross, sharp at any zoom or pixel density
    if (!canvas || !canvas.isConnected) {
      canvas = document.createElementNS(SVG, "svg");
      canvas.setAttribute("class", "live-crosses-canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.setAttribute("fill", "none");
      canvas.setAttribute("stroke-linejoin", "miter");
      canvas.setAttribute("stroke-linecap", "butt");
      canvas.setAttribute("stroke", `rgb(${INK})`);
      layer.prepend(canvas);
    }
    canvas.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const old = new Map(crosses.map((p) => [p.key, p]));
    crosses = [];
    canvas.replaceChildren();
    for (const y of ys) for (const x of xs) {
      const key = `${Math.round(x)},${Math.round(y)}`;
      const p = old.get(key) || { key, rot: 0, len: ARM, ink: 0.45, bx: 0, by: 0, br: 0, vr: 0, vl: 0, vb: 0 };
      p.x = x; p.y = y;
      p.el = document.createElementNS(SVG, "path");
      canvas.appendChild(p.el);
      crosses.push(p);
    }
    document.documentElement.classList.add("live-crosses");
    kick();
    return true;
  }

  // the cell (between four crosses) the cursor is in
  function cellAt(mx, my) {
    let i = -1, j = -1;
    for (let k = 0; k < xs.length - 1; k++) if (mx >= xs[k] && mx < xs[k + 1]) i = k;
    for (let k = 0; k < ys.length - 1; k++) if (my >= ys[k] && my < ys[k + 1]) j = k;
    return i < 0 || j < 0 ? null : { x0: xs[i], x1: xs[i + 1], y0: ys[j], y1: ys[j + 1] };
  }

  function targets() {
    const cell = mouse && cellAt(mouse.x, mouse.y);
    const reach = Math.max(xs[1] - xs[0] || 100, 80) * 2.2;
    for (const p of crosses) {
      let rot = 0, len = ARM, ink = 0.45, br = 0, bx = 0, by = 0;
      if (mouse) {
        const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        const f = Math.max(0, 1 - d / reach);             // 1 near the cursor, 0 far away
        len = ARM * (1 + 0.8 * f);
        ink = 0.45 + 0.55 * f;
        if (cell && (p.x === cell.x0 || p.x === cell.x1) && (p.y === cell.y0 || p.y === cell.y1)) {
          // corners of the hovered cell become brackets pointing into the cell
          br = 1; rot = 0; ink = 1;
          bx = p.x === cell.x0 ? 1 : -1;
          by = p.y === cell.y0 ? 1 : -1;
          len = Math.min(cell.x1 - cell.x0, cell.y1 - cell.y0) * 0.16;
        }
      }
      p.t = { rot, len, ink, br };
      if (br) { p.bx = bx; p.by = by; }
    }
  }

  function step() {
    raf = 0;
    targets();
    let moving = false;
    const k = 0.18, damp = 0.72;                        // spring
    for (const p of crosses) {
      const t = p.t;
      if (still.matches) { p.rot = t.rot; p.len = t.len; p.br = t.br; p.ink = t.ink; continue; }
      p.vr = (p.vr + (t.rot - p.rot) * k) * damp; p.rot += p.vr;
      p.vl = (p.vl + (t.len - p.len) * k) * damp; p.len += p.vl;
      p.vb = (p.vb + (t.br - p.br) * k) * damp; p.br += p.vb;
      p.ink += (t.ink - p.ink) * 0.2;
      if (Math.abs(p.vr) + Math.abs(p.vl) + Math.abs(p.vb) > 0.002 || Math.abs(t.ink - p.ink) > 0.01) moving = true;
    }
    draw();
    if (moving) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

  const f2 = (n) => Math.round(n * 100) / 100;
  function draw() {
    for (const p of crosses) {
      const cx = Math.round(p.x) + 0.5, cy = Math.round(p.y) + 0.5;   // 1px lines land on whole pixels at 1x
      const b = Math.max(0, Math.min(1, p.br));
      const L = p.len;
      // a cross is four arms; as b -> 1 the two arms facing away from the cell fold away,
      // leaving an L-shaped bracket whose arms point into the hovered cell
      // draw as two bent polylines (inward pair, outward pair) joined at the centre with a
      // miter, so a bracket's corner is solid instead of two butt-ended strokes with a notch
      const tip = (ax, ay, s) => `${f2(cx + ax * L * s)} ${f2(cy + ay * L * s)}`;
      const hx = p.bx || 1, vy = p.by || 1;            // inward directions (default: right, down)
      const so = 1 - b;                                // outward arms fold away as b -> 1
      let d = `M${tip(hx, 0, 1)}L${cx} ${cy}L${tip(0, vy, 1)}`;
      if (so > 0.01) d += `M${tip(-hx, 0, so)}L${cx} ${cy}L${tip(0, -vy, so)}`;
      p.el.setAttribute("d", d);
      p.el.setAttribute("stroke-opacity", p.ink.toFixed(3));
      p.el.setAttribute("stroke-width", f2(1 + 0.5 * b));
    }
  }

  addEventListener("mousemove", (e) => {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    mouse = inside ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
    kick();
  }, { passive: true });
  document.addEventListener("mouseleave", () => { mouse = null; kick(); });

  // ---- boot: wait for Framer to hydrate and fonts to load; redo on resize --------
  let timer = 0;
  const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { capShift(); layout(); }, 60); };
  addEventListener("resize", refresh);
  desktop.addEventListener("change", refresh);
  const boot = async () => {
    await document.fonts.ready;
    let tries = 0;
    const t = setInterval(() => { capShift(); if (layout() || ++tries > 60) clearInterval(t); }, 150);
    // Framer may re-render the hero; put the canvas back if it disappears
    new MutationObserver(() => { if (canvas && !canvas.isConnected) refresh(); })
      .observe(document.body, { childList: true, subtree: true });
    setTimeout(refresh, 1500);  // after the split-flap intro settles
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot); else boot();
})();
